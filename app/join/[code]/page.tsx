import Link from "next/link";
import { redirect } from "next/navigation";
import Nav, { Footer } from "@/components/Nav";
import { getCurrentUser } from "@/lib/auth";
import { findOrgByCode, joinOrg } from "@/lib/org";

export const dynamic = "force-dynamic";

async function accept(form: FormData) {
  "use server";
  const user = await getCurrentUser();
  const code = String(form.get("code") ?? "");
  if (!user) redirect(`/login?invite=${encodeURIComponent(code)}`);
  const org = await findOrgByCode(code);
  const error = org ? await joinOrg(user.id, org) : "That invite link is no longer valid.";
  redirect(error ? `/account?notice=${encodeURIComponent(error)}` : "/dashboard");
}

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const org = await findOrgByCode(decodeURIComponent(code));
  const user = await getCurrentUser();

  return (
    <>
      <Nav />
      <main className="section alt" style={{ minHeight: "60vh" }}>
        <div className="container" style={{ maxWidth: 560 }}>
          <div className="panel">
            <div className="panel-body" style={{ padding: 32 }}>
              {!org ? (
                <>
                  <h1>Invite not found</h1>
                  <p className="muted">This invite link has expired or been replaced. Ask your organizer for a new one.</p>
                  <Link href="/" className="btn secondary">Go to PhishProof</Link>
                </>
              ) : (
                <>
                  <div className="eyebrow">Invitation</div>
                  <h1>Join {org.name}</h1>
                  <p className="muted">
                    {org.school ? `${org.school}. ` : ""}Your organizers use PhishProof for phishing awareness training. When you
                    join, they&apos;ll be able to see your training scores and lesson progress.
                  </p>
                  {user ? (
                    user.org_id === org.id ? (
                      <Link href="/dashboard" className="btn">You&apos;re already a member. Go to dashboard</Link>
                    ) : (
                      <form action={accept}>
                        <input type="hidden" name="code" value={org.invite_code} />
                        <p className="small">Signed in as {user.email}.</p>
                        <button className="btn lg">Join {org.name}</button>
                      </form>
                    )
                  ) : (
                    <div className="btn-row">
                      <Link href={`/signup?invite=${org.invite_code}`} className="btn lg">Create an account and join</Link>
                      <Link href={`/login?invite=${org.invite_code}`} className="btn secondary lg">I have an account</Link>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
