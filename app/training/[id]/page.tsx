import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import TrainingPlayer from "@/components/TrainingPlayer";
import MessageView from "@/components/MessageView";
import RoundResult, { type RoundOutcome } from "@/components/RoundResult";
import { requireUser } from "@/lib/auth";
import { loadSession, loadRounds, type RoundRow } from "@/lib/rounds";
import { toPublic, scamLabel, type PublicScenario } from "@/lib/ai";
import { lessonForType } from "@/lib/lessons";

export const dynamic = "force-dynamic";

function outcomeOf(r: RoundRow): RoundOutcome | null {
  if (r.verdict === null || r.seeded) return null;
  return {
    scenario: r.content,
    verdict: r.verdict,
    marked: r.marked ?? [],
    verdictCorrect: Boolean(r.verdict_correct),
    flagsFound: r.flags_found ?? 0,
    flagsTotal: r.flags_total ?? 0,
    falseMarks: r.false_marks ?? 0,
    roundScore: r.round_score ?? 0,
  };
}

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const session = await loadSession(user, Number(id));
  if (!session) notFound();
  const rounds = await loadRounds(session.id);
  const date = new Date(session.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  if (session.status === "active") {
    const messages: Record<number, PublicScenario> = {};
    const outcomes: Record<number, RoundOutcome> = {};
    for (const r of rounds) {
      messages[r.round_index] = toPublic(r.content);
      const o = outcomeOf(r);
      if (o) outcomes[r.round_index] = o;
    }
    return (
      <AppShell
        user={user}
        active="training"
        title={`Training session · ${session.club}`}
        crumb={<><Link href="/training">Inbox training</Link> / {date}</>}
      >
        <TrainingPlayer
          sessionId={session.id}
          total={session.plan.length}
          channels={session.plan.map((p) => p.channel)}
          initialMessages={messages}
          initialOutcomes={outcomes}
          recipient={user.name}
          school={session.school}
          showTour={!user.tour_done}
        />
      </AppShell>
    );
  }

  // Completed: summary and a review of every message.
  const phishingRounds = rounds.filter((r) => r.is_phishing);
  const caught = phishingRounds.filter((r) => r.verdict === "phishing").length;
  const legitRounds = rounds.filter((r) => !r.is_phishing);
  const legitOk = legitRounds.filter((r) => r.verdict === "legit").length;
  const missed = rounds.filter((r) => !r.verdict_correct);
  const focusType = missed[0]?.scam_type ?? [...rounds].sort((a, b) => (a.round_score ?? 0) - (b.round_score ?? 0))[0]?.scam_type;
  const lesson = focusType ? lessonForType(focusType) : null;
  const score = session.score ?? 0;
  const rating = score >= 85 ? "Excellent" : score >= 70 ? "Solid" : score >= 50 ? "Getting there" : "Needs practice";

  return (
    <AppShell
      user={user}
      active="training"
      title="Session results"
      crumb={<><Link href="/training">Inbox training</Link> / {session.club} · {date}</>}
      actions={<Link href="/training" className="btn">Start another session</Link>}
    >
      <div className="kpis">
        <div className="kpi">
          <div className="k-label">Session score</div>
          <div className="k-value">{score}<small> / 100</small></div>
          <div className="k-sub">{rating}</div>
        </div>
        <div className="kpi">
          <div className="k-label">Phishing reported</div>
          <div className="k-value">{caught}<small> of {phishingRounds.length}</small></div>
          <div className="k-sub">Scams you didn&apos;t fall for</div>
        </div>
        <div className="kpi">
          <div className="k-label">Legitimate trusted</div>
          <div className="k-value">{legitOk}<small> of {legitRounds.length}</small></div>
          <div className="k-sub">Real messages you didn&apos;t flag</div>
        </div>
        <div className="kpi">
          <div className="k-label">Red flags caught</div>
          <div className="k-value">{session.flags_found}<small> of {session.flags_total}</small></div>
          <div className="k-sub">{session.false_marks} false flag{session.false_marks === 1 ? "" : "s"}</div>
        </div>
      </div>

      {lesson && (
        <div className="notice">
          <p>
            <strong>Recommended next:</strong> {missed.length ? `you had trouble with "${scamLabel(focusType!)}".` : "keep your edge sharp."}{" "}
            Read <Link href={`/learn/${lesson.slug}`}>{lesson.title}</Link> ({lesson.minutes} min) and take its quiz.
          </p>
        </div>
      )}

      <div className="panel">
        <div className="panel-head"><h2>Message by message</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Theme</th>
                <th>Type</th>
                <th>It was</th>
                <th>You said</th>
                <th className="num">Flags</th>
                <th className="num">Points</th>
              </tr>
            </thead>
            <tbody>
              {rounds.map((r) => (
                <tr key={r.id}>
                  <td className="num" style={{ textAlign: "left" }}>{r.round_index + 1}</td>
                  <td>{scamLabel(r.scam_type)}</td>
                  <td>{r.channel === "text" ? "Text" : "Email"} · {r.difficulty}</td>
                  <td>{r.is_phishing ? <span className="badge bad">Phishing</span> : <span className="badge ok">Legitimate</span>}</td>
                  <td>
                    {r.verdict === "phishing" ? "Reported" : "Trusted"}{" "}
                    {r.verdict_correct ? <span className="badge ok">Right</span> : <span className="badge bad">Wrong</span>}
                  </td>
                  <td className="num">{r.is_phishing ? `${r.flags_found ?? 0}/${r.flags_total ?? 0}` : "–"}</td>
                  <td className="num">{r.round_score ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rounds.map((r) => {
        const o = outcomeOf(r);
        if (!o) return null;
        return (
          <details key={r.id} className="panel" style={{ padding: 0 }}>
            <summary className="panel-head" style={{ cursor: "pointer" }}>
              <h3>Message {r.round_index + 1}: {r.channel === "text" ? "text from" : "email from"} {r.content.sender.name || r.content.sender.address}</h3>
              <span className="small muted">Show review</span>
            </summary>
            <div className="panel-body">
              <MessageView message={toPublic(r.content)} review={{ scenario: r.content, marked: o.marked }} recipient={user.name} school={session.school} />
              <RoundResult outcome={o} />
            </div>
          </details>
        );
      })}
    </AppShell>
  );
}
