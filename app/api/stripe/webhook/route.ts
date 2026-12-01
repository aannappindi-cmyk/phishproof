import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe, applyCheckoutSession, syncSubscription } from "@/lib/stripe";

// Point a Stripe webhook at /api/stripe/webhook and set STRIPE_WEBHOOK_SECRET.
// Subscribe to exactly these events:
//   checkout.session.completed, checkout.session.async_payment_succeeded,
//   customer.subscription.created, customer.subscription.updated, customer.subscription.deleted,
//   invoice.payment_failed, charge.refunded, charge.dispute.created
export async function POST(req: Request) {
  const secret = (process.env.STRIPE_WEBHOOK_SECRET ?? "").trim().replace(/^["']|["']$/g, "");
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 501 });

  const payload = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      // Paid checkout: turn the plan on. Async methods (bank debits) finish later.
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await applyCheckoutSession(event.data.object);
        break;

      // Renewals, failed payments (past_due, then unpaid/canceled) and cancellations.
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(event.data.object);
        break;

      // Stripe retries failed renewals and emails the customer; the plan follows
      // the subscription status above. Logged so it shows in Vercel's logs.
      case "invoice.payment_failed":
        console.warn("stripe: renewal payment failed", event.data.object.id, event.data.object.customer);
        break;

      // Refunds and disputes are handled by hand in the Stripe Dashboard
      // (cancel the subscription there if access should end).
      case "charge.refunded":
      case "charge.dispute.created":
        console.warn(`stripe: ${event.type}`, event.data.object.id);
        break;
    }
  } catch (err) {
    console.error("stripe webhook handler failed", event.type, err);
    // A 500 makes Stripe retry the event later.
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
