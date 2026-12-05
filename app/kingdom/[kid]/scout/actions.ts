"use server";

import { getAllianceMap, getPlayer, scanSquare } from "@/lib/api";
import { loadRosters } from "@/lib/scout/load";
import { PAGE_SIZE, type Profile, type ScanResult } from "@/lib/scout/types";

/**
 * Looks up Mystic Trial and kills. Anyone can call a server action directly, so
 * it only answers for governors on the current opponent's rosters, a page at a time.
 */
export async function scoutProfiles(kid: number, ids: string[]): Promise<Record<string, Profile>> {
  if (!Number.isSafeInteger(kid) || kid <= 0 || !Array.isArray(ids)) return {};
  const data = await loadRosters(kid);
  if (!data.ok) return {};
  const enemies = new Set(data.rosters.flatMap((r) => (r.ok ? (r.data.members ?? []).map((m) => m.id) : [])));
  const wanted = [...new Set(ids)].filter((id) => typeof id === "string" && id && enemies.has(id)).slice(0, PAGE_SIZE);

  const found = await Promise.all(
    wanted.map(async (id) => {
      const result = await getPlayer(id);
      if (!result.ok) return null;
      const p = result.data;
      // The API sends 0 for figures it has not read yet.
      return [id, { mystic: p.mystic_trial_score || null, kills: p.kills || null, vip: p.vip || null, updatedAt: p.updated_at }] as const;
    }),
  );
  return Object.fromEntries(found.filter((entry) => entry !== null));
}

/**
 * Rescans the ground around one enemy city. Scans are scarce (40 a day) and this
 * can be called directly, so the target must be a known city of the opponent.
 */
export async function rescanCity(kid: number, id: string): Promise<ScanResult> {
  const nothing: ScanResult = { status: "unavailable", cities: {}, scansLeft: null };
  if (!Number.isSafeInteger(kid) || kid <= 0 || typeof id !== "string") return nothing;
  const data = await loadRosters(kid);
  if (!data.ok) return nothing;
  const maps = await Promise.all(data.listed.map((a) => getAllianceMap(data.opponent, a.id)));
  const city = maps.flatMap((m) => (m.ok ? (m.data.entities ?? []) : [])).find((e) => e.type === "city" && e.player_id === id);
  if (!city) return nothing;

  const scan = await scanSquare(data.opponent, city.x, city.y);
  if (!scan.ok) return { ...nothing, status: scan.message };
  const cities: ScanResult["cities"] = {};
  for (const e of scan.data.entities ?? []) {
    if (e.type === "city" && e.player_id) cities[e.player_id] = { x: e.x, y: e.y, seen: Date.parse(e.seen_at) / 1000 };
  }
  return { status: scan.data.refresh ?? "cached", cities, scansLeft: scan.data.scan_quota?.remaining_day ?? null };
}
