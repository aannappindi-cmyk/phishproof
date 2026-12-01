import Link from "next/link";
import Brand from "./Brand";
import { getCurrentUser } from "@/lib/auth";

// Header and footer for the public pages.
export default async function Nav() {
  const user = await getCurrentUser().catch(() => null);
  return (
    <>
      <div className="utility">
        <div className="container">
          <span>Phishing awareness training for student organizations and small teams</span>
          <span className="hide-sm">
            {user ? <Link href="/dashboard">Signed in as {user.name}</Link> : <Link href="/login">Member log in</Link>}
          </span>
        </div>
      </div>
      <header className="site-header">
        <div className="container">
          <Brand />
          <nav className="site-nav" aria-label="Main">
            <Link href="/#training" className="navlink">Training</Link>
            <Link href="/#checker" className="navlink">Message checker</Link>
            <Link href="/#organizations" className="navlink">For organizations</Link>
            <Link href="/#pricing" className="navlink">Pricing</Link>
            <div className="btn-row">
              {user ? (
                <Link href="/dashboard" className="btn">Go to dashboard</Link>
              ) : (
                <>
                  <Link href="/login" className="btn secondary">Log in</Link>
                  <Link href="/signup" className="btn">Get started</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Brand light />
            <p style={{ maxWidth: 380 }}>
              Security awareness training built for the way students and small teams actually get targeted: dues
              requests, internship offers, refund notices and messages from people they trust.
            </p>
          </div>
          <div>
            <h4>Product</h4>
            <Link href="/#training">Inbox training</Link>
            <Link href="/#checker">Message checker</Link>
            <Link href="/#organizations">Organizer reporting</Link>
            <Link href="/#pricing">Pricing</Link>
          </div>
          <div>
            <h4>Account</h4>
            <Link href="/login">Log in</Link>
            <Link href="/signup">Create an account</Link>
            <Link href="/#faq">Questions</Link>
          </div>
        </div>
        <div className="footer-base">
          <span className="author">Created by Akshat Annappindi</span>
          <span>© 2026 PhishProof. Simulated messages are fictional and used for training only.</span>
        </div>
      </div>
    </footer>
  );
}
