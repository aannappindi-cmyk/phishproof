import { db } from "./db";

export type MemberStats = {
  id: number;
  name: string;
  email: string;
  org_role: "organizer" | "member";
  joined: Date;
  sessions: number;
  avg_score: number | null;
  phish: number;
  phish_caught: number;
  lessons: number;
  last_active: Date | null;
};

export async function teamMembers(orgId: number): Promise<MemberStats[]> {
  const pool = await db();
  const { rows } = await pool.query<MemberStats>(
    `SELECT u.id, u.name, u.email, u.org_role, u.created_at AS joined,
            COALESCE(t.sessions, 0)::int AS sessions, t.avg_score,
            COALESCE(s.phish, 0)::int AS phish, COALESCE(s.phish_caught, 0)::int AS phish_caught,
            COALESCE(l.lessons, 0)::int AS lessons,
            GREATEST(t.last_done, s.last_answer, l.last_lesson) AS last_active
       FROM users u
       LEFT JOIN (SELECT user_id, COUNT(*) AS sessions, ROUND(AVG(score))::int AS avg_score, MAX(completed_at) AS last_done
                    FROM training_sessions WHERE status = 'completed' GROUP BY user_id) t ON t.user_id = u.id
       LEFT JOIN (SELECT user_id, COUNT(*) FILTER (WHERE is_phishing) AS phish,
                         COUNT(*) FILTER (WHERE is_phishing AND verdict = 'phishing') AS phish_caught,
                         MAX(answered_at) AS last_answer
                    FROM scenarios WHERE verdict IS NOT NULL GROUP BY user_id) s ON s.user_id = u.id
       LEFT JOIN (SELECT user_id, COUNT(*) AS lessons, MAX(completed_at) AS last_lesson
                    FROM lesson_progress GROUP BY user_id) l ON l.user_id = u.id
      WHERE u.org_id = $1
      ORDER BY u.org_role = 'organizer' DESC, u.name`,
    [orgId]
  );
  return rows;
}
