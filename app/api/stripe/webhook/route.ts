import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe, applyCheckoutSession, endSubscription } from "@/lib/stripe";

// Optional: set STRIPE_WEBHOOK_SECRET and point a Stripe webhook at /api/stripe/webhook
// so plans stay correct even if someone closes the tab before the success page loads,
// and so cancellations made in Stripe's dashboard downgrade the account.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 501 });

  const payload = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    await applyCheckoutSession(event.data.object);
  } else if (event.type === "customer.subscription.deleted") {
    await endSubscription(event.data.object.id);
  }
  return NextResponse.json({ received: true });
}
