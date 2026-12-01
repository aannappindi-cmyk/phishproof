import Link from "next/link";
import AppShell from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { stripe, applyCheckoutSession } from "@/lib/stripe";
import { PRICES, dollars, type PaidPlan } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function BillingSuccess({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  let user = await requireUser();
  let ok = false;
  let plan: PaidPlan | null = null;
  if (session_id) {
    try {
      const session = await stripe().checkout.sessions.retrieve(session_id);
      if (session.metadata?.user_id === String(user.id)) {
        ok = await applyCheckoutSession(session);
        plan = (session.metadata?.plan as PaidPlan) ?? null;
      }
    } catch (err) {
      console.error("checkout verify failed", err);
    }
  }
  if (ok) user = await requireUser(); // reload so the sidebar shows the new plan

  return (
    <AppShell user={user} active="account" title={ok ? "You're upgraded" : "We couldn't confirm your payment"} crumb="Billing">
      <div className="panel" style={{ maxWidth: 640 }}>
        <div className="panel-body">
          {ok && plan ? (
            <>
              <div className="result-banner good" style={{ marginTop: 0 }}>
                <div>
                  <h3>Payment received: {PRICES[plan].name}</h3>
                  <p>{dollars(PRICES[plan].amount)} per month. A receipt is on its way to {user.email}.</p>
                </div>
              </div>
              <p>
                {plan === "club"
                  ? `Everyone in ${user.org_name} now has Pro limits, and your team can grow to 50 members.`
                  : "You now have Pro limits for training and the message checker."}
              </p>
              <div className="btn-row">
                <Link href={plan === "club" ? "/team" : "/training"} className="btn">{plan === "club" ? "Go to team" : "Start training"}</Link>
                <Link href="/account#billing" className="btn secondary">View billing</Link>
              </div>
            </>
          ) : (
            <>
              <p>
                If you completed checkout, your plan will update within a minute. If you were charged and nothing changed,
                contact us with the email address you used.
              </p>
              <Link href="/account#billing" className="btn secondary">Back to billing</Link>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
