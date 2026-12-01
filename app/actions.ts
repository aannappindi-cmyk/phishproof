"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSession, destroySession, destroyOtherSessions, requireUser } from "@/lib/auth";
import { findOrgByCode, joinOrg, joinFromEmailInvite } from "@/lib/org";
import { safeNext } from "@/lib/next";

export type FormState = { error?: string; ok?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function joinIfInvited(userId: number, email: string, invite: string): Promise<string | null> {
  if (invite) {
    const org = await findOrgByCode(invite);
    if (org) return joinOrg(userId, org);
  }
  await joinFromEmailInvite(userId, email);
  return null;
}

export async function signup(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const invite = String(form.get("invite") ?? "").trim();

  if (!name) return { error: "Please enter your name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const pool = await db();
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [email, name, hash]
  );
  if (!rows[0]) return { error: "An account with that email already exists. Try logging in." };

  await createSession(rows[0].id);
  const joinError = await joinIfInvited(rows[0].id, email, invite);
  redirect(joinError ? `/account?notice=${encodeURIComponent(joinError)}` : safeNext(form.get("next")) ?? "/dashboard");
}

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const invite = String(form.get("invite") ?? "").trim();
  if (!email || !password) return { error: "Please enter your email and password." };

  const pool = await db();
  const { rows } = await pool.query<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = $1",
    [email]
  );
  const user = rows[0];
  const ok = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!user || !ok) return { error: "Incorrect email or password." };

  await createSession(user.id);
  if (invite) {
    const org = await findOrgByCode(invite);
    const joinError = org ? await joinOrg(user.id, org) : "That invite link is no longer valid.";
    if (joinError) redirect(`/account?notice=${encodeURIComponent(joinError)}`);
  }
  redirect(safeNext(form.get("next")) ?? "/dashboard");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function updateProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!name) return { error: "Please enter your name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  if (user.email === "demo@demo.com" && email !== user.email) {
    return { error: "The demo account's email can't be changed." };
  }
  const pool = await db();
  try {
    await pool.query("UPDATE users SET name = $1, email = $2 WHERE id = $3", [name, email, user.id]);
  } catch {
    return { error: "Another account already uses that email." };
  }
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (user.email === "demo@demo.com") return { error: "The demo account's password can't be changed." };
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  const pool = await db();
  const { rows } = await pool.query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [user.id]);
  if (!(await bcrypt.compare(current, rows[0].password_hash))) return { error: "Your current password is incorrect." };
  await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [await bcrypt.hash(next, 10), user.id]);
  await destroyOtherSessions(user.id);
  return { ok: "Password changed. You've been signed out on other devices." };
}

export async function signOutOtherDevices(): Promise<void> {
  const user = await requireUser();
  await destroyOtherSessions(user.id);
  redirect("/account?notice=" + encodeURIComponent("Signed out of all other devices."));
}

export async function completeTour(): Promise<void> {
  const user = await requireUser();
  const pool = await db();
  await pool.query("UPDATE users SET tour_done = TRUE WHERE id = $1", [user.id]);
}

export async function joinWithCode(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const code = String(form.get("code") ?? "").trim();
  if (!code) return { error: "Enter the invite code your organizer gave you." };
  const org = await findOrgByCode(code);
  if (!org) return { error: "No organization uses that code. Check it and try again." };
  const error = await joinOrg(user.id, org);
  if (error) return { error };
  revalidatePath("/", "layout");
  return { ok: `You joined ${org.name}.` };
}

export async function leaveOrg(): Promise<void> {
  const user = await requireUser();
  if (!user.org_id) redirect("/account");
  const pool = await db();
  if (user.org_role === "organizer") {
    const { rows } = await pool.query<{ n: number }>(
      "SELECT COUNT(*)::int AS n FROM users WHERE org_id = $1 AND org_role = 'organizer' AND id <> $2",
      [user.org_id, user.id]
    );
    if (rows[0].n === 0) {
      redirect(
        "/account?notice=" +
          encodeURIComponent("You're the only organizer. Make someone else an organizer on the Team page before leaving.")
      );
    }
  }
  await pool.query("UPDATE users SET org_id = NULL, org_role = NULL WHERE id = $1", [user.id]);
  revalidatePath("/", "layout");
  redirect("/account?notice=" + encodeURIComponent(`You left ${user.org_name}.`));
}
