import Link from "next/link";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import { getCurrentUser, effectivePlan, isOrganizer } from "@/lib/auth";
import { startCheckout } from "@/app/billing/actions";
import { LIMITS, PRICES, dollars, type PaidPlan } from "@/lib/plans";
import { stripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const FEATURES: Record<PaidPlan, string[]> = {
  pro: [
    `${LIMITS.pro.messagesPerDay / 5} training sessions a day (Free: ${LIMITS.free.messagesPerDay / 5})`,
    `${LIMITS.pro.checksPerDay} message checks a day (Free: ${LIMITS.free.checksPerDay})`,
    "All lessons and quizzes",
    "Invoices, receipts and cancellation anytime from your account",
  ],
  club: [
    "Pro limits for every member of your organization",
    `Up to ${LIMITS.pro.orgMembers} members (Free: ${LIMITS.free.orgMembers})`,
    "Team reporting and CSV export",
    "Invoices, receipts and cancellation anytime from your account",
  ],
};

// Where pricing buttons lead: sign in or up if needed, confirm the plan, then Stripe Checkout.
export default async function UpgradePage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan: raw } = await searchParams;
  const plan: PaidPlan = raw === "club" ? "club" : "pro";
  const user = await getCurrentUser();
  if (!user) redirect(`/signup?next=${encodeURIComponent(`/upgrade?plan=${plan}`)}`);

  const price = PRICES[plan];
  let blocker: React.ReactNode = null;
  if (!stripeConfigured()) {
    blocker = <>Online checkout isn&apos;t available right now. Please try again later.</>;
  } else if (plan === "pro" && effectivePlan(user) === "pro") {
    blocker = <>You already have {user.org_plan === "pro" ? `Pro through ${user.org_name}'s Club Pro plan` : "Pro"}. <Link href="/account#billing">View billing</Link></>;
  } else if (plan === "club" && user.org_plan === "pro") {
    blocker = <>{user.org_name} already has Club Pro. <Link href="/team">Go to your team</Link></>;
  } else if (plan === "club" && !user.org_id) {
    blocker = <>Club Pro is bought for an organization. <Link href="/account#organization">Create your organization first</Link> (it takes a minute), then come back to this page.</>;
  } else if (plan === "club" && !isOrganizer(user)) {
    blocker = <>Only an organizer of {user.org_name} can buy Club Pro. Ask one of your organizers to upgrade.</>;
  }

  return (
    <AppShell user={user} active="account" title={`Upgrade to ${plan === "club" ? "Club Pro" : "Pro"}`} crumb="Billing">
      <div className="panel" style={{ maxWidth: 620 }}>
        <div className="panel-head">
          <h2>{price.name}</h2>
          <span className="small muted">Billed monthly · cancel anytime</span>
        </div>
        <div className="panel-body">
          <p style={{ font: "600 2.2rem/1 var(--serif)", color: "var(--ink)", margin: "0 0 6px" }}>
            {dollars(price.amount)}
            <small style={{ font: "400 0.9rem var(--sans)", color: "var(--muted)" }}> / month{plan === "club" && user.org_name ? ` for ${user.org_name}` : ""}</small>
          </p>
          <p className="muted">{price.blurb}</p>
          <ul className="checklist">{FEATURES[plan].map((f) => <li key={f}>{f}</li>)}</ul>
          {blocker ? (
            <div className="notice warn"><p>{blocker}</p></div>
          ) : (
            <form action={startCheckout}>
              <input type="hidden" name="plan" value={plan} />
              <button className="btn lg block" type="submit">Continue to secure checkout</button>
              <p className="small muted" style={{ marginTop: 12, marginBottom: 0 }}>
                You&apos;ll pay on Stripe&apos;s checkout page. Have a promotion code? Enter it there. PhishProof never sees your card number.
              </p>
            </form>
          )}
        </div>
      </div>
      <p className="small muted">
        {plan === "pro" ? <>Buying for a whole club? <Link href="/upgrade?plan=club">See Club Pro</Link>.</> : <>Just for you? <Link href="/upgrade?plan=pro">See Pro</Link>.</>}
      </p>
    </AppShell>
  );
}
