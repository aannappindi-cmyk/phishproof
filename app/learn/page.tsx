import Link from "next/link";
import AppShell from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { LESSONS } from "@/lib/lessons";

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const user = await requireUser();
  const pool = await db();
  const { rows } = await pool.query<{ slug: string; best_score: number; total: number }>(
    "SELECT slug, best_score, total FROM lesson_progress WHERE user_id = $1",
    [user.id]
  );
  const progress = new Map(rows.map((r) => [r.slug, r]));
  const done = LESSONS.filter((l) => progress.has(l.slug)).length;

  return (
    <AppShell user={user} active="learn" title="Lessons & quizzes" crumb="Learn">
      <p className="muted" style={{ maxWidth: 720 }}>
        Short readings on the tactics scammers use against students and small teams, each with a 4-question quiz. You&apos;ve
        completed <strong>{done} of {LESSONS.length}</strong>.
      </p>
      <div className="lesson-list">
        {LESSONS.map((l, i) => {
          const p = progress.get(l.slug);
          return (
            <Link key={l.slug} href={`/learn/${l.slug}`} className="lesson-card">
              <span className="small mono" style={{ color: "var(--gold)" }}>Lesson {i + 1}</span>
              <h3>{l.title}</h3>
              <p>{l.summary}</p>
              <div className="meta">
                <span>{l.minutes} min read · 4 questions</span>
                {p ? (
                  <span className={`badge ${p.best_score === p.total ? "ok" : "warn"}`}>Best {p.best_score}/{p.total}</span>
                ) : (
                  <span className="badge">Not started</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}
