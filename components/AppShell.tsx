import Link from "next/link";
import Brand from "./Brand";
import { logout } from "@/app/actions";
import { effectivePlan, isOrganizer, type User } from "@/lib/auth";

type Key = "dashboard" | "training" | "learn" | "check" | "team" | "account";

const ICONS: Record<Key, string> = {
  dashboard: "M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z",
  training: "M3 5h18v14H3zM3 6l9 7 9-7",
  learn: "M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h6z",
  check: "M12 2 4 5.5v6.2c0 5 3.4 9 8 10.3 4.6-1.3 8-5.3 8-10.3V5.5zM8.5 12l2.5 2.5 4.5-5",
  team: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a5.5 5.5 0 0 0-4-5.3",
  account: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0",
};

function Icon({ k }: { k: Key }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[k]} />
    </svg>
  );
}

function links(user: User): { key: Key; href: string; label: string }[] {
  return [
    { key: "dashboard", href: "/dashboard", label: "Dashboard" },
    { key: "training", href: "/training", label: "Inbox training" },
    { key: "learn", href: "/learn", label: "Lessons & quizzes" },
    { key: "check", href: "/check", label: "Message checker" },
    ...(isOrganizer(user) ? [{ key: "team" as Key, href: "/team", label: "Team" }] : []),
    { key: "account", href: "/account", label: "Account" },
  ];
}

export default function AppShell({
  user,
  active,
  title,
  crumb,
  actions,
  children,
}: {
  user: User;
  active: Key;
  title: string;
  crumb?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const items = links(user);
  const plan = effectivePlan(user) === "pro" ? (user.org_plan === "pro" ? "Club Pro" : "Pro") : "Free plan";
  return (
    <div className="app">
      <aside className="sidebar">
        <Brand href="/dashboard" light />
        <nav className="side-nav" aria-label="App">
          {items.map((l) => (
            <Link key={l.key} href={l.href} className={`side-link ${active === l.key ? "active" : ""}`}>
              <Icon k={l.key} /> {l.label}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who">{user.name}</div>
          <div className="who-sub">{user.org_name ? `${user.org_name} · ${plan}` : plan}</div>
          <form action={logout}>
            <button type="submit">Log out</button>
          </form>
        </div>
      </aside>
      <div className="app-main">
        <div className="mobile-bar">
          <div className="row">
            <Brand href="/dashboard" light />
            <form action={logout}>
              <button type="submit">Log out</button>
            </form>
          </div>
          <nav className="mobile-tabs" aria-label="App">
            {items.map((l) => (
              <Link key={l.key} href={l.href} className={`side-link ${active === l.key ? "active" : ""}`}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="app-top">
          <div className="inner">
            <div>
              {crumb && <div className="crumb">{crumb}</div>}
              <h1>{title}</h1>
            </div>
            {actions && <div className="btn-row">{actions}</div>}
          </div>
        </div>
        <main className="app-body">{children}</main>
      </div>
    </div>
  );
}
