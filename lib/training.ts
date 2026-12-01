import { randomInt } from "crypto";
import { SCAM_TYPES, type Channel, type Difficulty, type Scenario, type ScamType } from "./ai";
import { ROUNDS_PER_SESSION } from "./plans";

export type RoundPlan = { scamType: ScamType; channel: Channel; difficulty: Difficulty; isPhishing: boolean };

export type SessionOptions = {
  focus: "mixed" | ScamType;
  channel: "mixed" | Channel;
  level: "standard" | "advanced";
};

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A session is 5 messages: 3 or 4 phishing, the rest legitimate, in random
 * order, getting harder as it goes.
 */
export function planSession(opts: SessionOptions): RoundPlan[] {
  const n = ROUNDS_PER_SESSION;
  const phishingCount = randomInt(3, 5); // 3 or 4
  const kinds = shuffle([...Array(n)].map((_, i) => i < phishingCount));

  const ramp: Difficulty[] =
    opts.level === "advanced"
      ? ["medium", "medium", "hard", "hard", "hard"]
      : ["easy", "medium", "medium", "hard", "hard"];

  const types: ScamType[] =
    opts.focus === "mixed"
      ? shuffle(Object.keys(SCAM_TYPES) as ScamType[]).slice(0, n)
      : Array(n).fill(opts.focus);

  let channels: Channel[];
  if (opts.channel === "mixed") {
    const textCount = randomInt(2, 4); // 2 or 3 texts
    channels = shuffle([...Array(n)].map((_, i) => (i < textCount ? "text" : "email")));
  } else {
    channels = Array(n).fill(opts.channel);
  }

  return kinds.map((isPhishing, i) => ({
    scamType: types[i],
    channel: channels[i],
    difficulty: ramp[i],
    isPhishing,
  }));
}

export type Verdict = "phishing" | "legit";

export type Grade = {
  verdictCorrect: boolean;
  flagsFound: number;
  flagsTotal: number;
  falseMarks: number;
  roundScore: number;
};

/** Keys of every clickable part of a message: "sender", "subject", "b0", "b1", ... */
export function partKeys(s: Scenario): string[] {
  return ["sender", ...(s.channel === "email" && s.subject.text ? ["subject"] : []), ...s.body.map((_, i) => `b${i}`)];
}

export function isFlag(s: Scenario, key: string): boolean {
  if (key === "sender") return s.sender.is_red_flag;
  if (key === "subject") return s.subject.is_red_flag;
  const i = Number(key.slice(1));
  return Boolean(s.body[i]?.is_red_flag);
}

/**
 * Scoring, out of 100 per message:
 * - Phishing called phishing: 50 for the right call, plus up to 50 for the share
 *   of red flags found, minus 5 per normal part flagged (never below 50).
 * - Phishing called legitimate: 0. That's the mistake that costs money.
 * - Legitimate called legitimate: 100. Called phishing: 0 (false alarms
 *   train people to ignore real messages).
 */
export function grade(s: Scenario, verdict: Verdict, marked: string[]): Grade {
  const keys = new Set(partKeys(s));
  const valid = [...new Set(marked)].filter((k) => keys.has(k));
  const flagKeys = [...keys].filter((k) => isFlag(s, k));
  const flagsFound = valid.filter((k) => isFlag(s, k)).length;
  const falseMarks = valid.length - flagsFound;
  const verdictCorrect = (verdict === "phishing") === s.is_phishing;

  let roundScore = 0;
  if (s.is_phishing && verdictCorrect) {
    const share = flagKeys.length ? flagsFound / flagKeys.length : 1;
    roundScore = Math.max(50, Math.round(50 + 50 * share - 5 * falseMarks));
  } else if (!s.is_phishing && verdictCorrect) {
    roundScore = 100;
  }
  return { verdictCorrect, flagsFound, flagsTotal: flagKeys.length, falseMarks, roundScore };
}
