"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="section alt" style={{ minHeight: "100vh" }}>
      <div className="container" style={{ maxWidth: 560 }}>
        <div className="panel">
          <div className="panel-body" style={{ padding: 32 }}>
            <h1>Something went wrong</h1>
            <p className="muted">PhishProof hit a problem loading this page. Please try again in a moment.</p>
            <div className="btn-row">
              <button className="btn" onClick={() => reset()}>Try again</button>
              <Link href="/" className="btn secondary">Go home</Link>
            </div>
            <p className="small muted" style={{ marginTop: 18 }}>
              Site owner? Open <a href="/api/health">/api/health</a> to check the setup.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
