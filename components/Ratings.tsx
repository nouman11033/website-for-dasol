"use client";

import { useEffect, useRef, useState } from "react";
import { percent, short } from "@/lib/format";
import { BADGE_KEYS, DEFAULT_FLAG_POWER, TIERS, tierOf, type BadgeKey } from "@/lib/kvk/rules";
import { benchmark, flagOf, medianOf } from "@/lib/kvk/score";
import type { Group, Season } from "@/lib/kvk/types";
import { control, filters, Segments } from "./Controls";
import Defaulters from "./Defaulters";
import Expandable from "./Expandable";
import { Badges, Days, Facts, History, Scores, SideEvents } from "./GovernorDetail";
import Guide from "./Guide";
import { Gem } from "./icons";
import { useT } from "./Language";
import { Figures, Fold, Place, Table, Title } from "./ui";

type Nap = { tag: string; members: number }[];

const groupRow = (g: Group, savingsKnown: boolean, strong = false) => ({
  key: g.key,
  strong,
  cells: [
    g.label,
    g.rating ?? "–",
    `${g.onBoard}/${g.members} (${percent(g.onBoard, g.members)})`,
    g.points ? short(g.points) : "0",
    short(g.onBoard ? Math.round(g.points / g.onBoard) : 0),
    g.saved ?? "–",
    g.days ?? "–",
    g.spenders ? `${g.spendersShowed}/${g.spenders}` : "–",
    savingsKnown && g.active ? percent(g.compliant, g.active) : "–",
  ],
});

export default function Ratings({
  seasons,
  kid,
  nap,
  kingdomMembers,
  offBoard = false,
}: {
  /** Open straight at the governor list, filtered to big spenders off the prep board. */
  offBoard?: boolean;
  seasons: Season[];
  kid: number;
  nap: Nap;
  kingdomMembers: number;
}) {
  const [number, setNumber] = useState(seasons[0].season);
  const [view, setView] = useState<"ratings" | "flags">("ratings");
  const [scope, setScope] = useState<"nap" | "kingdom">("nap");
  const [alliance, setAlliance] = useState("");
  const [badge, setBadge] = useState<BadgeKey | "">(offBoard ? "missed" : "");
  const [tier, setTier] = useState("");
  const [query, setQuery] = useState("");
  const governorList = useRef<HTMLDivElement>(null);
  const t = useT();
  const r = t.ratings;
  useEffect(() => {
    if (offBoard) governorList.current?.scrollIntoView();
  }, [offBoard]);

  const season = seasons.find((s) => s.season === number) ?? seasons[0];
  const ours = season.governors.filter((g) => g.own);
  const napGovernors = ours.filter((g) => g.nap);
  const napMembers = nap.reduce((sum, a) => sum + a.members, 0);
  const napGroup = benchmark("nap", `NAP ${nap.length}`, napGovernors, napMembers);
  const kingdomGroup = benchmark("kingdom", t.kingdom(kid), ours, kingdomMembers);
  const alliances = nap.map((a) => benchmark(a.tag, a.tag, napGovernors.filter((g) => g.tag === a.tag), a.members));
  const focus = scope === "nap" ? napGroup : kingdomGroup;
  const population = scope === "nap" ? napGovernors : ours;
  const rated = population.filter((g) => g.rating !== null);

  const needle = query.trim().toLocaleLowerCase();
  const rows = population
    // Without a badge filter the list ranks rated governors; badges can reach the rest.
    .filter((g) => (badge ? g.badges.includes(badge) : g.rating !== null))
    .filter((g) => !alliance || g.tag === alliance)
    .filter((g) => !tier || (g.rating !== null && tierOf(g.rating).name === tier))
    // Off the board there is no rating to rank by, so the least saved come first.
    .sort((a, b) => (badge === "missed" ? (a.scores.saved ?? 100) - (b.scores.saved ?? 100) || b.power - a.power : 0))
    .map((g, index) => ({ g, position: index + 1 }))
    .filter(({ g }) => !needle || g.name.toLocaleLowerCase().includes(needle));

  const flaggedCount = season.governors.filter((g) => flagOf(g, DEFAULT_FLAG_POWER)).length;
  const listed = population.filter((g) => g.points !== null);
  const listedPower = listed.reduce((sum, g) => sum + g.power, 0);
  const poweredPoints = listed.filter((g) => g.power).reduce((sum, g) => sum + g.points!, 0);
  const topTen = listed.map((g) => g.points!).sort((x, y) => y - x).slice(0, 10).reduce((sum, p) => sum + p, 0);
  const sideRows = population.reduce((sum, g) => sum + g.side.length, 0);
  const medianRating = medianOf(rated.map((g) => g.rating!));

  /** One line per loaded season for the chosen group. */
  const trend = seasons.map((s) => {
    const group = s.governors.filter((g) => (scope === "nap" ? g.nap : g.own));
    const b = benchmark(String(s.season), r.seasonShort(s.season, s.complete), group, focus.members);
    const margin = s.ownTotal && s.opponentTotal ? s.ownTotal - s.opponentTotal : null;
    return {
      key: b.key,
      cells: [
        b.label,
        `K${s.opponent}`,
        short(s.ownTotal),
        short(s.opponentTotal),
        margin === null ? "–" : `${margin >= 0 ? "+" : "−"}${short(Math.abs(margin))}`,
        short(b.points),
        `${b.onBoard} (${percent(b.onBoard, b.members)})`,
        short(b.onBoard ? Math.round(b.points / b.onBoard) : 0),
        s.savingsKnown ? percent(b.spendersShowed, b.spenders) : "–",
      ],
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Segments label={r.seasonLabel} value={number} onChange={setNumber} options={seasons.map((s) => ({ value: s.season, label: r.season(s.season) }))} />
        <Segments
          label={r.viewLabel}
          value={view}
          onChange={setView}
          options={[
            { value: "ratings" as const, label: r.view },
            { value: "flags" as const, label: r.defaulters(flaggedCount) },
          ]}
        />
      </div>
      <Guide key={season.season} season={season} />
      {view === "flags" ? (
        <Defaulters key={season.season} season={season} seasons={seasons} nap={nap} />
      ) : (
        <>
      <Segments
        label={r.groupLabel}
        value={scope}
        onChange={(v) => {
          setScope(v);
          setAlliance("");
        }}
        options={[
          { value: "nap" as const, label: `NAP ${nap.length}` },
          { value: "kingdom" as const, label: r.wholeKingdom },
        ]}
      />
      <p className="text-xs text-muted">
        {r.context(season.opponent, season.complete)}
        {!season.savingsKnown && ` ${r.noSavings}`}
        {!season.captures.length && ` ${r.noDays}`}
      </p>

      <Figures
        columns="grid-cols-3 sm:grid-cols-6"
        items={[
          { label: t.col.rating, value: focus.rating ?? "–", note: r.rated(rated.length) },
          { label: t.col.prepPoints, value: short(focus.points), note: season.ownTotal ? r.ofTotal(percent(focus.points, season.ownTotal)) : r.fromBoard },
          { label: t.col.turnout, value: percent(focus.onBoard, focus.members), note: r.turnoutNote(focus.onBoard, focus.members) },
          { label: t.col.savings, value: focus.saved ?? "–", note: r.savingsNote },
          { label: t.col.discipline, value: focus.spenders ? percent(focus.spendersShowed, focus.spenders) : "–", note: season.savingsKnown ? r.disciplineNote(focus.spendersShowed, focus.spenders) : r.noSideRecord },
          { label: t.col.compliance, value: season.savingsKnown ? percent(focus.compliant, focus.active) : "–", note: season.savingsKnown ? r.complianceNote(focus.compliant, focus.active) : r.noSideRecord },
        ]}
      />

      <Table
        dense
        head={[t.col.alliance, t.col.rating, t.col.turnout, t.col.prepPoints, t.col.compliance]}
        rows={[...alliances, napGroup, kingdomGroup].map((g) => ({
          key: g.key,
          strong: g.key === "nap" || g.key === "kingdom",
          cells: [
            g.label,
            g.rating ?? "–",
            percent(g.onBoard, g.members),
            g.points ? short(g.points) : "0",
            season.savingsKnown && g.active ? percent(g.compliant, g.active) : "–",
          ],
        }))}
      />

      <div className="space-y-2">
        <div className="flex h-1.5 gap-0.5 overflow-hidden bg-ink/10">
          {TIERS.map((band) => {
            const count = rated.filter((g) => tierOf(g.rating!).name === band.name).length;
            return <div key={band.name} style={{ width: `${rated.length ? (100 * count) / rated.length : 0}%`, background: band.color }} />;
          })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TIERS.map((band) => (
            <button
              key={band.name}
              type="button"
              aria-pressed={tier === band.name}
              onClick={() => setTier(tier === band.name ? "" : band.name)}
              className={`flex items-center gap-1 rounded-[4px] border px-2 py-1 text-xs transition-colors ${tier === band.name ? "border-gold bg-wine" : "border-line bg-panel hover:border-gold/50"}`}
            >
              <Gem color={band.color} label="" /> {t.tierNames[band.name]} <span className="text-muted">{band.from ? `${band.from}+` : ""}</span> <b>{rated.filter((g) => tierOf(g.rating!).name === band.name).length}</b>
            </button>
          ))}
        </div>
      </div>

      <Fold title={r.more}>
        <Figures
          columns="grid-cols-3 sm:grid-cols-6"
          items={[
            { label: r.medianRating, value: medianRating === null ? "–" : medianRating.toFixed(1), note: r.halfAbove },
            { label: r.medianPoints, value: short(medianOf(listed.map((g) => g.points!))), note: r.perGovernor },
            { label: r.perPower, value: listedPower ? (poweredPoints / listedPower).toFixed(2) : "–", note: r.listedGovernors },
            { label: r.topTen, value: percent(topTen, focus.points), note: r.topTenNote },
            { label: r.powerOn, value: short(listedPower), note: r.ofKnown(short(population.reduce((sum, g) => sum + g.power, 0))) },
            { label: r.sideFinishes, value: season.savingsKnown ? sideRows : "–", note: season.savingsKnown ? r.across(season.sideEvents) : r.notRecorded },
          ]}
        />
        <h4 className="text-sm font-bold">{r.benchmarks(nap.length)}</h4>
        <Table
          dense
          head={[t.col.alliance, t.col.rating, t.col.turnout, t.col.prepPoints, t.col.perListed, t.col.savings, t.col.showedUp, t.col.discipline, t.col.compliance]}
          rows={[
            ...alliances.map((g) => groupRow(g, season.savingsKnown)),
            groupRow(napGroup, season.savingsKnown, true),
            groupRow(kingdomGroup, season.savingsKnown, true),
          ]}
        />
        <h4 className="text-sm font-bold">{r.bySeason(focus.label)}</h4>
        <Table dense head={[t.col.season, t.col.opponent, t.col.kingdomTotal(kid), t.col.theirTotal, t.col.margin, t.col.groupPoints, t.col.onBoard, t.col.perListed, t.col.discipline]} rows={trend} />
        <p className="text-xs text-muted">{r.seasonNote}</p>
      </Fold>

      <div ref={governorList} className="scroll-mt-2">
        <Title as="h3">{badge === "missed" ? r.governorsOff : r.governors}</Title>
      </div>
      {/* Repeated here because the floating button lands on this list. */}
      <Guide season={season} />
      <div className={filters}>
        <select aria-label={t.col.alliance} value={alliance} onChange={(e) => setAlliance(e.target.value)} className={control}>
          <option value="">{t.allAlliances}</option>
          {(scope === "nap" ? nap.map((a) => a.tag) : [...new Set(ours.map((g) => g.tag))].sort()).map((tag) => (
            <option key={tag}>{tag}</option>
          ))}
        </select>
        <select aria-label={r.badgeLabel} value={badge} onChange={(e) => setBadge(e.target.value as BadgeKey | "")} className={control}>
          <option value="">{r.allRated}</option>
          {BADGE_KEYS.map((key) => (
            <option key={key} value={key}>
              {t.badges[key].label} ({population.filter((g) => g.badges.includes(key)).length})
            </option>
          ))}
        </select>
        <input aria-label={t.searchLabel} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} className={`${control} col-span-2 sm:flex-1`} />
        <span className="col-span-2 text-xs text-muted">{r.shown(rows.length)}</span>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{r.noMatch}</p>
      ) : (
        <ol className="card overflow-hidden">
          {rows.map(({ g, position }) => (
            <Expandable
              key={`${season.season}-${g.id}`}
              summary={
                <>
                  <Place value={position} />
                  {/* Nobody off the board has a tier, and phones need the room for names. */}
                  {badge !== "missed" && <Gem color={g.rating === null ? undefined : tierOf(g.rating).color} label={g.rating === null ? r.notRated : t.tierNames[tierOf(g.rating).name]} />}
                  <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-2">
                    <span className="truncate font-semibold">
                      {g.name} <span className="font-normal text-muted">[{g.tag}]</span>
                    </span>
                    <Badges governor={g} />
                  </span>
                  {badge === "missed" ? (
                    <span className="shrink-0 text-right">
                      <span className="block text-base font-extrabold tabular-nums text-red">{g.scores.saved ?? "–"}</span>
                      <span className="block text-xs text-muted">
                        <span className="hidden sm:inline">{r.saved}</span>
                        {r.boards(g.side.length)}
                      </span>
                    </span>
                  ) : (
                    <span className="shrink-0 text-base font-extrabold tabular-nums text-champagne">{g.rating?.toFixed(1) ?? "–"}</span>
                  )}
                </>
              }
            >
              {() => (
                <>
                  <Facts governor={g} />
                  {g.points === null && <p className="text-sm text-red">{r.noRating}</p>}
                  <Scores governor={g} />
                  {g.points !== null && <Days governor={g} season={season} />}
                  <SideEvents governor={g} season={season} />
                  <History id={g.id} seasons={seasons} />
                </>
              )}
            </Expandable>
          ))}
        </ol>
      )}

        </>
      )}
    </div>
  );
}
