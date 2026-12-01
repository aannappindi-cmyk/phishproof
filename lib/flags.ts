import type { Scenario } from "./ai";

export function isFlagKey(s: Scenario, key: string): boolean {
  if (key === "sender") return s.sender.is_red_flag;
  if (key === "subject") return s.subject.is_red_flag;
  return Boolean(s.body[Number(key.slice(1))]?.is_red_flag);
}

/** Red-flag keys in reading order, so the message and the list share numbers. */
export function flagOrder(s: Scenario): string[] {
  const keys = ["sender", ...(s.channel === "email" && s.subject.text ? ["subject"] : []), ...s.body.map((_, i) => `b${i}`)];
  return keys.filter((k) => isFlagKey(s, k));
}
