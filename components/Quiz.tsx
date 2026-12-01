"use client";

import { useState } from "react";
import Link from "next/link";
import { submitQuiz } from "@/app/learn/actions";
import type { Lesson } from "@/lib/lessons";

export default function Quiz({ lesson, nextSlug, nextTitle }: { lesson: Lesson; nextSlug?: string; nextTitle?: string }) {
  const [answers, setAnswers] = useState<(number | null)[]>(lesson.quiz.map(() => null));
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const complete = answers.every((a) => a !== null);

  async function submit() {
    setSaving(true);
    setError("");
    try {
      setResult(await submitQuiz(lesson.slug, answers as number[]));
    } catch {
      setError("Couldn't save your quiz. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function retry() {
    setAnswers(lesson.quiz.map(() => null));
    setResult(null);
  }

  return (
    <div className="quiz">
      {lesson.quiz.map((q, qi) => (
        <fieldset key={qi} className="quiz-q" style={{ margin: "0 0 14px" }}>
          <div className="qn">Question {qi + 1} of {lesson.quiz.length}</div>
          <h3>{q.q}</h3>
          {q.options.map((opt, oi) => {
            const chosen = answers[qi] === oi;
            const cls = result ? (oi === q.answer ? "right" : chosen ? "wrong" : "") : "";
            return (
              <label key={oi} className={`opt ${cls}`}>
                <input
                  type="radio"
                  name={`q${qi}`}
                  checked={chosen}
                  disabled={Boolean(result)}
                  onChange={() => setAnswers(answers.map((a, i) => (i === qi ? oi : a)))}
                />
                <span>{opt}</span>
              </label>
            );
          })}
          {result && <p className="why"><strong>{answers[qi] === q.answer ? "Correct." : "Not quite."}</strong> {q.why}</p>}
        </fieldset>
      ))}
      {error && <div className="notice err"><p>{error}</p></div>}
      {result ? (
        <div className={`result-banner ${result.score === result.total ? "good" : result.score >= result.total / 2 ? "good" : "bad"}`}>
          <div>
            <h3>You scored {result.score} of {result.total}</h3>
            <p>{result.score === result.total ? "Perfect. This lesson is marked complete." : "Review the explanations above, then try again if you like. Your best score is saved."}</p>
            <div className="btn-row" style={{ marginTop: 12 }}>
              <button type="button" className="btn secondary sm" onClick={retry}>Retake quiz</button>
              {nextSlug && <Link className="btn sm" href={`/learn/${nextSlug}`}>Next lesson: {nextTitle}</Link>}
              <Link className="btn sm secondary" href="/training">Practice in the inbox</Link>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" className="btn lg" disabled={!complete || saving} onClick={submit}>
          {saving ? "Checking…" : complete ? "Check my answers" : "Answer every question to finish"}
        </button>
      )}
    </div>
  );
}
