"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser, isOrganizer } from "@/lib/auth";
import { db } from "@/lib/db";
import { type PaidPlan } from "@/lib/plans";
import { stripe, stripeConfigured, endSubscription, priceIdFor, customerFor, automaticTaxEnabled, describeStripeError } from "@/lib/stripe";

async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function fail(message: string): never {
  redirect("/account?notice=" + encodeURIComponent(message) + "#billing");
}

export async function startCheckout(form: FormData): Promise<void> {
  const user = await requireUser();
  const plan = (form.get("plan") === "club" ? "club" : "pro") as PaidPlan;
  if (!stripeConfigured()) fail("Online checkout isn't configured on this server yet.");
  if (plan === "club" && !isOrganizer(user)) fail("Only an organization's organizer can buy Club Pro. Create an organization first.");
  if (plan === "club" && user.org_plan === "pro") fail("Your organization already has Club Pro.");
  if (plan === "pro" && user.plan === "pro") fail("You already have Pro.");

  const metadata = { plan, user_id: String(user.id), org_id: user.org_id ? String(user.org_id) : "" };
  const base = await origin();
  const tax = automaticTaxEnabled();
  let url: string | null = null;
  try {
    const [price, customer] = await Promise.all([
      priceIdFor(plan),
      customerFor({ plan, userId: user.id, email: user.email, name: user.name, orgId: user.org_id, orgName: user.org_name }),
    ]);
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: String(user.id),
      line_items: [{ price, quantity: 1 }],
      metadata,
      subscription_data: { metadata },
      allow_promotion_codes: true,
      ...(tax
        ? {
            automatic_tax: { enabled: true },
            // Tax the address entered at checkout, and let organizations add a tax ID.
            billing_address_collection: "required" as const,
            customer_update: { address: "auto" as const, name: "auto" as const },
            tax_id_collection: { enabled: true },
          }
        : {}),
      success_url: `${base}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/account?notice=${encodeURIComponent("Checkout cancelled. You haven't been charged.")}#billing`,
    });
    url = session.url;
  } catch (err) {
    console.error("checkout failed", err);
    fail(describeStripeError(err, "We couldn't start checkout. Please try again in a minute."));
  }
  if (!url) fail("We couldn't start checkout. Please try again in a minute.");
  redirect(url);
}

export async function cancelSubscription(form: FormData): Promise<void> {
  const user = await requireUser();
  const which = form.get("which") === "club" ? "club" : "pro";
  const pool = await db();
  let subscriptionId: string | null = null;
  if (which === "club") {
    if (!isOrganizer(user)) fail("Only an organizer can change the organization's plan.");
    const { rows } = await pool.query<{ stripe_subscription_id: string | null }>(
      "SELECT stripe_subscription_id FROM organizations WHERE id = $1",
      [user.org_id]
    );
    subscriptionId = rows[0]?.stripe_subscription_id ?? null;
  } else {
    subscriptionId = user.stripe_subscription_id;
  }
  if (!subscriptionId) fail("There's no paid subscription to cancel on this account.");
  try {
    await stripe().subscriptions.cancel(subscriptionId);
  } catch (err) {
    console.error("cancel failed", err);
    fail(describeStripeError(err, "We couldn't cancel the subscription. Please try again."));
  }
  await endSubscription(subscriptionId);
  revalidatePath("/", "layout");
  fail("Your subscription was cancelled. You're back on the Free plan.");
}

/** Stripe's hosted billing page: invoices, receipts, payment method, cancel. */
export async function openBillingPortal(form: FormData): Promise<void> {
  const user = await requireUser();
  const which = form.get("which") === "club" ? "club" : "pro";
  if (which === "club" && !isOrganizer(user)) fail("Only an organizer can manage the organization's billing.");
  const pool = await db();
  const { rows } =
    which === "club"
      ? await pool.query<{ stripe_customer_id: string | null }>("SELECT stripe_customer_id FROM organizations WHERE id = $1", [user.org_id])
      : await pool.query<{ stripe_customer_id: string | null }>("SELECT stripe_customer_id FROM users WHERE id = $1", [user.id]);
  const customer = rows[0]?.stripe_customer_id;
  if (!customer) fail("There's no billing history on this account yet.");
  let url: string | null = null;
  try {
    const session = await stripe().billingPortal.sessions.create({ customer, return_url: `${await origin()}/account#billing` });
    url = session.url;
  } catch (err) {
    console.error("portal failed", err);
    fail("The billing page isn't available right now. Turn on the customer portal in Stripe (Settings > Billing > Customer portal).");
  }
  if (!url) fail("The billing page isn't available right now.");
  redirect(url);
}
