/** Only allow redirects to paths on this site (blocks "//evil.com" and full URLs). */
export function safeNext(value: unknown): string | null {
  const v = typeof value === "string" ? value.trim() : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : null;
}
