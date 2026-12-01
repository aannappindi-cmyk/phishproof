import Link from "next/link";
import AppShell from "@/components/AppShell";
import { requireUser, effectivePlan, isOrganizer } from "@/lib/auth";
import { db } from "@/lib/db";
import { scamLabel } from "@/lib/ai";
import { LESSONS, lessonForType } from "@/lib/lessons";
import { messagesLeft } from "@/lib/rounds";

export const dynamic = "force-dynamic";

function pct(n: number, d: number): number | null {
  return d ? Math.round((n / d) * 100) : null;
}

export default async function Dashboard() {
  const user = await requireUser();
  const pool = await db();

  const [{ rows: sess }, { rows: answers }, { rows: types }, { rows: recent }, { rows: lessons }, { rows: active }] = await Promise.all([
    pool.query<{ n: number; avg: number | null }>(
      `SELECT COUNT(*)::int AS n,
              (SELECT ROUND(AVG(score))::int FROM (SELECT score FROM training_sessions
                 WHERE user_id = $1 AND status = 'completed' ORDER BY completed_at DESC LIMIT 10) t) AS avg
         FROM training_sessions WHERE user_id = $1 AND status = 'completed'`,
      [user.id]
    ),
    pool.query<{ phish: number; phish_caught: number; legit: number; legit_ok: number; flags: number; found: number }>(
      `SELECT COUNT(*) FILTER (WHERE is_phishing)::int AS phish,
              COUNT(*) FILTER (WHERE is_phishing AND verdict = 'phishing')::int AS phish_caught,
              COUNT(*) FILTER (WHERE NOT is_phishing)::int AS legit,
              COUNT(*) FILTER (WHERE NOT is_phishing AND verdict = 'legit')::int AS legit_ok,
              COALESCE(SUM(flags_total) FILTER (WHERE is_phishing), 0)::int AS flags,
              COALESCE(SUM(flags_found) FILTER (WHERE is_phishing), 0)::int AS found
         FROM scenarios WHERE user_id = $1 AND verdict IS NOT NULL`,
      [user.id]
    ),
    pool.query<{ scam_type: string; n: number; ok: number }>(
      `SELECT scam_type, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE verdict_correct)::int AS ok
         FROM scenarios WHERE user_id = $1 AND verdict IS NOT NULL GROUP BY scam_type`,
      [user.id]
    ),
    pool.query<{ id: number; club: string; score: number; verdicts_correct: number; completed_at: Date }>(
      `SELECT id, club, score, verdicts_correct, completed_at FROM training_sessions
        WHERE user_id = $1 AND status = 'completed' ORDER BY completed_at DESC LIMIT 5`,
      [user.id]
    ),
    pool.query<{ slug: string; best_score: number; total: number }>(
      "SELECT slug, best_score, total FROM lesson_progress WHERE user_id = $1",
      [user.id]
    ),
    pool.query<{ id: number; answered: number }>(
      `SELECT t.id, (SELECT COUNT(*)::int FROM scenarios s WHERE s.session_id = t.id AND s.verdict IS NOT NULL) AS answered
         FROM training_sessions t WHERE t.user_id = $1 AND t.status = 'active' ORDER BY t.created_at DESC LIMIT 1`,
      [user.id]
    ),
  ]);

  const a = answers[0];
  const caughtPct = pct(a.phish_caught, a.phish);
  const flagsPct = pct(a.found, a.flags);
  const legitPct = pct(a.legit_ok, a.legit);
  const weak = types
    .map((t) => ({ ...t, rate: Math.round((t.ok / t.n) * 100) }))
    .sort((x, y) => x.rate - y.rate || y.n - x.n);
  const done = new Set(lessons.map((l) => l.slug));
  const nextLesson = weak[0] && weak[0].rate < 100 ? lessonForType(weak[0].scam_type) : LESSONS.find((l) => !done.has(l.slug));
  const pro = effectivePlan(user) === "pro";
  const left = await messagesLeft(user);
  const first = user.name.split(" ")[0];

  return (
    <AppShell
      user={user}
      active="dashboard"
      title={`Welcome back, ${first}`}
      crumb={new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
      actions={
        <>
          <Link href="/check" className="btn secondary">Check a message</Link>
          <Link href={active[0] ? `/training/${active[0].id}` : "/training"} className="btn">
            {active[0] ? "Continue training" : "Start training"}
          </Link>
        </>
      }
    >
      {active[0] && (
        <div className="notice">
          <p>
            You&apos;re partway through a training session ({active[0].answered} of 5 answered).{" "}
            <Link href={`/training/${active[0].id}`}>Pick up where you left off</Link>
          </p>
        </div>
      )}

      <div className="kpis">
        <div className="kpi">
          <div className="k-label">Training score</div>
          <div className="k-value">{sess[0].avg ?? "–"}<small>{sess[0].avg !== null ? " / 100" : ""}</small></div>
          <div className="k-sub">{sess[0].n ? `Average of last ${Math.min(sess[0].n, 10)} sessions` : "Finish a session to get a score"}</div>
        </div>
        <div className="kpi">
          <div className="k-label">Phishing reported</div>
          <div className="k-value">{caughtPct ?? "–"}<small>{caughtPct !== null ? "%" : ""}</small></div>
          <div className="k-sub">{a.phish ? `${a.phish_caught} of ${a.phish} scams caught` : "No scams seen yet"}</div>
        </div>
        <div className="kpi">
          <div className="k-label">Red flags found</div>
          <div className="k-value">{flagsPct ?? "–"}<small>{flagsPct !== null ? "%" : ""}</small></div>
          <div className="k-sub">{legitPct !== null ? `Trusted ${legitPct}% of real messages` : "Across all phishing messages"}</div>
        </div>
        <div className="kpi">
          <div className="k-label">Lessons completed</div>
          <div className="k-value">{done.size}<small> / {LESSONS.length}</small></div>
          <div className="k-sub">{done.size === LESSONS.length ? "All done" : "Short reads with quizzes"}</div>
        </div>
      </div>

      <div className="grid-2-1">
        <div>
          <div className="panel">
            <div className="panel-head">
              <h2>Accuracy by scam type</h2>
              <span className="small muted">Share of messages you called correctly</span>
            </div>
            <div className="panel-body">
              {weak.length === 0 ? (
                <p className="muted">Complete a training session to see where you&apos;re strong and where scammers could still get you.</p>
              ) : (
                <div role="table" aria-label="Accuracy by scam type">
                  {weak.map((t) => (
                    <div className="meter-row" role="row" key={t.scam_type}>
                      <span role="cell">{scamLabel(t.scam_type)} <span className="muted small">({t.n})</span></span>
                      <span role="cell" className="meter" aria-hidden="true"><span style={{ width: `${t.rate}%` }} /></span>
                      <span role="cell" className="val">{t.rate}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Recent sessions</h2>
              <Link href="/training" className="small">All sessions</Link>
            </div>
            {recent.length === 0 ? (
              <div className="empty">No finished sessions yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Date</th><th>Organization</th><th className="num">Correct</th><th className="num">Score</th><th></th></tr>
                  </thead>
                  <tbody>
                    {recent.map((r) => (
                      <tr key={r.id}>
                        <td>{new Date(r.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td>
                        <td>{r.club}</td>
                        <td className="num">{r.verdicts_correct} / 5</td>
                        <td className="num">{r.score}</td>
                        <td className="num"><Link href={`/training/${r.id}`}>Review</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div>
          {nextLesson && (
            <div className="panel">
              <div className="panel-head"><h3>Recommended lesson</h3></div>
              <div className="panel-body">
                <p style={{ fontWeight: 500, color: "var(--ink)", marginBottom: 4 }}>{nextLesson.title}</p>
                <p className="muted small">{weak[0] && weak[0].rate < 100 ? `Picked because ${scamLabel(weak[0].scam_type).toLowerCase()} messages trip you up most.` : nextLesson.summary}</p>
                <Link href={`/learn/${nextLesson.slug}`} className="btn secondary sm">Read · {nextLesson.minutes} min</Link>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-head"><h3>Organization</h3></div>
            <div className="panel-body">
              {user.org_id ? (
                <>
                  <p style={{ fontWeight: 500, color: "var(--ink)", marginBottom: 4 }}>{user.org_name}</p>
                  <p className="muted small">
                    {isOrganizer(user) ? "You're an organizer. See every member's progress on the team page." : "Your organizers can see your training progress and scores."}
                  </p>
                  {isOrganizer(user) ? (
                    <Link href="/team" className="btn secondary sm">Open team view</Link>
                  ) : (
                    <Link href="/account#organization" className="btn secondary sm">Organization settings</Link>
                  )}
                </>
              ) : (
                <>
                  <p className="muted small">Run training for a club or team? Create an organization to invite members and track their progress, or join one with an invite code.</p>
                  <Link href="/account#organization" className="btn secondary sm">Create or join</Link>
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h3>Plan</h3></div>
            <div className="panel-body">
              <p style={{ marginBottom: 4 }}>
                <span className={`badge ${pro ? "navy" : ""}`}>{pro ? (user.org_plan === "pro" ? "Club Pro" : "Pro") : "Free"}</span>
              </p>
              <p className="muted small">{left} training messages left today.</p>
              {!pro && <Link href="/upgrade?plan=pro" className="btn sm">Upgrade to Pro</Link>}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
