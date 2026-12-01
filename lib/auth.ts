import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import { db } from "./db";

const COOKIE = "pp_session";
const SESSION_DAYS = 30;

export type User = {
  id: number;
  email: string;
  name: string;
  plan: "free" | "pro";
  created_at: string;
  tour_done: boolean;
  stripe_subscription_id: string | null;
  org_id: number | null;
  org_role: "organizer" | "member" | null;
  org_name: string | null;
  org_school: string | null;
  org_plan: "free" | "pro" | null;
};

/** Pro if the person pays for themselves or belongs to a Club Pro organization. */
export function effectivePlan(user: Pick<User, "plan" | "org_plan">): "free" | "pro" {
  return user.plan === "pro" || user.org_plan === "pro" ? "pro" : "free";
}

export function isOrganizer(user: User): boolean {
  return user.org_id !== null && user.org_role === "organizer";
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Sessions live in the database; the browser only holds a random token.
export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const pool = await db();
  await pool.query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)", [
    hashToken(token),
    userId,
    expires,
  ]);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const pool = await db();
  const { rows } = await pool.query<User>(
    `SELECT u.id, u.email, u.name, u.plan, u.created_at, u.tour_done, u.stripe_subscription_id,
            u.org_id, CASE WHEN u.org_id IS NULL THEN NULL ELSE u.org_role END AS org_role,
            o.name AS org_name, o.school AS org_school, o.plan AS org_plan
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN organizations o ON o.id = u.org_id
      WHERE s.id = $1 AND s.expires_at > NOW()`,
    [hashToken(token)]
  );
  return rows[0] ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    const pool = await db();
    await pool.query("DELETE FROM sessions WHERE id = $1", [hashToken(token)]);
  }
  jar.delete(COOKIE);
}

/** Signs the person out everywhere except this browser. */
export async function destroyOtherSessions(userId: number): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  const pool = await db();
  await pool.query("DELETE FROM sessions WHERE user_id = $1 AND id <> $2", [userId, token ? hashToken(token) : ""]);
}
