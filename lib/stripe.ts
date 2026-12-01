import Stripe from "stripe";
import { db } from "./db";
import type { PaidPlan } from "./plans";

// STRIPE_SECRET_KEY is set in Vercel (sk_test_... while testing, sk_live_... to take real payments).
export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function stripeTestMode(): boolean {
  return (process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_test_");
}

let cached: Stripe | undefined;
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Payments aren't set up yet: STRIPE_SECRET_KEY is missing.");
  cached ??= new Stripe(key);
  return cached;
}

/**
 * Turns on the paid plan for a finished Checkout Session. Safe to run more
 * than once (the success page and the webhook can both call it).
 */
export async function applyCheckoutSession(session: Stripe.Checkout.Session): Promise<boolean> {
  if (session.status !== "complete") return false;
  const plan = session.metadata?.plan as PaidPlan | undefined;
  const userId = Number(session.metadata?.user_id);
  const orgId = Number(session.metadata?.org_id);
  const customer = typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
  const subscription =
    typeof session.subscription === "string" ? session.subscription : session.subscription?.id ?? null;

  const pool = await db();
  if (plan === "club" && orgId) {
    await pool.query(
      `UPDATE organizations SET plan = 'pro', stripe_customer_id = $2, stripe_subscription_id = $3 WHERE id = $1`,
      [orgId, customer, subscription]
    );
    return true;
  }
  if (plan === "pro" && userId) {
    await pool.query(
      `UPDATE users SET plan = 'pro', stripe_customer_id = $2, stripe_subscription_id = $3 WHERE id = $1`,
      [userId, customer, subscription]
    );
    return true;
  }
  return false;
}

/** Called when a subscription ends, from the webhook or after a cancel. */
export async function endSubscription(subscriptionId: string): Promise<void> {
  const pool = await db();
  await pool.query(
    `UPDATE users SET plan = 'free', stripe_subscription_id = NULL WHERE stripe_subscription_id = $1`,
    [subscriptionId]
  );
  await pool.query(
    `UPDATE organizations SET plan = 'free', stripe_subscription_id = NULL WHERE stripe_subscription_id = $1`,
    [subscriptionId]
  );
}
