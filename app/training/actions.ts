"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SCAM_TYPES } from "@/lib/ai";
import { planSession, type SessionOptions } from "@/lib/training";
import { messagesLeft } from "@/lib/rounds";
import type { FormState } from "@/app/actions";

function clean(value: unknown, max: number): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function startSession(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const school = clean(form.get("school"), 80);
  const club = clean(form.get("club"), 80);
  if (!school || !club) return { error: "Enter your school and organization so the messages feel real." };

  const focusRaw = String(form.get("focus") ?? "mixed");
  const focus = (focusRaw in SCAM_TYPES ? focusRaw : "mixed") as SessionOptions["focus"];
  const channelRaw = String(form.get("channel") ?? "mixed");
  const channel = (["email", "text"].includes(channelRaw) ? channelRaw : "mixed") as SessionOptions["channel"];
  const level = form.get("level") === "advanced" ? "advanced" : "standard";

  if ((await messagesLeft(user)) <= 0) {
    return { error: "You've used today's training messages. Come back tomorrow, or upgrade for more." };
  }

  const plan = planSession({ focus, channel, level });
  const pool = await db();
  const { rows } = await pool.query<{ id: number }>(
    "INSERT INTO training_sessions (user_id, school, club, plan) VALUES ($1, $2, $3, $4) RETURNING id",
    [user.id, school, club, JSON.stringify(plan)]
  );
  redirect(`/training/${rows[0].id}`);
}
