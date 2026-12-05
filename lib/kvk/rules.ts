/**
 * Every judgement the site makes lives here. These are our own rules, not the
 * jeabslist Prep Rating (a Premium route). Change a number and both pages follow.
 */
export const HOME_KINGDOM = 2362;

/** Agreed pacts as alliance IDs, so a rename or a ranking slip changes nothing. */
export const PINNED_NAP: Record<number, number[]> = {
  // DFC, TFU, HEA, MFS, VWK, Val
  2362: [237100006, 237100083, 237100266, 237100097, 237100122, 237100015],
};
export const NAP_SIZE = 7;
/** Rosters loaded per kingdom. Premium lists up to 100 alliances, and each roster is a request. */
export const ALLIANCES_LOADED = 10;

/** Native combined KvK prep leaderboard (top 200 across both kingdoms). */
export const PREP_EVENT_ID = 2305001;
/** How many seasons to load, newest first. */
export const SEASONS_SHOWN = 3;

/** Side events that use up resources which could have been saved for prep. */
export const SPEND_EVENT_IDS = new Set([
  2400011, 2400012, // Armament Competition
  2400013, 2400014, // Officer Project
  2400018, // All Out
  2304001, // Strongest Governor
]);

/** Points taken off "Saved" for each side-event board a governor finishes on. */
export const DEDUCTIONS = [
  { upToRank: 3, points: 15 },
  { upToRank: 10, points: 10 },
  { upToRank: 25, points: 7 },
  { upToRank: 50, points: 4 },
  { upToRank: Infinity, points: 2 },
];
/** A finish this high on any side-event board makes a governor a big spender. */
export const BIG_SPENDER_RANK = 25;

export const WEIGHTS = { points: 40, saved: 25, weight: 20, days: 15 };
/** Prep points score 100 at the average of the kingdom's best this many. */
export const POINTS_REFERENCE_TOP = 5;
/** Above weight scores 50 at the kingdom's median points per power, 100 at double. */
export const WEIGHT_SCORE_AT_MEDIAN = 50;

/** Compliant: on the prep board and "Saved" at least this high. */
export const COMPLIANT_SAVED = 70;
export const ABOVE_WEIGHT_BADGE = 80;
/** "Every day" needs at least this many captured days to mean anything. */
export const MIN_DAYS_FOR_BADGE = 3;

export const TIERS = [
  { name: "Diamond", from: 85, color: "#ffffff" },
  { name: "Platinum", from: 70, color: "#f0d27a" },
  { name: "Gold", from: 55, color: "#d8ab35" },
  { name: "Silver", from: 40, color: "#8c8c8c" },
  { name: "Bronze", from: 0, color: "#8c2437" },
] as const;

export const tierOf = (rating: number) => TIERS.find((t) => rating >= t.from) ?? TIERS[TIERS.length - 1];

export const BADGE_KEYS = ["saver", "weight", "everyday", "compliant", "spender", "missed"] as const;

export type BadgeKey = (typeof BADGE_KEYS)[number];

/** NAP members flagged on the Defaulters view, worst first. */
export const FLAGS = {
  spent: { color: "#ef4047" },
  skipped: { color: "#d8ab35" },
  bronze: { color: "#c45a6c" },
} as const;

export type FlagKey = keyof typeof FLAGS;

/** Small accounts are not expected on a top-200 board; the viewer can change this. */
export const FLAG_POWER_OPTIONS = [0, 30_000_000, 50_000_000, 70_000_000, 100_000_000];
export const DEFAULT_FLAG_POWER = 50_000_000;
