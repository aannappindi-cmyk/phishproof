import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { findOrgByCode } from "@/lib/org";
import { safeNext } from "@/lib/next";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ invite?: string; next?: string }> }) {
  const { invite, next: rawNext } = await searchParams;
  const next = safeNext(rawNext) ?? undefined;
  if (await getCurrentUser()) redirect(invite ? `/join/${encodeURIComponent(invite)}` : next ?? "/dashboard");
  const org = invite ? await findOrgByCode(invite) : null;
  const intro = next?.startsWith("/upgrade") ? "Create your account, then you'll go straight to checkout." : undefined;
  return (
    <AuthLayout>
      <AuthForm mode="signup" invite={org?.invite_code} orgName={org?.name} next={next} intro={intro} />
    </AuthLayout>
  );
}
