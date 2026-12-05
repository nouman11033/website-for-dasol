import "server-only";

import { getAlliance, getAllianceMap, getEvent, getEvents, getKingdom, getMatchups, getMysticBoard } from "../api";
import { ALLIANCES_LOADED, PREP_EVENT_ID } from "../kvk/rules";
import type { City, Structures, Target } from "./types";

export type Scouting =
  | { ok: true; opponent: number; alliances: string[]; targets: Target[]; structures: Structures; problems: string[] }
  | { ok: false; message: string };

/** This season's opponent of `kid`, with the start of the prep board that covers both. */
async function currentMatch(kid: number) {
  const result = await getMatchups(kid);
  if (!result.ok) return { ok: false as const, message: result.message };
  const match = result.data.matchups?.[0];
  const opponent = match?.kingdoms.find((k) => k !== kid);
  if (!match || !opponent) return { ok: false as const, message: `Kingdom ${kid} has no KvK opponent right now.` };
  return { ok: true as const, opponent, prepStart: match.stage_ts[1] };
}

export async function loadRosters(kid: number) {
  const match = await currentMatch(kid);
  if (!match.ok) return match;
  const kingdom = await getKingdom(match.opponent);
  if (!kingdom.ok) return { ok: false as const, message: kingdom.message };
  const listed = (kingdom.data.alliances ?? []).slice(0, ALLIANCES_LOADED);
  const rosters = await Promise.all(listed.map((a) => getAlliance(a.id, match.opponent)));
  return { ...match, listed, rosters };
}

export async function loadTargets(kid: number): Promise<Scouting> {
  const data = await loadRosters(kid);
  if (!data.ok) return data;
  const { opponent, prepStart, listed, rosters } = data;
  const [board, events, mystic, ...maps] = await Promise.all([
    getEvent(kid, PREP_EVENT_ID, prepStart, false),
    getEvents(opponent),
    getMysticBoard(opponent),
    ...listed.map((a) => getAllianceMap(opponent, a.id)),
  ]);

  const problems: string[] = [];
  const prep = new Map<string, number>();
  if (board.ok) {
    const latest = [...(board.data.snapshots ?? [])].sort((a, b) => b.captured_at - a.captured_at)[0];
    for (const e of latest?.entries ?? []) if (e.player_id && e.kingdom_id === opponent) prep.set(e.player_id, e.score);
  } else problems.push(`Prep board: ${board.message}`);

  const seen = new Map<string, Target["events"]>();
  if (events.ok) {
    for (const event of events.data.events ?? []) {
      if (event.id === PREP_EVENT_ID) continue;
      for (const e of event.board?.entries ?? []) {
        if (!e.player_id) continue;
        const row = { name: event.name ?? `Event ${event.id}`, rank: e.rank, score: e.score, start: event.start_ts };
        seen.set(e.player_id, [...(seen.get(e.player_id) ?? []), row]);
      }
    }
  } else problems.push(`Event boards: ${events.message}`);

  const mysticScores = new Map<string, number>();
  if (mystic.ok) {
    for (const e of mystic.data.entries ?? []) if (e.player_id) mysticScores.set(e.player_id, e.score);
  } else problems.push(`Mystic board: ${mystic.message}`);

  const cities = new Map<string, City>();
  const structures: Structures = { halls: [], flags: [] };
  maps.forEach((map, index) => {
    const tag = listed[index].abbr;
    if (!map.ok) {
      problems.push(`Map of ${tag}: ${map.message}`);
      return;
    }
    for (const e of map.data.entities ?? []) {
      if (e.type === "city" && e.player_id) cities.set(e.player_id, { x: e.x, y: e.y, seen: Date.parse(e.seen_at) / 1000 });
      else if (e.type === "alliance_hall") structures.halls.push({ x: e.x, y: e.y, tag });
      else if (e.type === "alliance_flag") structures.flags.push({ x: e.x, y: e.y, tag });
    }
  });

  rosters.forEach((roster, index) => {
    if (!roster.ok) problems.push(`Roster of ${listed[index].abbr}: ${roster.message}`);
  });
  // Rosters are read at different times, so a governor who just moved can be on
  // two of them. The most recently updated roster wins.
  const newestFirst = rosters
    .flatMap((r) => (r.ok ? [r.data] : []))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  const targets = new Map<string, Target>();
  for (const alliance of newestFirst) {
    for (const m of alliance.members ?? []) {
      if (!m.id || targets.has(m.id)) continue;
      targets.set(m.id, {
        id: m.id,
        name: m.name,
        tag: alliance.abbr,
        power: m.power,
        townCenter: m.town_hall_level,
        allianceRank: m.rank,
        prep: prep.get(m.id) ?? null,
        events: (seen.get(m.id) ?? []).sort((a, b) => b.start - a.start),
        mystic: mysticScores.get(m.id) ?? null,
        city: cities.get(m.id) ?? null,
      });
    }
  }

  return { ok: true, opponent, alliances: listed.map((a) => a.abbr), targets: [...targets.values()], structures, problems };
}
