import Stripe from "stripe";
import { db } from "./db";
import { PRICES, type PaidPlan } from "./plans";

// STRIPE_SECRET_KEY is set in Vercel. Prefer a restricted key (rk_...) with only the
// permissions this file uses; a secret key (sk_test_/sk_live_) also works.
function key(): string {
  // Tolerate spaces, line breaks or quotes picked up when pasting into Vercel.
  return (process.env.STRIPE_SECRET_KEY ?? "").trim().replace(/^["']|["']$/g, "");
}

export function stripeConfigured(): boolean {
  return Boolean(key());
}

export function stripeTestMode(): boolean {
  return /^(sk|rk)_test_/.test(key());
}

/**
 * Stripe Tax is opt-in: set STRIPE_AUTOMATIC_TAX=on after adding a head office
 * address, a default tax behavior and your registrations in Dashboard > Tax.
 * Without a registration Stripe calculates no tax even when this is on.
 */
export function automaticTaxEnabled(): boolean {
  return process.env.STRIPE_AUTOMATIC_TAX === "on";
}

let cached: Stripe | undefined;
export function stripe(): Stripe {
  if (!key()) throw new Error("Payments aren't set up yet: STRIPE_SECRET_KEY is missing.");
  cached ??= new Stripe(key());
  return cached;
}

/* ------------------------------------------------------------------ */
/* Catalog: one Product per plan, found by the Price's lookup key       */
/* ------------------------------------------------------------------ */

const LOOKUP_KEYS: Record<PaidPlan, string> = {
  pro: "phishproof_pro_monthly",
  club: "phishproof_club_monthly",
};
const priceCache = new Map<string, string>();

/**
 * Returns the Price for a plan, creating its Product and Price the first time.
 * After that, the catalog lives in Stripe: rename products or set tax codes in
 * the Dashboard. To change a price, create a new Price in the Dashboard and move
 * the lookup key to it ("Transfer lookup key").
 */
export async function priceIdFor(plan: PaidPlan): Promise<string> {
  const lookupKey = LOOKUP_KEYS[plan];
  const mode = stripeTestMode() ? "test" : "live";
  const cacheKey = `${mode}:${lookupKey}`;
  const hit = priceCache.get(cacheKey);
  if (hit) return hit;

  const s = stripe();
  const found = await s.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  let id = found.data[0]?.id;
  if (!id) {
    const info = PRICES[plan];
    const product = await s.products.create({
      name: info.name,
      description: info.blurb,
      metadata: { phishproof_plan: plan },
    });
    const price = await s.prices.create({
      product: product.id,
      currency: "usd",
      unit_amount: info.amount,
      recurring: { interval: "month" },
      lookup_key: lookupKey,
      transfer_lookup_key: true,
    });
    id = price.id;
  }
  priceCache.set(cacheKey, id);
  return id;
}

/* ------------------------------------------------------------------ */
/* Customers: one per person (Pro) or per organization (Club Pro)       */
/* ------------------------------------------------------------------ */

export async function customerFor(input: {
  plan: PaidPlan;
  userId: number;
  email: string;
  name: string;
  orgId: number | null;
  orgName: string | null;
}): Promise<string> {
  const pool = await db();
  const s = stripe();
  const isClub = input.plan === "club" && input.orgId;
  const { rows } = isClub
    ? await pool.query<{ stripe_customer_id: string | null }>("SELECT stripe_customer_id FROM organizations WHERE id = $1", [input.orgId])
    : await pool.query<{ stripe_customer_id: string | null }>("SELECT stripe_customer_id FROM users WHERE id = $1", [input.userId]);
  const existing = rows[0]?.stripe_customer_id;
  if (existing) {
    try {
      const c = await s.customers.retrieve(existing);
      if (!c.deleted) return existing;
    } catch {
      // Saved ID is from the other mode (test vs live) or was deleted; make a new one.
    }
  }
  const customer = await s.customers.create({
    email: input.email,
    name: isClub ? (input.orgName ?? input.name) : input.name,
    metadata: isClub
      ? { phishproof_org_id: String(input.orgId), phishproof_billing_contact: String(input.userId) }
      : { phishproof_user_id: String(input.userId) },
  });
  if (isClub) {
    await pool.query("UPDATE organizations SET stripe_customer_id = $1 WHERE id = $2", [customer.id, input.orgId]);
  } else {
    await pool.query("UPDATE users SET stripe_customer_id = $1 WHERE id = $2", [customer.id, input.userId]);
  }
  return customer.id;
}

/* ------------------------------------------------------------------ */
/* Fulfillment                                                          */
/* ------------------------------------------------------------------ */

const PAID_STATUSES = new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"]);

function idOf(v: string | { id: string } | null | undefined): string | null {
  return typeof v === "string" ? v : v?.id ?? null;
}

/**
 * Turns on the paid plan for a finished Checkout Session. Safe to run more
 * than once: the webhook and the success page can both call it.
 */
export async function applyCheckoutSession(session: Stripe.Checkout.Session): Promise<boolean> {
  if (session.status !== "complete") return false;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return false;
  const plan = session.metadata?.plan as PaidPlan | undefined;
  const userId = Number(session.client_reference_id ?? session.metadata?.user_id);
  const orgId = Number(session.metadata?.org_id);
  const customer = idOf(session.customer);
  const subscription = idOf(session.subscription);

  const pool = await db();
  if (plan === "club" && orgId) {
    await pool.query(
      "UPDATE organizations SET plan = 'pro', stripe_customer_id = $2, stripe_subscription_id = $3 WHERE id = $1",
      [orgId, customer, subscription]
    );
    return true;
  }
  if (plan === "pro" && userId) {
    await pool.query("UPDATE users SET plan = 'pro', stripe_customer_id = $2, stripe_subscription_id = $3 WHERE id = $1", [
      userId,
      customer,
      subscription,
    ]);
    return true;
  }
  return false;
}

/**
 * Keeps a plan in step with its subscription (renewals, failed payments,
 * cancellations). Finds the account by subscription ID, then by customer ID.
 */
export async function syncSubscription(sub: Stripe.Subscription): Promise<void> {
  const pool = await db();
  const customer = idOf(sub.customer);
  const paid = PAID_STATUSES.has(sub.status);
  for (const table of ["organizations", "users"] as const) {
    const { rowCount } = await pool.query(
      `UPDATE ${table}
          SET plan = $1, stripe_subscription_id = $2
        WHERE stripe_subscription_id = $3 OR (stripe_subscription_id IS NULL AND stripe_customer_id = $4)`,
      [paid ? "pro" : "free", paid ? sub.id : null, sub.id, customer]
    );
    if (rowCount) return;
  }
}

/** Ends a plan right away (after a cancel). */
export async function endSubscription(subscriptionId: string): Promise<void> {
  const pool = await db();
  await pool.query("UPDATE users SET plan = 'free', stripe_subscription_id = NULL WHERE stripe_subscription_id = $1", [
    subscriptionId,
  ]);
  await pool.query(
    "UPDATE organizations SET plan = 'free', stripe_subscription_id = NULL WHERE stripe_subscription_id = $1",
    [subscriptionId]
  );
}

/**
 * A short, safe explanation of a Stripe failure for the page, so a setup
 * problem can be told apart from a temporary one. Never includes the key.
 */
export function describeStripeError(err: unknown, fallback: string): string {
  if (err instanceof Stripe.errors.StripePermissionError) {
    const perm = /Having the '([^']+)' permission/.exec(err.message)?.[1];
    return `Payment setup problem: the site's Stripe key is missing a permission${perm ? ` (${perm})` : ""}. The site owner needs to add it in Stripe.`;
  }
  if (err instanceof Stripe.errors.StripeAuthenticationError) {
    return "Payment setup problem: the site's Stripe key isn't valid (it may have been rolled or deleted). The site owner needs to update it.";
  }
  if (err instanceof Stripe.errors.StripeInvalidRequestError) {
    return `Payment setup problem: Stripe rejected the request${err.code ? ` (${err.code})` : ""}. The site owner can see details in Stripe's request logs.`;
  }
  return fallback;
}
