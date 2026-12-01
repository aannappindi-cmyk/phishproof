import { NextResponse } from "next/server";
import { db, findDatabaseEnvName } from "@/lib/db";
import { stripeConfigured, stripeTestMode } from "@/lib/stripe";

export const dynamic = "force-dynamic";

// Setup check for the site owner. Shows what is configured, never any secret values.
export async function GET() {
  const dbEnv = findDatabaseEnvName();
  let database: string;
  if (!dbEnv) {
    database = "NOT CONNECTED: no DATABASE_URL found. Connect Neon in Vercel (Storage tab), then redeploy.";
  } else {
    try {
      const pool = await db();
      const { rows } = await pool.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM users");
      database = `OK: connected using ${dbEnv}, ${rows[0].n} users in the users table.`;
    } catch (err) {
      database = `ERROR using ${dbEnv}: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
  const ai = process.env.ANTHROPIC_API_KEY
    ? "OK: ANTHROPIC_API_KEY is set."
    : "NOT SET: add ANTHROPIC_API_KEY in Vercel Settings > Environment Variables, then redeploy.";
  const stripe = stripeConfigured()
    ? `OK: STRIPE_SECRET_KEY is set (${stripeTestMode() ? "test mode" : "live mode"}).`
    : "NOT SET: add STRIPE_SECRET_KEY in Vercel Settings > Environment Variables, then redeploy.";
  const webhook = process.env.STRIPE_WEBHOOK_SECRET ? "OK: STRIPE_WEBHOOK_SECRET is set." : "Optional, not set.";
  return NextResponse.json({ database, ai_key: ai, stripe, stripe_webhook: webhook });
}
