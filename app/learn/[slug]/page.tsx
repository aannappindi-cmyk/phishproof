import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import Quiz from "@/components/Quiz";
import { requireUser } from "@/lib/auth";
import { LESSONS, getLesson } from "@/lib/lessons";

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const lesson = getLesson(slug);
  if (!lesson) notFound();
  const i = LESSONS.indexOf(lesson);
  const next = LESSONS[i + 1];

  return (
    <AppShell
      user={user}
      active="learn"
      title={lesson.title}
      crumb={<><Link href="/learn">Lessons & quizzes</Link> / Lesson {i + 1} · {lesson.minutes} min</>}
    >
      <article className="article">
        <p className="intro">{lesson.summary}</p>
        {lesson.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
            {s.bullets && <ul>{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
          </section>
        ))}
        {lesson.example && (
          <div className="example-box">
            <div className="cap">{lesson.example.caption}</div>
            <pre>{lesson.example.lines.join("\n")}</pre>
          </div>
        )}
      </article>
      <h2 style={{ margin: "32px 0 6px" }}>Check your understanding</h2>
      <p className="muted">Four questions. Your best score is saved to your dashboard.</p>
      <Quiz lesson={lesson} nextSlug={next?.slug} nextTitle={next?.title} />
    </AppShell>
  );
}
