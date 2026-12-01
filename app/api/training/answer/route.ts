import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadSession, loadRounds } from "@/lib/rounds";
import { grade } from "@/lib/training";

// Grades one message and, after the last one, closes out the session.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const session = await loadSession(user, Number(body.sessionId));
  if (!session) return NextResponse.json({ error: "Training session not found." }, { status: 404 });
  const index = Number(body.index);
  const verdict = body.verdict === "phishing" ? "phishing" : body.verdict === "legit" ? "legit" : null;
  if (!verdict) return NextResponse.json({ error: "Choose phishing or legitimate." }, { status: 400 });
  const marked: string[] = Array.isArray(body.marked) ? body.marked.map(String).slice(0, 100) : [];

  const pool = await db();
  const rounds = await loadRounds(session.id);
  const round = rounds.find((r) => r.round_index === index);
  if (!round) return NextResponse.json({ error: "That message hasn't loaded yet." }, { status: 400 });

  if (round.verdict === null) {
    const g = grade(round.content, verdict, marked);
    const keep = marked.filter((k, i) => marked.indexOf(k) === i);
    const { rowCount } = await pool.query(
      `UPDATE scenarios SET verdict = $2, marked = $3, verdict_correct = $4, flags_found = $5, flags_total = $6,
              false_marks = $7, round_score = $8, answered_at = NOW()
        WHERE id = $1 AND verdict IS NULL`,
      [round.id, verdict, JSON.stringify(keep), g.verdictCorrect, g.flagsFound, g.flagsTotal, g.falseMarks, g.roundScore]
    );
    if (rowCount) {
      Object.assign(round, {
        verdict,
        marked: keep,
        verdict_correct: g.verdictCorrect,
        flags_found: g.flagsFound,
        flags_total: g.flagsTotal,
        false_marks: g.falseMarks,
        round_score: g.roundScore,
      });
    } else {
      Object.assign(round, (await loadRounds(session.id)).find((r) => r.round_index === index));
    }
  }

  const answered = (await loadRounds(session.id)).filter((r) => r.verdict !== null);
  let done = false;
  if (answered.length >= session.plan.length && session.status !== "completed") {
    const sum = (f: (r: (typeof answered)[number]) => number) => answered.reduce((a, r) => a + f(r), 0);
    await pool.query(
      `UPDATE training_sessions SET status = 'completed', completed_at = NOW(), score = $2, verdicts_correct = $3,
              flags_found = $4, flags_total = $5, false_marks = $6
        WHERE id = $1`,
      [
        session.id,
        Math.round(sum((r) => r.round_score ?? 0) / answered.length),
        sum((r) => (r.verdict_correct ? 1 : 0)),
        sum((r) => r.flags_found ?? 0),
        sum((r) => r.flags_total ?? 0),
        sum((r) => r.false_marks ?? 0),
      ]
    );
    done = true;
  }

  return NextResponse.json({
    result: {
      scenario: round.content,
      verdict: round.verdict,
      marked: round.marked ?? [],
      verdictCorrect: round.verdict_correct,
      flagsFound: round.flags_found,
      flagsTotal: round.flags_total,
      falseMarks: round.false_marks,
      roundScore: round.round_score,
    },
    done: done || session.status === "completed",
  });
}
