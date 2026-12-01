import Link from "next/link";
import AppShell from "@/components/AppShell";
import StartForm from "@/components/StartForm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SCAM_TYPES } from "@/lib/ai";
import { messagesLeft } from "@/lib/rounds";
import { ROUNDS_PER_SESSION } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function TrainingPage() {
  const user = await requireUser();
  const pool = await db();
  const { rows: sessions } = await pool.query<{
    id: number;
    club: string;
    status: string;
    score: number | null;
    verdicts_correct: number;
    created_at: Date;
    answered: number;
  }>(
    `SELECT t.id, t.club, t.status, t.score, t.verdicts_correct, t.created_at,
            (SELECT COUNT(*)::int FROM scenarios s WHERE s.session_id = t.id AND s.verdict IS NOT NULL) AS answered
       FROM training_sessions t WHERE t.user_id = $1 ORDER BY t.created_at DESC LIMIT 20`,
    [user.id]
  );
  const { rows: last } = await pool.query<{ school: string; club: string }>(
    "SELECT school, club FROM training_sessions WHERE user_id = $1 AND plan <> '[]' ORDER BY created_at DESC LIMIT 1",
    [user.id]
  );
  const left = await messagesLeft(user);
  const active = sessions.filter((s) => s.status === "active");
  const school = last[0]?.school ?? user.org_school ?? "";
  const club = last[0]?.club ?? user.org_name ?? "";

  return (
    <AppShell user={user} active="training" title="Inbox training" crumb="Practice">
      {active.length > 0 && (
        <div className="notice">
          <p>
            You have an unfinished session ({active[0].answered} of {ROUNDS_PER_SESSION} answered).{" "}
            <Link href={`/training/${active[0].id}`}>Continue where you left off</Link>
          </p>
        </div>
      )}

      <div className="grid-2-1">
        <div className="panel">
          <div className="panel-head">
            <h2>New training session</h2>
            <span className="small muted">{left} AI messages left today</span>
          </div>
          <div className="panel-body">
            <p className="muted">
              You&apos;ll get {ROUNDS_PER_SESSION} messages in a realistic inbox or phone, written for your school and organization.
              Some are phishing and some are legitimate. Flag what looks suspicious, make the call, and get a full
              breakdown after each one.
            </p>
            {left <= 0 && (
              <div className="notice warn">
                <p>
                  You&apos;ve used today&apos;s training messages. <Link href="/upgrade?plan=pro">Upgrade to Pro for more</Link>, or try a{" "}
                  <Link href="/learn">lesson and quiz</Link> in the meantime.
                </p>
              </div>
            )}
            <StartForm scamTypes={SCAM_TYPES} school={school} club={club} disabled={left <= 0} />
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <h3>How scoring works</h3>
          </div>
          <div className="panel-body small">
            <p><strong>Phishing, reported:</strong> 50 points, plus up to 50 more for the red flags you catch. Each normal part you flag costs 5.</p>
            <p><strong>Phishing, trusted:</strong> 0 points. That&apos;s the mistake that costs money.</p>
            <p><strong>Legitimate, trusted:</strong> 100 points.</p>
            <p><strong>Legitimate, reported:</strong> 0 points. Too many false alarms and people start ignoring real warnings.</p>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Your sessions</h2>
        </div>
        {sessions.length === 0 ? (
          <div className="empty">No sessions yet. Your first one takes about five minutes.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Organization</th>
                  <th>Status</th>
                  <th className="num">Correct calls</th>
                  <th className="num">Score</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>{new Date(s.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                    <td>{s.club}</td>
                    <td>
                      {s.status === "completed" ? <span className="badge ok">Completed</span> : <span className="badge warn">In progress</span>}
                    </td>
                    <td className="num">{s.status === "completed" ? `${s.verdicts_correct} / ${ROUNDS_PER_SESSION}` : `${s.answered} answered`}</td>
                    <td className="num">{s.score ?? "–"}</td>
                    <td className="num">
                      <Link href={`/training/${s.id}`}>{s.status === "completed" ? "Review" : "Continue"}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
