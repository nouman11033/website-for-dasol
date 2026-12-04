"use client";

import { useState } from "react";
import { percent, short } from "@/lib/format";
import { DEFAULT_FLAG_POWER, FLAG_POWER_OPTIONS, FLAGS, type FlagKey } from "@/lib/kvk/rules";
import { flagOf } from "@/lib/kvk/score";
import type { Governor, Season } from "@/lib/kvk/types";
import { control, filters, Segments } from "./Controls";
import Expandable from "./Expandable";
import { Facts, History, Scores, SideEvents } from "./GovernorDetail";
import { useT } from "./Language";
import { Figures, Fold, Table } from "./ui";

const ORDER = Object.keys(FLAGS) as FlagKey[];

interface Flagged {
  g: Governor;
  flag: FlagKey;
  /** Loaded seasons, this one included, in which the governor is flagged. */
  times: number;
}

/** NAP members rated Bronze or below, including those with no rating at all. */
export default function Defaulters({ season, seasons, nap }: { season: Season; seasons: Season[]; nap: { tag: string; members: number }[] }) {
  const [minPower, setMinPower] = useState(DEFAULT_FLAG_POWER);
  const [kind, setKind] = useState<FlagKey | "all">("all");
  const [alliance, setAlliance] = useState("");
  const [repeat, setRepeat] = useState(false);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<"" | "done" | "blocked">("");
  const [copiedCount, setCopiedCount] = useState(0);
  const t = useT();
  const f_ = t.flagView;

  const past = seasons.map((s) => new Map(s.governors.map((g) => [g.id, g])));
  const flagged: Flagged[] = season.governors
    .flatMap((g) => {
      const flag = flagOf(g, minPower);
      return flag ? [{ g, flag, times: past.filter((p) => flagOf(p.get(g.id), minPower)).length }] : [];
    })
    .sort((a, b) => ORDER.indexOf(a.flag) - ORDER.indexOf(b.flag) || b.times - a.times || b.g.power - a.g.power);

  const needle = query.trim().toLocaleLowerCase();
  const rows = flagged.filter(
    (f) =>
      (kind === "all" || f.flag === kind) &&
      (!alliance || f.g.tag === alliance) &&
      (!repeat || f.times === seasons.length) &&
      (!needle || f.g.name.toLocaleLowerCase().includes(needle)),
  );
  const count = (list: Flagged[], flag: FlagKey) => list.filter((f) => f.flag === flag).length;
  const idle = (list: Flagged[]) => list.filter((f) => f.flag !== "bronze").reduce((sum, f) => sum + f.g.power, 0);
  const members = nap.reduce((sum, a) => sum + a.members, 0);

  const tableRow = (key: string, label: string, list: Flagged[], size: number, strong = false) => ({
    key,
    strong,
    cells: [
      label,
      count(list, "spent"),
      count(list, "skipped"),
      count(list, "bronze"),
      list.length,
      percent(list.length, size),
      list.filter((f) => f.times === seasons.length).length,
      short(idle(list)),
    ],
  });

  async function copy() {
    const lines = rows.map((f) => `[${f.g.tag}] ${f.g.name} | ${f_.copyLine(t.flags[f.flag].label, short(f.g.power), f.times, seasons.length)}`);
    try {
      await navigator.clipboard.writeText([f_.heading(season.season, season.complete, rows.length), ...lines].join("\n"));
      setCopiedCount(rows.length);
      setCopied("done");
    } catch {
      setCopied("blocked");
    }
  }

  return (
    <div className="space-y-4">
      {!season.complete && <p className="text-sm text-gold">{f_.running}</p>}

      <label className="flex flex-wrap items-center gap-2 text-sm text-muted">
        {f_.expectFrom}
        <select value={minPower} onChange={(e) => setMinPower(Number(e.target.value))} className={control}>
          {FLAG_POWER_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p ? f_.power(short(p)) : f_.anyPower}
            </option>
          ))}
        </select>
      </label>

      <Figures
        columns="grid-cols-4"
        items={[
          { label: f_.flagged, value: flagged.length, note: f_.ofMembers(percent(flagged.length, members), members) },
          ...ORDER.map((key) => ({ label: t.col[key], note: t.flags[key].label, value: <span style={{ color: FLAGS[key].color }}>{count(flagged, key)}</span> })),
        ]}
      />

      <Table
        dense
        head={[t.col.alliance, t.col.spent, t.col.skipped, t.col.bronze, t.col.flagged]}
        rows={[
          ...nap.map((a) => tableRow(a.tag, a.tag, flagged.filter((f) => f.g.tag === a.tag), a.members)),
          tableRow("nap", `NAP ${nap.length}`, flagged, members, true),
        ].map((row) => ({ ...row, cells: row.cells.slice(0, 5) }))}
      />
      <Fold title={t.ratings.fullTable}>
        <Table
          dense
          head={[t.col.alliance, t.col.spentSkipped, t.col.skipped, t.col.bronze, t.col.flagged, t.col.ofMembers, t.col.everySeason, t.col.powerOff]}
          rows={[
            ...nap.map((a) => tableRow(a.tag, a.tag, flagged.filter((f) => f.g.tag === a.tag), a.members)),
            tableRow("nap", `NAP ${nap.length}`, flagged, members, true),
          ]}
        />
      </Fold>

      <Segments
        label={f_.flagLabel}
        value={kind}
        onChange={setKind}
        options={[{ value: "all" as const, label: f_.all }, ...ORDER.map((key) => ({ value: key, label: t.flags[key].label }))]}
      />
      <div className={filters}>
        <select aria-label={t.col.alliance} value={alliance} onChange={(e) => setAlliance(e.target.value)} className={control}>
          <option value="">{t.allAlliances}</option>
          {nap.map((a) => (
            <option key={a.tag}>{a.tag}</option>
          ))}
        </select>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} /> {f_.everySeason(seasons.length)}
        </label>
        <input aria-label={t.searchLabel} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} className={`${control} col-span-2 sm:flex-1`} />
        <button type="button" onClick={copy} disabled={!rows.length} className="rounded-[4px] bg-gold px-3 py-1.5 text-sm font-bold text-bg hover:bg-champagne disabled:opacity-40">
          {f_.copy}
        </button>
        <span className="text-xs text-muted" role="status">
          {copied === "done" ? f_.copied(copiedCount) : copied === "blocked" ? f_.blocked : t.ratings.shown(rows.length)}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{f_.nobody}</p>
      ) : (
        <ol className="card overflow-hidden">
          {rows.map(({ g, flag, times }, index) => (
            <Expandable
              key={`${season.season}-${g.id}`}
              summary={
                <>
                  <span className="w-6 shrink-0 text-center text-xs font-bold tabular-nums text-muted">{index + 1}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">
                      {g.name} <span className="font-normal text-muted">[{g.tag}]</span>
                    </span>
                    <span className="text-xs">
                      <span className="font-semibold" style={{ color: FLAGS[flag].color }}>⚑ {t.flags[flag].label}</span>
                      <span className="text-muted">, {f_.times(times, seasons.length)}{g.side.length ? `, ${f_.sideBoards(g.side.length)}` : ""}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-sm">
                    <span className="block font-bold">{short(g.power)}</span>
                    <span className="text-xs text-muted">{g.rating === null ? f_.unrated : f_.ratedAt(g.rating.toFixed(1))}</span>
                  </span>
                </>
              }
            >
              {() => (
                <>
                  <p className="text-sm" style={{ color: FLAGS[flag].color }}>{t.flags[flag].why}.</p>
                  <Facts governor={g} />
                  <Scores governor={g} />
                  <SideEvents governor={g} season={season} />
                  <History id={g.id} seasons={seasons} />
                </>
              )}
            </Expandable>
          ))}
        </ol>
      )}
      <p className="text-xs text-muted">{f_.note}</p>
    </div>
  );
}
