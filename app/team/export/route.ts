import { getCurrentUser, isOrganizer } from "@/lib/auth";
import { teamMembers } from "@/lib/team";

export const dynamic = "force-dynamic";

function cell(v: unknown): string {
  const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
  // Quote everything, and defuse spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isOrganizer(user)) return new Response("Not allowed", { status: 403 });
  if (user.org_plan !== "pro") return new Response("CSV reports are part of Club Pro.", { status: 402 });
  const members = await teamMembers(user.org_id!);
  const header = ["Name", "Email", "Role", "Sessions completed", "Average score", "Phishing seen", "Phishing reported", "Lessons completed", "Last active"];
  const lines = [header.map(cell).join(",")].concat(
    members.map((m) =>
      [m.name, m.email, m.org_role, m.sessions, m.avg_score, m.phish, m.phish_caught, m.lessons, m.last_active].map(cell).join(",")
    )
  );
  const name = (user.org_name ?? "team").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="phishproof-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
