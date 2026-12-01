"use server";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLesson } from "@/lib/lessons";

/** Grades a quiz on the server and keeps the person's best score. */
export async function submitQuiz(slug: string, answers: number[]): Promise<{ score: number; total: number }> {
  const user = await requireUser();
  const lesson = getLesson(slug);
  if (!lesson) throw new Error("Unknown lesson");
  const score = lesson.quiz.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  const total = lesson.quiz.length;
  const pool = await db();
  await pool.query(
    `INSERT INTO lesson_progress (user_id, slug, best_score, total) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, slug) DO UPDATE
       SET best_score = GREATEST(lesson_progress.best_score, EXCLUDED.best_score),
           attempts = lesson_progress.attempts + 1, completed_at = NOW()`,
    [user.id, slug, score, total]
  );
  return { score, total };
}
