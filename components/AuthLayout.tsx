import Brand from "./Brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Brand light />
        <div>
          <h2>Phishing awareness training that feels like your real inbox.</h2>
          <ul>
            <li>Realistic emails and texts written for your school and organization</li>
            <li>A checker for messages you&apos;re unsure about</li>
            <li>Progress reporting for club officers and team leads</li>
          </ul>
        </div>
        <div className="small">Created by Akshat Annappindi</div>
      </aside>
      <main className="auth-main">{children}</main>
    </div>
  );
}
