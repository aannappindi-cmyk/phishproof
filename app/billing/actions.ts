"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser, isOrganizer } from "@/lib/auth";
import { db } from "@/lib/db";
import { PRICES, type PaidPlan } from "@/lib/plans";
import { stripe, stripeConfigured, endSubscription } from "@/lib/stripe";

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

  const price = PRICES[plan];
  const metadata = { plan, user_id: String(user.id), org_id: user.org_id ? String(user.org_id) : "" };
  const base = await origin();
  let url: string | null = null;
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer_email: user.email,
      client_reference_id: String(user.id),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: price.amount,
            recurring: { interval: "month" },
            product_data: {
              name: price.name,
              description: plan === "club" ? `${price.blurb} Organization: ${user.org_name}` : price.blurb,
            },
          },
        },
      ],
      metadata,
      subscription_data: { metadata },
      allow_promotion_codes: true,
      success_url: `${base}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/account?notice=${encodeURIComponent("Checkout cancelled. You haven't been charged.")}#billing`,
    });
    url = session.url;
  } catch (err) {
    console.error("checkout failed", err);
    fail("We couldn't start checkout. Please try again in a minute.");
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
    fail("We couldn't cancel the subscription. Please try again.");
  }
  await endSubscription(subscriptionId);
  revalidatePath("/", "layout");
  fail("Your subscription was cancelled. You're back on the Free plan.");
}
