"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { PublicScenario } from "@/lib/ai";
import MessageView from "./MessageView";
import RoundResult, { type RoundOutcome } from "./RoundResult";
import Tour from "./Tour";
import { completeTour } from "@/app/actions";

type Props = {
  sessionId: number;
  total: number;
  channels: ("email" | "text")[];
  initialMessages: Record<number, PublicScenario>;
  initialOutcomes: Record<number, RoundOutcome>;
  recipient: string;
  school: string;
  showTour: boolean;
};

const WAIT_LINES = [
  "Writing a realistic message for your organization…",
  "Choosing a sender and a believable story…",
  "Placing it in your inbox…",
];

export default function TrainingPlayer(props: Props) {
  const router = useRouter();
  const firstOpen = [...Array(props.total).keys()].find((i) => !props.initialOutcomes[i]) ?? props.total - 1;
  const [idx, setIdx] = useState(firstOpen);
  const [messages, setMessages] = useState(props.initialMessages);
  const [outcomes, setOutcomes] = useState(props.initialOutcomes);
  const [marked, setMarked] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [limitHit, setLimitHit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [waitLine, setWaitLine] = useState(0);
  const [tourOpen, setTourOpen] = useState(props.showTour);
  const inflight = useRef(new Set<number>());

  const fetchRound = useCallback(
    async (i: number, quiet: boolean) => {
      if (i >= props.total || inflight.current.has(i)) return;
      inflight.current.add(i);
      try {
        const res = await fetch("/api/training/round", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: props.sessionId, index: i }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (!quiet) {
            setError(data.error ?? "Something went wrong.");
            setLimitHit(Boolean(data.limit));
          }
          return;
        }
        setMessages((m) => ({ ...m, [i]: data.message }));
      } catch {
        if (!quiet) setError("Network problem. Check your connection and try again.");
      } finally {
        inflight.current.delete(i);
      }
    },
    [props.sessionId, props.total]
  );

  // Load the current message, then quietly prepare the next one so there's no wait.
  useEffect(() => {
    if (!messages[idx]) fetchRound(idx, false);
    else if (!messages[idx + 1] && idx + 1 < props.total) fetchRound(idx + 1, true);
  }, [idx, messages, fetchRound, props.total]);

  const loading = !messages[idx] && !error;
  useEffect(() => {
    if (!loading) return;
    setWaitLine(0);
    const t = setInterval(() => setWaitLine((n) => Math.min(n + 1, WAIT_LINES.length - 1)), 4000);
    return () => clearInterval(t);
  }, [loading, idx]);

  function toggle(key: string) {
    setMarked((m) => (m.includes(key) ? m.filter((k) => k !== key) : [...m, key]));
  }

  async function answer(verdict: "phishing" | "legit") {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/training/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: props.sessionId, index: idx, verdict, marked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setOutcomes((o) => ({ ...o, [idx]: data.result }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  function next() {
    setMarked([]);
    setError("");
    if (idx + 1 >= props.total) {
      router.refresh();
      return;
    }
    setIdx(idx + 1);
    window.scrollTo({ top: 0 });
  }

  function closeTour() {
    setTourOpen(false);
    if (props.showTour) completeTour();
  }

  const outcome = outcomes[idx];
  const message = messages[idx];
  const kind = props.channels[idx] === "text" ? "text message" : "email";

  return (
    <div>
      {tourOpen && <Tour onClose={closeTour} />}

      <div className="round-steps" aria-hidden="true">
        {[...Array(props.total).keys()].map((i) => (
          <span key={i} className={outcomes[i] ? "done" : i === idx ? "cur" : ""} />
        ))}
      </div>
      <div className="round-meta">
        <span>
          <strong>Message {idx + 1} of {props.total}</strong> · <span className="muted">{kind}</span>
        </span>
        <button type="button" className="linkbtn small" onClick={() => setTourOpen(true)}>
          How this works
        </button>
      </div>

      {error && (
        <div className="notice err">
          <p>{error}</p>
          {limitHit ? (
            <p style={{ marginTop: 8 }}>
              <Link href="/upgrade?plan=pro">Upgrade to Pro</Link> · <Link href="/dashboard">Back to dashboard</Link>
            </p>
          ) : (
            !message && (
              <button type="button" className="btn sm secondary" style={{ marginTop: 10 }} onClick={() => { setError(""); fetchRound(idx, false); }}>
                Try again
              </button>
            )
          )}
        </div>
      )}

      {loading && (
        <div className="loading-box" role="status">
          <div className="spinner" />
          {WAIT_LINES[waitLine]}
          <div className="small" style={{ marginTop: 6 }}>This takes about 10–20 seconds. The next message loads in the background while you work.</div>
        </div>
      )}

      {message && !outcome && (
        <>
          <p className="muted small" style={{ marginBottom: 12 }}>
            Read it the way you would in your own inbox. Click anything that looks suspicious to flag it (click again to unflag).
            Hover over or tap links to see where they really go.
          </p>
          <MessageView message={message} marked={marked} onToggle={toggle} recipient={props.recipient} school={props.school} />
          <div className="decision">
            <p>
              <strong>Your call:</strong>{" "}
              <span className="muted">
                {marked.length ? `${marked.length} part${marked.length === 1 ? "" : "s"} flagged.` : "Nothing flagged yet."} Is this message
                phishing or legitimate?
              </span>
            </p>
            <div className="btn-row">
              <button type="button" className="btn secondary" disabled={submitting} onClick={() => answer("legit")}>
                It&apos;s legitimate
              </button>
              <button type="button" className="btn report" disabled={submitting} onClick={() => answer("phishing")}>
                Report as phishing
              </button>
            </div>
          </div>
        </>
      )}

      {message && outcome && (
        <>
          <RoundResult outcome={outcome} />
          <h3 style={{ margin: "8px 0 10px" }}>The message, annotated</h3>
          <MessageView
            message={message}
            review={{ scenario: outcome.scenario, marked: outcome.marked }}
            recipient={props.recipient}
            school={props.school}
          />
          <div className="legend">
            <span><i style={{ background: "#fcecea", border: "1px solid #e59a92" }} />Red flag you caught</span>
            <span><i style={{ background: "#fff4e0", border: "1px dashed #c07c00" }} />Red flag you missed</span>
            <span><i style={{ background: "#eef1f4" }} />Flagged, but normal</span>
          </div>
          <div className="decision">
            <p className="muted">
              {idx + 1 < props.total ? `${props.total - idx - 1} message${props.total - idx - 1 === 1 ? "" : "s"} left in this session.` : "That was the last message."}
            </p>
            <button type="button" className="btn" onClick={next}>
              {idx + 1 < props.total ? "Next message" : "See session results"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
