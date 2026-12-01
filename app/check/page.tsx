import AppShell from "@/components/AppShell";
import Checker from "@/components/Checker";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checksLeft } from "@/lib/rounds";

export const dynamic = "force-dynamic";

const LABEL: Record<string, [string, string]> = {
  phishing: ["Likely phishing", "bad"],
  suspicious: ["Suspicious", "warn"],
  likely_safe: ["Likely legitimate", "ok"],
  unclear: ["Couldn't tell", ""],
};

export default async function CheckPage() {
  const user = await requireUser();
  const pool = await db();
  const { rows } = await pool.query<{ id: number; verdict: string; risk_score: number; headline: string; source: string; created_at: Date }>(
    "SELECT id, verdict, risk_score, headline, source, created_at FROM email_checks WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10",
    [user.id]
  );
  return (
    <AppShell user={user} active="check" title="Message checker" crumb="Got something suspicious?">
      <p className="muted" style={{ maxWidth: 760 }}>
        Paste an email or text you received, or upload a screenshot, and PhishProof will tell you whether it looks like
        phishing, point out the exact warning signs, and tell you what to do next.
      </p>
      <Checker remaining={await checksLeft(user)} />
      {rows.length > 0 && (
        <div className="panel">
          <div className="panel-head"><h2>Recent checks</h2></div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Verdict</th><th>Summary</th><th>Input</th><th className="num">Risk</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td>
                    <td><span className={`badge ${LABEL[r.verdict]?.[1] ?? ""}`}>{LABEL[r.verdict]?.[0] ?? r.verdict}</span></td>
                    <td>{r.headline}</td>
                    <td className="muted">{r.source === "image" ? "Screenshot" : r.source === "file" ? "File" : "Pasted text"}</td>
                    <td className="num">{r.risk_score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
