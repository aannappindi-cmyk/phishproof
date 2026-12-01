import { NextResponse } from "next/server";
import { getCurrentUser, effectivePlan } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkMessage } from "@/lib/ai";
import { checksLeft } from "@/lib/rounds";
import { LIMITS } from "@/lib/plans";

export const maxDuration = 60;

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

// Analyzes a message someone received. The message itself is never stored;
// only the verdict is kept for the person's history.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const mediaType = body.image?.mediaType as ImageType | undefined;
  const data = typeof body.image?.data === "string" ? body.image.data : "";
  const hasImage = Boolean(data && mediaType && IMAGE_TYPES.includes(mediaType));

  if (!text && !hasImage) return NextResponse.json({ error: "Paste a message or add a screenshot first." }, { status: 400 });
  if (text.length > 30000) return NextResponse.json({ error: "That message is too long. Paste just the message itself." }, { status: 400 });
  if (data.length > 4_000_000) return NextResponse.json({ error: "That image is too large. Try a smaller screenshot." }, { status: 400 });

  if ((await checksLeft(user)) <= 0) {
    const pro = effectivePlan(user) === "pro";
    return NextResponse.json(
      {
        error: pro
          ? "You've reached today's checker limit. Come back tomorrow."
          : `Free accounts can check ${LIMITS.free.checksPerDay} messages a day. Upgrade to Pro for more.`,
      },
      { status: 429 }
    );
  }

  try {
    const result = await checkMessage({
      text: text || undefined,
      image: hasImage ? { mediaType: mediaType!, data } : undefined,
    });
    const pool = await db();
    await pool.query(
      "INSERT INTO email_checks (user_id, verdict, risk_score, source, headline) VALUES ($1, $2, $3, $4, $5)",
      [user.id, result.verdict, result.risk_score, hasImage ? "image" : body.source === "file" ? "file" : "text", result.headline.slice(0, 200)]
    );
    return NextResponse.json({ result });
  } catch (err) {
    console.error("check failed", err);
    const message =
      err instanceof Error && err.message.startsWith("The AI") ? err.message : "Something went wrong checking this message. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
