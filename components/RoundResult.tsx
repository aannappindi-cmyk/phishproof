import type { Scenario } from "@/lib/ai";
import { flagOrder } from "@/lib/flags";

export type RoundOutcome = {
  scenario: Scenario;
  verdict: "phishing" | "legit";
  marked: string[];
  verdictCorrect: boolean;
  flagsFound: number;
  flagsTotal: number;
  falseMarks: number;
  roundScore: number;
};

function partText(s: Scenario, key: string): { text: string; explanation: string } {
  if (key === "sender") {
    const text = s.sender.name ? `${s.sender.name} <${s.sender.address}>` : s.sender.address;
    return { text, explanation: s.sender.explanation };
  }
  if (key === "subject") return { text: s.subject.text, explanation: s.subject.explanation };
  const b = s.body[Number(key.slice(1))];
  return { text: b.link_url ? `${b.text.trim()} → ${b.link_url}` : b.text.trim(), explanation: b.explanation };
}

export default function RoundResult({ outcome }: { outcome: RoundOutcome }) {
  const s = outcome.scenario;
  const flags = flagOrder(s);
  const marked = new Set(outcome.marked);
  const falseKeys = outcome.marked.filter((k) => !flags.includes(k));

  let headline: string;
  let detail: string;
  if (s.is_phishing && outcome.verdictCorrect) {
    headline = "Correct. This was phishing.";
    detail = `You caught ${outcome.flagsFound} of ${outcome.flagsTotal} red flags.`;
  } else if (s.is_phishing) {
    headline = "This was phishing, and you trusted it.";
    detail = "In a real inbox this is the mistake that costs money or an account. Here's what gave it away.";
  } else if (outcome.verdictCorrect) {
    headline = "Correct. This message was legitimate.";
    detail = "Good call. Knowing when a message is real matters too; constant false alarms make people ignore warnings.";
  } else {
    headline = "This message was actually legitimate.";
    detail = "Reporting it would have been safe, but it wasn't phishing. Here's how you could tell.";
  }

  return (
    <div>
      <div className={`result-banner ${outcome.verdictCorrect ? "good" : "bad"}`}>
        <div>
          <h3>{headline}</h3>
          <p>{detail}</p>
        </div>
        <div className="score">
          {outcome.roundScore}
          <small>points of 100</small>
        </div>
      </div>

      <div className="grid-2-1">
        <div>
          <div className="panel">
            <div className="panel-head">
              <h3>{s.is_phishing ? `Red flags in this message (${flags.length})` : "Why this message is legitimate"}</h3>
            </div>
            <div className="panel-body">
              <p>{s.verdict_explanation}</p>
              {s.is_phishing ? (
                <ul className="flag-list">
                  {flags.map((k, i) => {
                    const p = partText(s, k);
                    const hit = marked.has(k);
                    return (
                      <li key={k}>
                        <span className={`flag-n ${hit ? "" : "miss"}`}>{i + 1}</span>
                        <div>
                          <span className="quote">&ldquo;{p.text}&rdquo;</span>
                          <span className={`status ${hit ? "hit" : "miss"}`}>{hit ? "You caught this" : "Missed"}</span>
                          <p>{p.explanation}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul className="checklist">
                  {s.trust_signals.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
              {falseKeys.length > 0 && (
                <div className="notice" style={{ marginTop: 14 }}>
                  <p>
                    <strong>You also flagged {falseKeys.length} normal {falseKeys.length === 1 ? "part" : "parts"}</strong>{" "}
                    (crossed out in the message). {s.is_phishing ? "Each false flag cost 5 points." : ""} Not everything in a
                    message is suspicious; focus on the sender, links, requests and pressure.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        <div>
          <div className="panel">
            <div className="panel-head">
              <h3>What to do with a message like this</h3>
            </div>
            <div className="panel-body">
              <p>{s.how_to_verify}</p>
              <p className="takeaway">{s.takeaway}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
