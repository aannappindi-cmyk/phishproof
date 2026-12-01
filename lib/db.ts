import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

// Neon (added through Vercel) provides DATABASE_URL automatically. If a custom
// prefix was chosen during setup (e.g. STORAGE_DATABASE_URL), find that too.
export function findDatabaseEnvName(): string | undefined {
  const preferred = ["DATABASE_URL", "POSTGRES_URL"];
  for (const name of preferred) if (process.env[name]) return name;
  return Object.keys(process.env)
    .sort()
    .find((k) => /_(DATABASE_URL|POSTGRES_URL)$/.test(k) && process.env[k]);
}
const dbEnvName = findDatabaseEnvName();
const connectionString = dbEnvName ? process.env[dbEnvName] : undefined;

const globalForDb = globalThis as unknown as { pool?: Pool; schemaReady?: Promise<void> };

function getPool(): Pool {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add a Neon database to the Vercel project.");
  }
  if (!globalForDb.pool) {
    globalForDb.pool = new Pool({ connectionString, max: 5 });
  }
  return globalForDb.pool;
}

export const DEMO_EMAIL = "demo@demo.com";
const DEMO_PASSWORD = "password123!";

export function newInviteCode(): string {
  // Readable code, no look-alike characters (0/O, 1/I).
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  let code = "";
  for (let i = 0; i < 8; i++) code += alphabet[bytes[i] % alphabet.length];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

// Creates or upgrades the tables and makes sure the demo account exists.
// Runs once per server instance, so no manual database setup is needed.
async function setupSchema(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'free',
      email_verified BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS organizations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      school TEXT NOT NULL DEFAULT '',
      invite_code TEXT NOT NULL UNIQUE,
      plan TEXT NOT NULL DEFAULT 'free',
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS org_id INTEGER REFERENCES organizations(id) ON DELETE SET NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS org_role TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS tour_done BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS seeded BOOLEAN NOT NULL DEFAULT FALSE;

    CREATE TABLE IF NOT EXISTS org_invites (
      id SERIAL PRIMARY KEY,
      org_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      accepted_at TIMESTAMPTZ,
      UNIQUE (org_id, email)
    );

    CREATE TABLE IF NOT EXISTS training_sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      school TEXT NOT NULL,
      club TEXT NOT NULL,
      plan JSONB NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      score INTEGER,
      verdicts_correct INTEGER NOT NULL DEFAULT 0,
      flags_found INTEGER NOT NULL DEFAULT 0,
      flags_total INTEGER NOT NULL DEFAULT 0,
      false_marks INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS training_sessions_user ON training_sessions (user_id, created_at);

    CREATE TABLE IF NOT EXISTS scenarios (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      school TEXT NOT NULL,
      club TEXT NOT NULL,
      scam_type TEXT NOT NULL,
      channel TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      content JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS scenarios_user_created ON scenarios (user_id, created_at);
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS session_id INTEGER REFERENCES training_sessions(id) ON DELETE CASCADE;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS round_index INTEGER;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS is_phishing BOOLEAN;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS verdict TEXT;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS marked JSONB;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS verdict_correct BOOLEAN;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS flags_found INTEGER;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS flags_total INTEGER;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS false_marks INTEGER;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS round_score INTEGER;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS answered_at TIMESTAMPTZ;
    ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS seeded BOOLEAN NOT NULL DEFAULT FALSE;
    CREATE UNIQUE INDEX IF NOT EXISTS scenarios_session_round ON scenarios (session_id, round_index);

    CREATE TABLE IF NOT EXISTS lesson_progress (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      best_score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 1,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, slug)
    );

    CREATE TABLE IF NOT EXISTS email_checks (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      verdict TEXT NOT NULL,
      risk_score INTEGER NOT NULL,
      source TEXT NOT NULL,
      headline TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS email_checks_user ON email_checks (user_id, created_at);
  `);

  await seedDemo(pool);
}

// Demo account: organizer of a Club Pro organization with a few members and
// some finished training, so the team view has something real to show.
async function seedDemo(pool: Pool): Promise<void> {
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const { rows } = await pool.query<{ id: number; org_id: number | null }>(
    `INSERT INTO users (email, name, password_hash, plan, email_verified, tour_done)
     VALUES ($1, 'Demo User', $2, 'pro', TRUE, FALSE)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, plan = 'pro', email_verified = TRUE
     RETURNING id, org_id`,
    [DEMO_EMAIL, demoHash]
  );
  const demo = rows[0];
  if (demo.org_id) return;

  const { rows: orgRows } = await pool.query<{ id: number }>(
    `INSERT INTO organizations (name, school, invite_code, plan, created_by)
     VALUES ('Demo Student Association', 'Demo State University', $1, 'pro', $2) RETURNING id`,
    [newInviteCode(), demo.id]
  );
  const orgId = orgRows[0].id;
  await pool.query("UPDATE users SET org_id = $1, org_role = 'organizer' WHERE id = $2", [orgId, demo.id]);

  // Seeded members can't log in: their password hash is random.
  const members = [
    { name: "Maya Robinson", email: "maya.robinson@example.edu", scores: [62, 74, 88] },
    { name: "Jordan Lee", email: "jordan.lee@example.edu", scores: [45, 58] },
    { name: "Priya Shah", email: "priya.shah@example.edu", scores: [81, 92, 95, 90] },
    { name: "Ethan Brooks", email: "ethan.brooks@example.edu", scores: [] },
    { name: "Demo User", email: DEMO_EMAIL, scores: [70, 84] },
  ];
  const types = ["account_security", "officer_impersonation", "payment_app", "job_offer", "package_delivery"];
  for (const [mi, m] of members.entries()) {
    let userId = demo.id;
    if (m.email !== DEMO_EMAIL) {
      const hash = await bcrypt.hash(randomBytes(24).toString("hex"), 4);
      const { rows: u } = await pool.query<{ id: number }>(
        `INSERT INTO users (email, name, password_hash, org_id, org_role, seeded, tour_done)
         VALUES ($1, $2, $3, $4, 'member', TRUE, TRUE)
         ON CONFLICT (email) DO UPDATE SET org_id = EXCLUDED.org_id RETURNING id`,
        [m.email, m.name, hash, orgId]
      );
      userId = u[0].id;
    }
    for (const [si, score] of m.scores.entries()) {
      const daysAgo = (m.scores.length - si) * 4 + mi;
      const { rows: s } = await pool.query<{ id: number }>(
        `INSERT INTO training_sessions
           (user_id, school, club, plan, status, score, verdicts_correct, flags_found, flags_total, false_marks, created_at, completed_at)
         VALUES ($1, 'Demo State University', 'Demo Student Association', '[]', 'completed', $2, $3, $4, $5, $6,
                 NOW() - ($7 || ' days')::interval, NOW() - ($7 || ' days')::interval)
         RETURNING id`,
        [userId, score, Math.round((score / 100) * 5), Math.round((score / 100) * 11), 11, score > 80 ? 0 : 2, String(daysAgo)]
      );
      for (let r = 0; r < 5; r++) {
        const correct = (r * 37 + score) % 100 < score;
        await pool.query(
          `INSERT INTO scenarios
             (user_id, school, club, scam_type, channel, difficulty, content, session_id, round_index, is_phishing,
              verdict, verdict_correct, flags_found, flags_total, round_score, answered_at, seeded, created_at)
           VALUES ($1, 'Demo State University', 'Demo Student Association', $2, $3, 'medium', '{}', $4, $5, $6,
                   $7, $8, $9, 3, $10, NOW() - ($11 || ' days')::interval, TRUE, NOW() - ($11 || ' days')::interval)`,
          [
            userId,
            types[(r + si + mi) % types.length],
            r % 2 ? "text" : "email",
            s[0].id,
            r,
            r !== 2,
            correct === (r !== 2) ? "phishing" : "legit",
            correct,
            correct ? 2 : 0,
            correct ? 85 : 0,
            String(daysAgo),
          ]
        );
      }
    }
    if (m.scores.length >= 2) {
      for (const slug of ["check-the-sender", "urgency-and-pressure", "links-and-attachments"].slice(0, m.scores.length - 1)) {
        await pool.query(
          `INSERT INTO lesson_progress (user_id, slug, best_score, total, completed_at)
           VALUES ($1, $2, 4, 4, NOW() - ($3 || ' days')::interval)
           ON CONFLICT DO NOTHING`,
          [userId, slug, String(mi + 3)]
        );
      }
    }
  }
  await pool.query(
    `INSERT INTO org_invites (org_id, email) VALUES ($1, 'new.member@example.edu') ON CONFLICT DO NOTHING`,
    [orgId]
  );
}

export async function db(): Promise<Pool> {
  if (!globalForDb.schemaReady) {
    globalForDb.schemaReady = setupSchema().catch((err) => {
      globalForDb.schemaReady = undefined; // retry on next request
      throw err;
    });
  }
  await globalForDb.schemaReady;
  return getPool();
}
