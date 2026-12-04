import type { BadgeKey } from "./rules";

/** Plain data handed from the server to the interactive lists. */

export interface Member {
  tag: string;
  allianceId: number;
  power: number;
  townCenter: number;
  allianceRank: number;
  name: string;
}

export interface SideResult {
  event: string;
  start: number;
  rank: number;
  score: number;
  deduction: number;
}

export interface DayPoint {
  day: number;
  /** Cumulative prep points at that day's last capture; null when not listed. */
  total: number | null;
  /** Gain over the previous capture; null when it cannot be known. */
  gain: number | null;
}

export interface Governor {
  id: string;
  name: string;
  tag: string;
  nap: boolean;
  own: boolean;
  /** False for a NAP member who is on no prep or side-event board this season. */
  seen: boolean;
  power: number;
  townCenter: number;
  allianceRank: number;
  /** Prep board rank across both kingdoms; null when not on the board. */
  rank: number | null;
  points: number | null;
  days: DayPoint[];
  daysGained: number | null;
  side: SideResult[];
  scores: { points: number; saved: number | null; weight: number | null; days: number | null };
  rating: number | null;
  badges: BadgeKey[];
}

export interface SeasonInfo {
  season: number;
  opponent: number | null;
  ownTotal: number | null;
  opponentTotal: number | null;
  day: number | null;
  daysTotal: number;
  complete: boolean;
  prepStart: number;
  prepEnd: number;
  observedAt: number;
}

export interface Season extends SeasonInfo {
  /** Capture time of each daily prep snapshot, oldest first. */
  captures: { day: number; capturedAt: number }[];
  /** Whether side events were on record for the whole saving window. */
  savingsKnown: boolean;
  sideEvents: number;
  governors: Governor[];
}

export interface Group {
  key: string;
  label: string;
  members: number;
  onBoard: number;
  points: number;
  rating: number | null;
  saved: number | null;
  days: number | null;
  spenders: number;
  spendersShowed: number;
  compliant: number;
  active: number;
}
