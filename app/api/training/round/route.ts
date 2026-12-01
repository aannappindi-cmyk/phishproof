import { NextResponse } from "next/server";
import { getCurrentUser, effectivePlan } from "@/lib/auth";
import { db } from "@/lib/db";
import { generateScenario, toPublic, type Scenario } from "@/lib/ai";
import { loadSession, messagesLeft } from "@/lib/rounds";
import { LIMITS } from "@/lib/plans";

export const maxDuration = 60;

// Returns message number `index` of a training session, writing it with the AI
// the first time it's asked for. Answers are never sent until the person answers.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const session = await loadSession(user, Number(body.sessionId));
  if (!session) return NextResponse.json({ error: "Training session not found." }, { status: 404 });
  const index = Number(body.index);
  const plan = session.plan[index];
  if (!plan) return NextResponse.json({ error: "That message doesn't exist." }, { status: 400 });

  const pool = await db();
  const existing = await pool.query<{ content: Scenario }>(
    "SELECT content FROM scenarios WHERE session_id = $1 AND round_index = $2",
    [session.id, index]
  );
  if (existing.rows[0]) return NextResponse.json({ message: toPublic(existing.rows[0].content) });

  if ((await messagesLeft(user)) <= 0) {
    const pro = effectivePlan(user) === "pro";
    return NextResponse.json(
      {
        error: pro
          ? "You've reached today's training limit. Come back tomorrow."
          : `Free accounts get ${LIMITS.free.messagesPerDay} training messages a day (${LIMITS.free.messagesPerDay / 5} sessions). Upgrade to Pro for more.`,
        limit: true,
      },
      { status: 429 }
    );
  }

  try {
    const scenario = await generateScenario({
      school: session.school,
      club: session.club,
      scamType: plan.scamType,
      channel: plan.channel,
      difficulty: plan.difficulty,
      isPhishing: plan.isPhishing,
    });
    const inserted = await pool.query<{ content: Scenario }>(
      `INSERT INTO scenarios (user_id, school, club, scam_type, channel, difficulty, content, session_id, round_index, is_phishing)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (session_id, round_index) DO NOTHING
       RETURNING content`,
      [user.id, session.school, session.club, plan.scamType, plan.channel, plan.difficulty, JSON.stringify(scenario), session.id, index, plan.isPhishing]
    );
    // A parallel request may have written this message first; use that one.
    const row =
      inserted.rows[0] ??
      (await pool.query<{ content: Scenario }>("SELECT content FROM scenarios WHERE session_id = $1 AND round_index = $2", [session.id, index])).rows[0];
    return NextResponse.json({ message: toPublic(row.content) });
  } catch (err) {
    console.error("round generation failed", err);
    const message =
      err instanceof Error && err.message.startsWith("The AI")
        ? err.message
        : "Something went wrong writing this message. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
