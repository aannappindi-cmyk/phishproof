import { db } from "./db";
import { LIMITS } from "./plans";

export type Org = { id: number; name: string; school: string; invite_code: string; plan: "free" | "pro" };

export async function findOrgByCode(code: string): Promise<Org | null> {
  const pool = await db();
  const { rows } = await pool.query<Org>(
    "SELECT id, name, school, invite_code, plan FROM organizations WHERE invite_code = $1",
    [code.trim().toUpperCase()]
  );
  return rows[0] ?? null;
}

export async function memberCount(orgId: number): Promise<number> {
  const pool = await db();
  const { rows } = await pool.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM users WHERE org_id = $1", [orgId]);
  return rows[0].n;
}

/** Adds a person to an organization. Returns an error message, or null on success. */
export async function joinOrg(userId: number, org: Org): Promise<string | null> {
  const pool = await db();
  const { rows } = await pool.query<{ org_id: number | null; email: string }>(
    "SELECT org_id, email FROM users WHERE id = $1",
    [userId]
  );
  const me = rows[0];
  if (me.org_id === org.id) return null;
  if (me.org_id) return "You're already in an organization. Leave it from your account page first.";
  const cap = LIMITS[org.plan].orgMembers;
  if ((await memberCount(org.id)) >= cap) {
    return `${org.name} is full (${cap} members on its current plan). Ask an organizer to upgrade.`;
  }
  await pool.query("UPDATE users SET org_id = $1, org_role = 'member' WHERE id = $2", [org.id, userId]);
  await pool.query("UPDATE org_invites SET accepted_at = NOW() WHERE org_id = $1 AND email = $2", [org.id, me.email]);
  return null;
}

/** If someone was invited by email, put them in that organization when they sign up. */
export async function joinFromEmailInvite(userId: number, email: string): Promise<void> {
  const pool = await db();
  const { rows } = await pool.query<Org>(
    `SELECT o.id, o.name, o.school, o.invite_code, o.plan
       FROM org_invites i JOIN organizations o ON o.id = i.org_id
      WHERE i.email = $1 AND i.accepted_at IS NULL
      ORDER BY i.created_at LIMIT 1`,
    [email]
  );
  if (rows[0]) await joinOrg(userId, rows[0]);
}
