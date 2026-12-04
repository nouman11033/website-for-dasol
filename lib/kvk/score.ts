import type { BoardEntry, BoardSnapshot } from "../types";
import {
  ABOVE_WEIGHT_BADGE,
  BIG_SPENDER_RANK,
  COMPLIANT_SAVED,
  DEDUCTIONS,
  MIN_DAYS_FOR_BADGE,
  POINTS_REFERENCE_TOP,
  tierOf,
  WEIGHT_SCORE_AT_MEDIAN,
  WEIGHTS,
  type BadgeKey,
  type FlagKey,
} from "./rules";
import type { Governor, Group, Member, Season, SeasonInfo, SideResult } from "./types";

export interface SideRun {
  name: string;
  start: number;
  entries: BoardEntry[];
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length ? (sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2) : 0;
};
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

export function buildSeason(input: {
  kid: number;
  info: SeasonInfo;
  snapshots: BoardSnapshot[];
  runs: SideRun[];
  savingsKnown: boolean;
  roster: Map<string, Member>;
  nap: Set<number>;
}): Season {
  const { kid, info, runs, savingsKnown, roster, nap } = input;
  const snapshots = [...input.snapshots].sort((a, b) => a.day - b.day);
  // Only a capture taken during prep counts as a prep day.
  const daily = snapshots.filter((s) => s.captured_at <= info.prepEnd + 3 * 86400);
  const latest = daily[daily.length - 1];
  const byDay = daily.map((s) => new Map((s.entries ?? []).flatMap((e) => (e.player_id ? [[e.player_id, e] as const] : []))));
  const hasDays = daily.length > 1;

  const side = new Map<string, SideResult[]>();
  const sideRow = new Map<string, BoardEntry>();
  for (const run of runs) {
    for (const entry of run.entries) {
      const id = entry.player_id;
      if (!id) continue;
      const deduction = DEDUCTIONS.find((d) => entry.rank <= d.upToRank)!.points;
      side.set(id, [...(side.get(id) ?? []), { event: run.name, start: run.start, rank: entry.rank, score: entry.score, deduction }]);
      if (entry.kingdom_id === kid) sideRow.set(id, entry);
    }
  }

  // A governor appears if they are on the prep board, or if they are one of ours
  // seen on a side-event board.
  const prepRows = new Map<string, BoardEntry>();
  for (const day of byDay) for (const [id, entry] of day) prepRows.set(id, entry);
  const ids = new Set(prepRows.keys());
  for (const id of side.keys()) if (roster.has(id) || sideRow.has(id)) ids.add(id);
  const onBoards = new Set(ids);
  // Every NAP member is listed, so those who appear nowhere can still be flagged.
  for (const [id, member] of roster) if (nap.has(member.allianceId)) ids.add(id);

  const latestRows = byDay[byDay.length - 1] ?? new Map<string, BoardEntry>();
  const ownLatest = [...latestRows.values()].filter((e) => e.kingdom_id === kid);
  const reference = mean(ownLatest.map((e) => e.score).sort((a, b) => b - a).slice(0, POINTS_REFERENCE_TOP)) ?? 0;
  const typical = median(
    ownLatest.flatMap((e) => {
      const power = roster.get(e.player_id ?? "")?.power;
      return power ? [e.score / power] : [];
    }),
  );

  const governors: Governor[] = [...ids].map((id) => {
    const member = roster.get(id);
    const prep = latestRows.get(id);
    const row = prep ?? prepRows.get(id) ?? sideRow.get(id);
    const own = row?.kingdom_id ? row.kingdom_id === kid : Boolean(member);
    const days = byDay.map((rows, index) => {
      const total = rows.get(id)?.score ?? null;
      const before = index ? (byDay[index - 1].get(id)?.score ?? null) : 0;
      return { day: daily[index].day, total, gain: total === null || before === null ? null : total - before };
    });
    // A first appearance proves points were added by then, even if the amount is unknown.
    const gained = days.filter((d, i) => d.total !== null && (d.gain === null ? byDay[i - 1]?.get(id) === undefined : d.gain > 0)).length;
    const results = (side.get(id) ?? []).sort((a, b) => b.start - a.start);

    const points = prep?.score ?? null;
    const saved = savingsKnown ? clamp(100 - results.reduce((sum, r) => sum + r.deduction, 0)) : null;
    const power = member?.power ?? 0;
    const scores = {
      points: points !== null && reference ? Math.round(clamp((100 * points) / reference)) : 0,
      saved,
      weight: points !== null && power && typical ? Math.round(clamp((WEIGHT_SCORE_AT_MEDIAN * (points / power)) / typical)) : null,
      days: points !== null && hasDays ? Math.round((100 * gained) / daily.length) : null,
    };

    // Parts without evidence are left out and the other weights make up the whole.
    let rating: number | null = null;
    if (points !== null && own) {
      const parts = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).filter((k) => scores[k] !== null);
      const weight = parts.reduce((sum, k) => sum + WEIGHTS[k], 0);
      rating = round1(parts.reduce((sum, k) => sum + scores[k]! * WEIGHTS[k], 0) / weight);
    }

    const spender = results.some((r) => r.rank <= BIG_SPENDER_RANK);
    const badges: BadgeKey[] = [];
    if (points !== null) {
      if (saved === 100) badges.push("saver");
      if ((scores.weight ?? 0) >= ABOVE_WEIGHT_BADGE) badges.push("weight");
      if (hasDays && daily.length >= MIN_DAYS_FOR_BADGE && gained === daily.length) badges.push("everyday");
      if (saved !== null && saved >= COMPLIANT_SAVED) badges.push("compliant");
    }
    if (spender) badges.push("spender");
    if (spender && points === null) badges.push("missed");

    return {
      id,
      name: member?.name ?? row?.name ?? `Governor ${id}`,
      tag: member?.tag ?? row?.alliance ?? "–",
      nap: own && member !== undefined && nap.has(member.allianceId),
      own,
      seen: onBoards.has(id),
      power,
      townCenter: member?.townCenter ?? 0,
      allianceRank: member?.allianceRank ?? 0,
      rank: prep?.rank ?? null,
      points,
      days: hasDays && onBoards.has(id) ? days : [],
      daysGained: hasDays && points !== null ? gained : null,
      side: results,
      scores,
      rating,
      badges,
    };
  });

  return {
    ...info,
    captures: latest && hasDays ? daily.map((s) => ({ day: s.day, capturedAt: s.captured_at })) : [],
    savingsKnown,
    sideEvents: runs.length,
    governors: governors.sort(
      (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || (b.points ?? 0) - (a.points ?? 0) || b.power - a.power,
    ),
  };
}

/** Benchmarks for a set of governors, e.g. one alliance, the NAP or the kingdom. */
export function benchmark(key: string, label: string, governors: Governor[], members: number): Group {
  const onBoard = governors.filter((g) => g.points !== null);
  const spenders = governors.filter((g) => g.badges.includes("spender"));
  const average = (values: (number | null)[]) => {
    const result = mean(values.filter((v): v is number => v !== null));
    return result === null ? null : round1(result);
  };
  return {
    key,
    label,
    members,
    onBoard: onBoard.length,
    points: onBoard.reduce((sum, g) => sum + g.points!, 0),
    rating: average(onBoard.map((g) => g.rating)),
    saved: average(onBoard.map((g) => g.scores.saved)),
    days: average(onBoard.map((g) => g.scores.days)),
    spenders: spenders.length,
    spendersShowed: spenders.filter((g) => g.points !== null).length,
    compliant: governors.filter((g) => g.badges.includes("compliant")).length,
    active: governors.filter((g) => g.seen).length,
  };
}

/** Why a NAP member is flagged for a season, or null when they are not. */
export function flagOf(g: Governor | undefined, minPower: number): FlagKey | null {
  if (!g?.nap) return null;
  if (g.points === null) {
    if (g.badges.includes("spender")) return "spent";
    return g.power >= minPower ? "skipped" : null;
  }
  return g.rating !== null && tierOf(g.rating).name === "Bronze" ? "bronze" : null;
}

export const medianOf = (values: number[]) => (values.length ? median(values) : null);
