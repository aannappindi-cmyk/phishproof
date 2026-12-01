import Link from "next/link";

export default function NotFound() {
  return (
    <main className="section alt" style={{ minHeight: "100vh" }}>
      <div className="container" style={{ maxWidth: 560 }}>
        <div className="panel">
          <div className="panel-body" style={{ padding: 32 }}>
            <h1>Page not found</h1>
            <p className="muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
            <Link href="/" className="btn secondary">Go home</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
