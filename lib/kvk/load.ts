import "server-only";

import { getAlliance, getCalendar, getEvent, getKingdom, getMatchups, type Result } from "../api";
import type { Matchups } from "../types";
import { ALLIANCES_LOADED, NAP_SIZE, PINNED_NAP, PREP_EVENT_ID, SEASONS_SHOWN, SPEND_EVENT_IDS } from "./rules";
import { buildSeason, type SideRun } from "./score";
import type { Member, Season, SeasonInfo } from "./types";

/** Captures keep arriving for a while after an event closes. */
const SETTLE_SECONDS = 2 * 86400;

export interface Alliances {
  roster: Map<string, Member>;
  /** NAP alliances, strongest first. */
  nap: { id: number; tag: string; name: string; members: number }[];
  kingdomMembers: number;
}

export type Loaded = { ok: true; seasons: Season[]; alliances: Alliances; problems: string[] } | { ok: false; message: string };

async function loadAlliances(kid: number, problems: string[]): Promise<Alliances> {
  const kingdom = await getKingdom(kid);
  if (!kingdom.ok) problems.push(`Kingdom summary: ${kingdom.message}`);
  const listed = (kingdom.ok ? (kingdom.data.alliances ?? []) : []).slice(0, ALLIANCES_LOADED).map((a) => a.id);
  const napIds = PINNED_NAP[kid] ?? listed.slice(0, NAP_SIZE);
  const ids = [...new Set([...napIds, ...listed])];
  const results = await Promise.all(ids.map((id) => getAlliance(id, kid)));

  const roster = new Map<string, Member>();
  const nap: Alliances["nap"] = [];
  let kingdomMembers = 0;
  results.forEach((result, index) => {
    if (!result.ok) {
      problems.push(`Roster of alliance ${ids[index]}: ${result.message}`);
      return;
    }
    const a = result.data;
    kingdomMembers += a.members?.length ?? 0;
    if (napIds.includes(a.id)) nap.push({ id: a.id, tag: a.abbr, name: a.name, members: a.members?.length ?? 0 });
    for (const m of a.members ?? []) {
      if (!m.id) continue;
      roster.set(m.id, { tag: a.abbr, allianceId: a.id, name: m.name, power: m.power, townCenter: m.town_hall_level, allianceRank: m.rank });
    }
  });
  nap.sort((x, y) => napIds.indexOf(x.id) - napIds.indexOf(y.id));
  return { roster, nap, kingdomMembers };
}

function seasonInfo(kid: number, data: Matchups): SeasonInfo | null {
  const match = data.matchups?.[0];
  if (!match) return null;
  const prep = match.prep;
  const opponent = match.kingdoms.find((k) => k !== kid) ?? null;
  return {
    season: data.season,
    opponent,
    ownTotal: prep?.points?.[kid] ?? null,
    opponentTotal: (opponent && prep?.points?.[opponent]) || null,
    day: prep?.day ?? null,
    daysTotal: prep?.days_total ?? 5,
    complete: prep?.complete ?? false,
    prepStart: prep?.start ?? match.stage_ts[3],
    prepEnd: prep?.end ?? match.battle_ts,
    observedAt: prep?.observed_at ?? match.observed_at,
  };
}

/** Loads the newest `count` seasons. Each needs the one before it for its saving window. */
export async function loadSeasons(kid: number, count = SEASONS_SHOWN): Promise<Loaded> {
  const current = await getMatchups(kid);
  if (!current.ok) return { ok: false, message: current.message };
  const newest = current.data.season;
  const known = current.data.seasons ?? [newest];
  const wanted = known.filter((n) => n < newest).sort((a, b) => b - a).slice(0, count);
  const older: Result<Matchups>[] = await Promise.all(wanted.map((n) => getMatchups(kid, n)));

  const problems: string[] = [];
  const matches = [current, ...older].flatMap((result) => {
    if (!result.ok) {
      problems.push(`A past matchup: ${result.message}`);
      return [];
    }
    const info = seasonInfo(kid, result.data);
    return info ? [{ info, eventStart: result.data.matchups![0].stage_ts[1] }] : [];
  });
  if (!matches.length) return { ok: false, message: `No KvK matchup is on record for kingdom ${kid}.` };

  const shown = matches.slice(0, count);
  const oldest = matches[matches.length - 1];
  const [alliances, calendar] = await Promise.all([loadAlliances(kid, problems), getCalendar(kid, oldest.eventStart)]);
  if (!calendar.ok) problems.push(`Event calendar: ${calendar.message}`);
  const now = Math.floor(Date.now() / 1000);

  const seasons = await Promise.all(
    shown.map(async ({ info, eventStart }) => {
      // The saving window runs from the previous prep's end to this prep's end.
      const previous = matches.find((m) => m.info.season === info.season - 1)?.info;
      const historyFrom = calendar.ok ? calendar.data.history_from : undefined;
      let savingsKnown = Boolean(previous && historyFrom && historyFrom <= previous.prepEnd);
      const due = savingsKnown && calendar.ok
        ? (calendar.data.activities ?? []).filter(
            (a) => SPEND_EVENT_IDS.has(a.id) && a.end_ts > previous!.prepEnd && a.begin_ts < info.prepEnd && a.begin_ts <= now,
          )
        : [];

      const [board, ...boards] = await Promise.all([
        getEvent(kid, PREP_EVENT_ID, eventStart, now > info.prepEnd + SETTLE_SECONDS),
        ...due.map((a) => getEvent(kid, a.id, a.begin_ts, now > a.end_ts + SETTLE_SECONDS)),
      ]);
      if (!board.ok) problems.push(`Season ${info.season} prep board: ${board.message}`);

      const runs: SideRun[] = boards.flatMap((result, index) => {
        if (!result.ok) {
          // A missing side board would flatter savings, so say nothing instead.
          savingsKnown = false;
          problems.push(`Season ${info.season} ${due[index].name ?? "side event"}: ${result.message}`);
          return [];
        }
        const snapshot = [...(result.data.snapshots ?? [])].sort((a, b) => b.captured_at - a.captured_at)[0];
        return [{ name: due[index].name ?? `Event ${due[index].id}`, start: due[index].begin_ts, entries: snapshot?.entries ?? [] }];
      });

      return buildSeason({
        kid,
        info,
        snapshots: board.ok ? (board.data.snapshots ?? []) : [],
        runs: savingsKnown ? runs : [],
        savingsKnown,
        roster: alliances.roster,
        nap: new Set(alliances.nap.map((a) => a.id)),
      });
    }),
  );

  return { ok: true, seasons, alliances, problems: [...new Set(problems)] };
}
