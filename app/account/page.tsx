import Link from "next/link";
import AppShell from "@/components/AppShell";
import { ProfileForm, PasswordForm, JoinForm, CreateOrgForm } from "@/components/Forms";
import { requireUser, effectivePlan, isOrganizer } from "@/lib/auth";
import { leaveOrg, signOutOtherDevices } from "@/app/actions";
import { startCheckout, cancelSubscription, openBillingPortal } from "@/app/billing/actions";
import { PRICES, LIMITS, dollars } from "@/lib/plans";
import { stripeConfigured, stripeTestMode } from "@/lib/stripe";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  const user = await requireUser();
  const pool = await db();
  const { rows: orgRows } = user.org_id
    ? await pool.query<{ stripe_subscription_id: string | null; members: number }>(
        `SELECT o.stripe_subscription_id, (SELECT COUNT(*)::int FROM users u WHERE u.org_id = o.id) AS members
           FROM organizations o WHERE o.id = $1`,
        [user.org_id]
      )
    : { rows: [] };
  const org = orgRows[0];
  const pro = effectivePlan(user) === "pro";
  const organizer = isOrganizer(user);
  const demo = user.email === "demo@demo.com";
  const since = new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <AppShell user={user} active="account" title="Account" crumb={`Member since ${since}`}>
      {notice && <div className="notice"><p>{notice}</p></div>}

      <div className="panel">
        <div className="panel-head"><h2>Profile</h2></div>
        <div className="panel-body"><ProfileForm name={user.name} email={user.email} /></div>
      </div>

      <div className="panel" id="organization">
        <div className="panel-head">
          <h2>Organization</h2>
          {user.org_id && <span className={`badge ${organizer ? "navy" : ""}`}>{organizer ? "Organizer" : "Member"}</span>}
        </div>
        <div className="panel-body">
          {user.org_id ? (
            <>
              <p>
                You&apos;re {organizer ? "an organizer" : "a member"} of <strong>{user.org_name}</strong>
                {user.org_school ? ` (${user.org_school})` : ""}, which has {org?.members ?? 1} member{org?.members === 1 ? "" : "s"} and is
                on the {user.org_plan === "pro" ? "Club Pro" : "Free"} plan.
              </p>
              <p className="muted small">
                {organizer
                  ? "Organizers can invite people, manage roles and see everyone's training results."
                  : "Your organizers can see your training scores, sessions and lesson progress, but never the messages you check with the message checker."}
              </p>
              <div className="btn-row">
                {organizer && <Link href="/team" className="btn">Manage team</Link>}
                <form action={leaveOrg}>
                  <button className="btn danger" type="submit">Leave organization</button>
                </form>
              </div>
            </>
          ) : (
            <div className="grid-2">
              <div>
                <h3>Join with an invite code</h3>
                <p className="muted small">Your organizer can find the code on their team page.</p>
                <JoinForm />
              </div>
              <div>
                <h3>Start an organization</h3>
                <p className="muted small">
                  For club officers and team leads. Invite members, see their progress and export reports. Free for up to{" "}
                  {LIMITS.free.orgMembers} people.
                </p>
                <CreateOrgForm school="" />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="panel" id="billing">
        <div className="panel-head">
          <h2>Plan & billing</h2>
          <span className={`badge ${pro ? "navy" : ""}`}>{pro ? (user.org_plan === "pro" ? "Club Pro" : "Pro") : "Free"}</span>
        </div>
        <div className="panel-body">
          {stripeTestMode() && (
            <div className="notice warn">
              <p>
                Payments are in <strong>test mode</strong>: no real money moves. Use card <span className="mono">4242 4242 4242 4242</span>,
                any future date and any CVC.
              </p>
            </div>
          )}
          {!stripeConfigured() && (
            <div className="notice warn"><p>Online checkout isn&apos;t configured on this server yet.</p></div>
          )}
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Plan</th><th>Includes</th><th className="num">Price</th><th></th></tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Free</strong></td>
                  <td className="small">{LIMITS.free.messagesPerDay / 5} training sessions and {LIMITS.free.checksPerDay} message checks a day, all lessons</td>
                  <td className="num">$0</td>
                  <td className="num">{!pro && <span className="badge">Current</span>}</td>
                </tr>
                <tr>
                  <td><strong>Pro</strong></td>
                  <td className="small">{LIMITS.pro.messagesPerDay / 5} sessions and {LIMITS.pro.checksPerDay} checks a day, for you</td>
                  <td className="num">{dollars(PRICES.pro.amount)}/mo</td>
                  <td className="num">
                    {user.plan === "pro" ? (
                      demo ? <span className="badge navy">Included</span> : user.stripe_subscription_id ? (
                        <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                          <form action={openBillingPortal}>
                            <input type="hidden" name="which" value="pro" />
                            <button className="btn secondary sm">Billing & invoices</button>
                          </form>
                          <form action={cancelSubscription}>
                            <input type="hidden" name="which" value="pro" />
                            <button className="btn danger sm">Cancel</button>
                          </form>
                        </div>
                      ) : <span className="badge navy">Current</span>
                    ) : (
                      <form action={startCheckout}>
                        <input type="hidden" name="plan" value="pro" />
                        <button className="btn sm" disabled={!stripeConfigured() || user.org_plan === "pro"}>Upgrade</button>
                      </form>
                    )}
                  </td>
                </tr>
                <tr>
                  <td><strong>Club Pro</strong></td>
                  <td className="small">Pro for every member, up to {LIMITS.pro.orgMembers} people, plus CSV reports</td>
                  <td className="num">{dollars(PRICES.club.amount)}/mo</td>
                  <td className="num">
                    {user.org_plan === "pro" ? (
                      organizer && org?.stripe_subscription_id ? (
                        <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                          <form action={openBillingPortal}>
                            <input type="hidden" name="which" value="club" />
                            <button className="btn secondary sm">Billing & invoices</button>
                          </form>
                          <form action={cancelSubscription}>
                            <input type="hidden" name="which" value="club" />
                            <button className="btn danger sm">Cancel</button>
                          </form>
                        </div>
                      ) : <span className="badge navy">Current</span>
                    ) : organizer ? (
                      <form action={startCheckout}>
                        <input type="hidden" name="plan" value="club" />
                        <button className="btn sm" disabled={!stripeConfigured()}>Upgrade organization</button>
                      </form>
                    ) : (
                      <span className="small muted">{user.org_id ? "Ask an organizer" : "Create an organization first"}</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="small muted" style={{ marginTop: 14 }}>
            Payments are processed by Stripe. PhishProof never sees or stores your card number. Use Billing & invoices to download receipts, update your card or cancel.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-head"><h2>Password</h2></div>
          <div className="panel-body">
            {demo ? <p className="muted">The demo account&apos;s password can&apos;t be changed.</p> : <PasswordForm />}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><h2>Sign-in security</h2></div>
          <div className="panel-body">
            <p className="muted">If you signed in on a shared or lost device, sign out everywhere else. You&apos;ll stay signed in here.</p>
            <form action={signOutOtherDevices}>
              <button className="btn secondary" type="submit">Sign out of other devices</button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
