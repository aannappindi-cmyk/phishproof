"use client";

import { useRef, useState } from "react";
import type { CheckResult } from "@/lib/ai";

const VERDICT_LABEL: Record<CheckResult["verdict"], string> = {
  phishing: "Likely phishing",
  suspicious: "Suspicious",
  likely_safe: "Likely legitimate",
  unclear: "Couldn't tell",
};
const VERDICT_BADGE: Record<CheckResult["verdict"], string> = {
  phishing: "bad",
  suspicious: "warn",
  likely_safe: "ok",
  unclear: "",
};

/** Shrinks a screenshot to a JPEG no wider or taller than 1600px. */
async function shrinkImage(file: File): Promise<{ data: string; mediaType: "image/jpeg"; preview: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("That image couldn't be opened."));
      el.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const preview = canvas.toDataURL("image/jpeg", 0.85);
    return { data: preview.split(",")[1], mediaType: "image/jpeg", preview };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Checker({ remaining }: { remaining: number }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ data: string; mediaType: "image/jpeg"; preview: string; name: string } | null>(null);
  const [source, setSource] = useState<"text" | "file">("text");
  const [over, setOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [left, setLeft] = useState(remaining);
  const fileRef = useRef<HTMLInputElement>(null);

  async function takeFile(file: File) {
    setError("");
    if (file.type.startsWith("image/")) {
      try {
        setImage({ ...(await shrinkImage(file)), name: file.name || "Pasted screenshot" });
      } catch (err) {
        setError(err instanceof Error ? err.message : "That image couldn't be opened.");
      }
    } else if (/\.(eml|txt|msg|html?)$/i.test(file.name) || file.type.startsWith("text/") || file.type === "message/rfc822") {
      if (file.size > 2_000_000) return setError("That file is too large. Paste the message text instead.");
      setText((await file.text()).slice(0, 30000));
      setSource("file");
    } else {
      setError("Use a screenshot (PNG, JPG) or an email file (.eml or .txt).");
    }
  }

  async function check() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, source, image: image ? { data: image.data, mediaType: image.mediaType } : undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResult(data.result);
      setLeft((n) => Math.max(0, n - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setText("");
    setImage(null);
    setResult(null);
    setSource("text");
  }

  return (
    <div className="grid-2">
      <div className="panel">
        <div className="panel-head">
          <h2>Message to check</h2>
          <span className="small muted">{left} checks left today</span>
        </div>
        <div className="panel-body">
          <div className="field">
            <label htmlFor="msg">Paste the email or text</label>
            <textarea
              id="msg"
              value={text}
              onChange={(e) => { setText(e.target.value); setSource("text"); }}
              onPaste={(e) => {
                const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/"));
                if (f) { e.preventDefault(); takeFile(f); }
              }}
              placeholder={"Include the sender's address and any links if you can.\n\nFrom: Financial Aid <aid@stateu-refunds.com>\nSubject: Refund available\n..."}
            />
            <div className="help">Tip: in most mail apps, &ldquo;Show original&rdquo; or &ldquo;View source&rdquo; gives the full headers, which makes the check more accurate.</div>
          </div>
          <div
            className={`dropzone ${over ? "over" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) takeFile(f); }}
          >
            Or add a <strong>screenshot</strong> or <strong>.eml file</strong>: drop it here, paste it into the box above, or{" "}
            <button type="button" className="linkbtn" onClick={() => fileRef.current?.click()}>choose a file</button>.
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.eml,.txt,message/rfc822"
              hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ""; }}
            />
            {image && (
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.preview} alt="Screenshot to check" className="preview-img" />
                <button type="button" className="linkbtn small" onClick={() => setImage(null)}>Remove screenshot</button>
              </div>
            )}
          </div>
          {error && <div className="notice err" style={{ marginTop: 16 }}><p>{error}</p></div>}
          <div className="btn-row" style={{ marginTop: 18 }}>
            <button type="button" className="btn lg" disabled={loading || (!text.trim() && !image) || left <= 0} onClick={check}>
              {loading ? "Analyzing…" : "Check this message"}
            </button>
            {(text || image || result) && <button type="button" className="btn secondary lg" onClick={reset}>Clear</button>}
          </div>
          <p className="small muted" style={{ marginTop: 14, marginBottom: 0 }}>
            We don&apos;t store the message you check, only the verdict, so it shows in your history. Remove anything you
            don&apos;t want to share, like account numbers.
          </p>
        </div>
      </div>

      <div>
        {loading && (
          <div className="loading-box" role="status">
            <div className="spinner" />
            Reading the sender, links and wording…
          </div>
        )}
        {!loading && !result && (
          <div className="panel">
            <div className="panel-head"><h3>What you&apos;ll get</h3></div>
            <div className="panel-body">
              <ul className="checklist">
                <li>A verdict and a 0–100 risk score</li>
                <li>Each warning sign, quoted from the message, with why it matters</li>
                <li>Signs that point to it being genuine, when there are some</li>
                <li>Exactly what to do next, including what to do if you already clicked</li>
              </ul>
              <p className="small muted">The checker is a second opinion, not a guarantee. When in doubt, contact the sender through a channel you already trust.</p>
            </div>
          </div>
        )}
        {result && (
          <div>
            <div className={`verdict ${result.verdict}`}>
              <div>
                <span className={`badge ${VERDICT_BADGE[result.verdict]}`}>{VERDICT_LABEL[result.verdict]}</span>
                <h2>{result.headline}</h2>
                <p style={{ margin: 0 }}>{result.summary}</p>
              </div>
              <div className="risk">
                <div className="n">{result.risk_score}</div>
                <div className="l">Risk score</div>
              </div>
            </div>
            {result.indicators.length > 0 && (
              <div className="panel">
                <div className="panel-head"><h3>Warning signs ({result.indicators.length})</h3></div>
                <div className="panel-body">
                  {result.indicators.map((ind, i) => (
                    <div className="ind" key={i}>
                      <span className={`badge ${ind.severity === "high" ? "bad" : ind.severity === "medium" ? "warn" : ""}`}>{ind.severity} risk</span>
                      <q>{ind.evidence}</q>
                      <p>{ind.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {result.safe_signals.length > 0 && (
              <div className="panel">
                <div className="panel-head"><h3>Signs it may be genuine</h3></div>
                <div className="panel-body">
                  <ul className="checklist">{result.safe_signals.map((s) => <li key={s}>{s}</li>)}</ul>
                </div>
              </div>
            )}
            <div className="panel">
              <div className="panel-head"><h3>What to do next</h3></div>
              <div className="panel-body">
                <ol className="next">{result.next_steps.map((s) => <li key={s}>{s}</li>)}</ol>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
