import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import { InviteForm, OrgSettingsForm, CopyField } from "@/components/Forms";
import { requireUser, isOrganizer } from "@/lib/auth";
import { db } from "@/lib/db";
import { teamMembers } from "@/lib/team";
import { scamLabel } from "@/lib/ai";
import { LESSONS } from "@/lib/lessons";
import { LIMITS } from "@/lib/plans";
import { removeMember, setRole, revokeInvite, regenerateCode } from "./actions";

export const dynamic = "force-dynamic";

function ago(d: Date | null): string {
  if (!d) return "Never";
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function TeamPage() {
  const user = await requireUser();
  if (!isOrganizer(user)) redirect("/dashboard");
  const orgId = user.org_id!;
  const pool = await db();
  const [members, { rows: orgRows }, { rows: invites }, { rows: types }] = await Promise.all([
    teamMembers(orgId),
    pool.query<{ invite_code: string; plan: "free" | "pro" }>("SELECT invite_code, plan FROM organizations WHERE id = $1", [orgId]),
    pool.query<{ id: number; email: string; created_at: Date }>(
      "SELECT id, email, created_at FROM org_invites WHERE org_id = $1 AND accepted_at IS NULL ORDER BY created_at DESC",
      [orgId]
    ),
    pool.query<{ scam_type: string; n: number; ok: number }>(
      `SELECT s.scam_type, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE s.verdict_correct)::int AS ok
         FROM scenarios s JOIN users u ON u.id = s.user_id
        WHERE u.org_id = $1 AND s.verdict IS NOT NULL GROUP BY s.scam_type ORDER BY COUNT(*) FILTER (WHERE s.verdict_correct)::float / COUNT(*)`,
      [orgId]
    ),
  ]);
  const org = orgRows[0];
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const inviteLink = `${proto}://${host}/join/${org.invite_code}`;
  const cap = LIMITS[org.plan].orgMembers;

  const trained = members.filter((m) => m.sessions > 0);
  const scored = members.filter((m) => m.avg_score !== null);
  const teamAvg = scored.length ? Math.round(scored.reduce((a, m) => a + (m.avg_score ?? 0), 0) / scored.length) : null;
  const phish = members.reduce((a, m) => a + m.phish, 0);
  const caught = members.reduce((a, m) => a + m.phish_caught, 0);
  const active30 = members.filter((m) => m.last_active && Date.now() - new Date(m.last_active).getTime() < 30 * 86400000).length;
  const needsHelp = members.filter((m) => m.sessions === 0 || (m.avg_score ?? 100) < 60);

  return (
    <AppShell
      user={user}
      active="team"
      title={user.org_name ?? "Team"}
      crumb={`Team · ${members.length} of ${cap} seats · ${org.plan === "pro" ? "Club Pro" : "Free plan"}`}
      actions={
        org.plan === "pro" ? (
          <a href="/team/export" className="btn secondary">Export CSV report</a>
        ) : (
          <Link href="/upgrade?plan=club" className="btn secondary">Upgrade to Club Pro</Link>
        )
      }
    >
      <div className="kpis">
        <div className="kpi">
          <div className="k-label">Members trained</div>
          <div className="k-value">{trained.length}<small> of {members.length}</small></div>
          <div className="k-sub">Finished at least one session</div>
        </div>
        <div className="kpi">
          <div className="k-label">Team average score</div>
          <div className="k-value">{teamAvg ?? "–"}<small>{teamAvg !== null ? " / 100" : ""}</small></div>
          <div className="k-sub">Average of members&apos; averages</div>
        </div>
        <div className="kpi">
          <div className="k-label">Phishing reported</div>
          <div className="k-value">{phish ? Math.round((caught / phish) * 100) : "–"}<small>{phish ? "%" : ""}</small></div>
          <div className="k-sub">{caught} of {phish} simulated scams</div>
        </div>
        <div className="kpi">
          <div className="k-label">Active in last 30 days</div>
          <div className="k-value">{active30}<small> of {members.length}</small></div>
          <div className="k-sub">Training or lessons</div>
        </div>
      </div>

      {needsHelp.length > 0 && (
        <div className="notice warn">
          <p>
            <strong>{needsHelp.length} {needsHelp.length === 1 ? "member needs" : "members need"} attention:</strong>{" "}
            {needsHelp.slice(0, 4).map((m) => m.name.split(" ")[0]).join(", ")}
            {needsHelp.length > 4 ? ` and ${needsHelp.length - 4} more` : ""} haven&apos;t trained yet or are averaging under 60.
          </p>
        </div>
      )}

      <div className="panel">
        <div className="panel-head">
          <h2>Members</h2>
          <span className="small muted">Organizers can see scores, not the messages members check.</span>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th className="num">Sessions</th>
                <th className="num">Avg score</th>
                <th className="num">Scams reported</th>
                <th className="num">Lessons</th>
                <th>Last active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div style={{ fontWeight: 500, color: "var(--ink)" }}>{m.name}{m.id === user.id ? " (you)" : ""}</div>
                    <div className="small muted">{m.email}</div>
                  </td>
                  <td>{m.org_role === "organizer" ? <span className="badge navy">Organizer</span> : <span className="badge">Member</span>}</td>
                  <td className="num">{m.sessions}</td>
                  <td className="num">
                    {m.avg_score === null ? "–" : (
                      <span className={`badge ${m.avg_score >= 80 ? "ok" : m.avg_score >= 60 ? "warn" : "bad"}`}>{m.avg_score}</span>
                    )}
                  </td>
                  <td className="num">{m.phish ? `${m.phish_caught}/${m.phish}` : "–"}</td>
                  <td className="num">{m.lessons}/{LESSONS.length}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{ago(m.last_active)}</td>
                  <td className="actions">
                    <form action={setRole}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="role" value={m.org_role === "organizer" ? "member" : "organizer"} />
                      <button className="linkbtn small" type="submit">
                        {m.org_role === "organizer" ? "Make member" : "Make organizer"}
                      </button>
                    </form>
                    {m.id !== user.id && (
                      <form action={removeMember}>
                        <input type="hidden" name="id" value={m.id} />
                        <button className="linkbtn small" style={{ color: "var(--bad)" }} type="submit">Remove</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-head"><h2>Invite members</h2></div>
          <div className="panel-body">
            <CopyField label="Invite link (anyone with it can join)" value={inviteLink} />
            <div className="field">
              <label>Invite code</label>
              <div className="btn-row">
                <span className="mono" style={{ fontSize: "1.2rem", color: "var(--ink)", letterSpacing: "0.05em" }}>{org.invite_code}</span>
                <form action={regenerateCode}>
                  <button className="linkbtn small" type="submit">Replace code (old link stops working)</button>
                </form>
              </div>
            </div>
            <hr style={{ border: "none", borderTop: "1px solid var(--line)", margin: "18px 0" }} />
            <p className="small muted">
              Add people by email so they join automatically when they sign up with that address. Then share the invite
              link with them in your group chat or by email.
            </p>
            <InviteForm />
          </div>
        </div>

        <div>
          <div className="panel">
            <div className="panel-head"><h2>Pending invites ({invites.length})</h2></div>
            {invites.length === 0 ? (
              <div className="empty">No pending invites.</div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <tbody>
                    {invites.map((i) => (
                      <tr key={i.id}>
                        <td>{i.email}<div className="small muted">Invited {ago(i.created_at).toLowerCase()}</div></td>
                        <td className="num">
                          <form action={revokeInvite}>
                            <input type="hidden" name="id" value={i.id} />
                            <button className="linkbtn small" type="submit">Revoke</button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-head"><h2>Where the team struggles</h2></div>
            <div className="panel-body">
              {types.length === 0 ? (
                <p className="muted">Appears once members finish training.</p>
              ) : (
                types.map((t) => {
                  const rate = Math.round((t.ok / t.n) * 100);
                  return (
                    <div className="meter-row" key={t.scam_type}>
                      <span>{scamLabel(t.scam_type)}</span>
                      <span className="meter" aria-hidden="true"><span style={{ width: `${rate}%` }} /></span>
                      <span className="val">{rate}%</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Organization settings</h2></div>
        <div className="panel-body">
          <OrgSettingsForm name={user.org_name ?? ""} school={user.org_school ?? ""} />
        </div>
      </div>
    </AppShell>
  );
}
