// One place for prices and limits, so the pricing page, checkout and the
// API limits never disagree.

export const ROUNDS_PER_SESSION = 5;

export const LIMITS = {
  free: { messagesPerDay: 10, checksPerDay: 5, orgMembers: 5 },
  pro: { messagesPerDay: 150, checksPerDay: 60, orgMembers: 50 },
} as const;

export const PRICES = {
  pro: {
    name: "PhishProof Pro",
    amount: 600, // cents per month
    blurb: "For one person who wants a lot more practice.",
  },
  club: {
    name: "PhishProof Club Pro",
    amount: 2900,
    blurb: "For an organization: Pro for every member, up to 50 people.",
  },
} as const;
export type PaidPlan = keyof typeof PRICES;

export function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}
