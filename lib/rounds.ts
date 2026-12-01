import { db } from "./db";
import type { User } from "./auth";
import { effectivePlan } from "./auth";
import { LIMITS } from "./plans";
import type { Scenario } from "./ai";
import type { RoundPlan } from "./training";

export type SessionRow = {
  id: number;
  user_id: number;
  school: string;
  club: string;
  plan: RoundPlan[];
  status: "active" | "completed";
  score: number | null;
  verdicts_correct: number;
  flags_found: number;
  flags_total: number;
  false_marks: number;
  created_at: Date;
  completed_at: Date | null;
};

export type RoundRow = {
  id: number;
  round_index: number;
  scam_type: string;
  channel: string;
  difficulty: string;
  content: Scenario;
  is_phishing: boolean;
  verdict: "phishing" | "legit" | null;
  marked: string[] | null;
  verdict_correct: boolean | null;
  flags_found: number | null;
  flags_total: number | null;
  false_marks: number | null;
  round_score: number | null;
  seeded: boolean;
};

export async function loadSession(user: User, id: number): Promise<SessionRow | null> {
  if (!Number.isInteger(id)) return null;
  const pool = await db();
  const { rows } = await pool.query<SessionRow>("SELECT * FROM training_sessions WHERE id = $1 AND user_id = $2", [
    id,
    user.id,
  ]);
  return rows[0] ?? null;
}

export async function loadRounds(sessionId: number): Promise<RoundRow[]> {
  const pool = await db();
  const { rows } = await pool.query<RoundRow>(
    `SELECT id, round_index, scam_type, channel, difficulty, content, is_phishing, verdict, marked, verdict_correct,
            flags_found, flags_total, false_marks, round_score, seeded
       FROM scenarios WHERE session_id = $1 ORDER BY round_index`,
    [sessionId]
  );
  return rows;
}

/** AI messages left today for this person. */
export async function messagesLeft(user: User): Promise<number> {
  const pool = await db();
  const { rows } = await pool.query<{ n: number }>(
    "SELECT COUNT(*)::int AS n FROM scenarios WHERE user_id = $1 AND NOT seeded AND created_at > NOW() - INTERVAL '1 day'",
    [user.id]
  );
  return Math.max(0, LIMITS[effectivePlan(user)].messagesPerDay - rows[0].n);
}

export async function checksLeft(user: User): Promise<number> {
  const pool = await db();
  const { rows } = await pool.query<{ n: number }>(
    "SELECT COUNT(*)::int AS n FROM email_checks WHERE user_id = $1 AND created_at > NOW() - INTERVAL '1 day'",
    [user.id]
  );
  return Math.max(0, LIMITS[effectivePlan(user)].checksPerDay - rows[0].n);
}
