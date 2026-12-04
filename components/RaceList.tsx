"use client";

import { useState } from "react";
import { exact, short } from "@/lib/format";
import type { Season } from "@/lib/kvk/types";
import { control, filters, Segments } from "./Controls";
import Expandable from "./Expandable";
import { Badges, Days, Facts, SideEvents } from "./GovernorDetail";
import { useT } from "./Language";
import { Place } from "./ui";

/** Prep board, by total or by what was gained on one day. Every row opens. */
export default function RaceList({ season, kid, napTags }: { season: Season; kid: number; napTags: string[] }) {
  const [who, setWho] = useState("nap");
  const [view, setView] = useState(0);
  const [query, setQuery] = useState("");
  const t = useT();

  const value = (g: Season["governors"][number]) => (view ? (g.days[view - 1]?.gain ?? null) : g.points);
  const needle = query.trim().toLocaleLowerCase();
  const rows = season.governors
    .filter((g) =>
      who === "nap" ? g.nap : who === "own" ? g.own : who === "other" ? !g.own : who === "all" ? true : g.own && g.tag === who,
    )
    .filter((g) => (value(g) ?? 0) > 0)
    .sort((a, b) => value(b)! - value(a)!)
    .map((g, index) => ({ g, position: index + 1 }))
    .filter(({ g }) => !needle || g.name.toLocaleLowerCase().includes(needle));

  return (
    <div className="space-y-3">
      <Segments
        label={t.race.pointsShown}
        value={view}
        onChange={setView}
        options={[{ value: 0, label: t.race.total }, ...season.captures.map((_, i) => ({ value: i + 1, label: t.dayN(i + 1) }))]}
      />
      <div className={filters}>
        <select aria-label={t.race.who} value={who} onChange={(e) => setWho(e.target.value)} className={control}>
          <option value="nap">NAP {napTags.length}</option>
          <option value="own">{t.race.allOf(kid)}</option>
          <option value="other">{t.race.opponent}</option>
          <option value="all">{t.race.both}</option>
          {napTags.map((tag) => (
            <option key={tag} value={tag}>
              [{tag}]
            </option>
          ))}
        </select>
        <input aria-label={t.searchLabel} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} className={`${control} sm:flex-1`} />
        <span className="col-span-2 text-xs text-muted">{t.race.listed(rows.length)}</span>
      </div>
      {view > 0 && <p className="text-xs text-muted">{t.race.gainNote}</p>}
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{t.race.nobody}</p>
      ) : (
        <ol className="card overflow-hidden">
          {rows.map(({ g, position }) => (
            <Expandable
              key={g.id}
              summary={
                <>
                  <Place value={position} />
                  <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-2">
                    <span className="truncate font-semibold">
                      <span className="font-normal text-muted">[{g.tag}]</span> {g.name}
                    </span>
                    <Badges governor={g} />
                  </span>
                  <span className={`shrink-0 rounded-[3px] border px-1.5 text-xs font-bold ${g.own ? "hidden border-gold/50 bg-gold/10 text-champagne sm:inline" : "border-red/50 bg-red/10 text-red"}`}>
                    {g.own ? `K${kid}` : `K${season.opponent}`}
                  </span>
                  <span className="shrink-0 text-right font-bold tabular-nums">
                    <span className="hidden sm:inline">{exact(value(g))}</span>
                    <span className="sm:hidden">{short(value(g))}</span>
                  </span>
                </>
              }
            >
              {() => (
                <>
                  <Facts governor={g} />
                  <Days governor={g} season={season} />
                  {g.own && <SideEvents governor={g} season={season} />}
                </>
              )}
            </Expandable>
          ))}
        </ol>
      )}
    </div>
  );
}
