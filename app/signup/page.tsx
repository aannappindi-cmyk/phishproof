import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { findOrgByCode } from "@/lib/org";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  if (await getCurrentUser()) redirect(invite ? `/join/${encodeURIComponent(invite)}` : "/dashboard");
  const org = invite ? await findOrgByCode(invite) : null;
  return (
    <AuthLayout>
      <AuthForm mode="signup" invite={org?.invite_code} orgName={org?.name} />
    </AuthLayout>
  );
}
