"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, newInviteCode } from "@/lib/db";
import { requireUser, isOrganizer, type User } from "@/lib/auth";
import type { FormState } from "@/app/actions";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function requireOrganizer(): Promise<User & { org_id: number }> {
  const user = await requireUser();
  if (!isOrganizer(user)) redirect("/dashboard");
  return user as User & { org_id: number };
}

export async function createOrg(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.org_id) return { error: "You're already in an organization." };
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const school = String(form.get("school") ?? "").trim().slice(0, 80);
  if (!name) return { error: "Give your organization a name." };
  const pool = await db();
  const { rows } = await pool.query<{ id: number }>(
    "INSERT INTO organizations (name, school, invite_code, created_by) VALUES ($1, $2, $3, $4) RETURNING id",
    [name, school, newInviteCode(), user.id]
  );
  await pool.query("UPDATE users SET org_id = $1, org_role = 'organizer' WHERE id = $2", [rows[0].id, user.id]);
  revalidatePath("/", "layout");
  redirect("/team");
}

export async function updateOrg(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireOrganizer();
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const school = String(form.get("school") ?? "").trim().slice(0, 80);
  if (!name) return { error: "Give your organization a name." };
  const pool = await db();
  await pool.query("UPDATE organizations SET name = $1, school = $2 WHERE id = $3", [name, school, user.org_id]);
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function inviteMembers(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireOrganizer();
  const raw = String(form.get("emails") ?? "");
  const emails = [...new Set(raw.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
  if (emails.length === 0) return { error: "Enter at least one email address." };
  const bad = emails.filter((e) => !EMAIL_RE.test(e));
  if (bad.length) return { error: `These don't look like email addresses: ${bad.slice(0, 3).join(", ")}` };
  if (emails.length > 50) return { error: "Invite up to 50 people at a time." };

  const pool = await db();
  const { rows: existing } = await pool.query<{ email: string }>(
    "SELECT email FROM users WHERE org_id = $1 AND email = ANY($2)",
    [user.org_id, emails]
  );
  const already = new Set(existing.map((r) => r.email));
  const toInvite = emails.filter((e) => !already.has(e));
  for (const email of toInvite) {
    await pool.query(
      `INSERT INTO org_invites (org_id, email) VALUES ($1, $2)
       ON CONFLICT (org_id, email) DO UPDATE SET created_at = NOW(), accepted_at = NULL`,
      [user.org_id, email]
    );
  }
  revalidatePath("/team");
  const skipped = already.size ? ` ${already.size} already on the team.` : "";
  return {
    ok: `${toInvite.length} ${toInvite.length === 1 ? "person" : "people"} invited.${skipped} Send them the invite link below; when they sign up with that email they join automatically.`,
  };
}

export async function revokeInvite(form: FormData): Promise<void> {
  const user = await requireOrganizer();
  const pool = await db();
  await pool.query("DELETE FROM org_invites WHERE id = $1 AND org_id = $2", [Number(form.get("id")), user.org_id]);
  revalidatePath("/team");
}

export async function removeMember(form: FormData): Promise<void> {
  const user = await requireOrganizer();
  const memberId = Number(form.get("id"));
  if (memberId === user.id) return;
  const pool = await db();
  await pool.query("UPDATE users SET org_id = NULL, org_role = NULL WHERE id = $1 AND org_id = $2", [
    memberId,
    user.org_id,
  ]);
  revalidatePath("/team");
}

export async function setRole(form: FormData): Promise<void> {
  const user = await requireOrganizer();
  const memberId = Number(form.get("id"));
  const role = form.get("role") === "organizer" ? "organizer" : "member";
  const pool = await db();
  if (role === "member") {
    const { rows } = await pool.query<{ n: number }>(
      "SELECT COUNT(*)::int AS n FROM users WHERE org_id = $1 AND org_role = 'organizer' AND id <> $2",
      [user.org_id, memberId]
    );
    if (rows[0].n === 0) return; // an organization always keeps at least one organizer
  }
  await pool.query("UPDATE users SET org_role = $1 WHERE id = $2 AND org_id = $3", [role, memberId, user.org_id]);
  revalidatePath("/team");
  if (memberId === user.id && role === "member") redirect("/dashboard");
}

export async function regenerateCode(): Promise<void> {
  const user = await requireOrganizer();
  const pool = await db();
  await pool.query("UPDATE organizations SET invite_code = $1 WHERE id = $2", [newInviteCode(), user.org_id]);
  revalidatePath("/team");
}
