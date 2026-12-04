"use client";

import { WEIGHTS } from "@/lib/kvk/rules";
import type { Governor, Season } from "@/lib/kvk/types";
import { day, exact, short, stamp } from "@/lib/format";
import { BadgeIcon } from "./icons";
import { useT } from "./Language";
import { Bar } from "./ui";

export function Badges({ governor }: { governor: Governor }) {
  const t = useT();
  return (
    <span className="flex shrink-0 gap-1" role="img" aria-label={governor.badges.map((b) => t.badges[b].label).join(", ") || t.detail.noBadges}>
      {governor.badges.map((key) => (
        <BadgeIcon key={key} name={key} title={`${t.badges[key].label}: ${t.badges[key].why}`} />
      ))}
    </span>
  );
}

function Facts({ governor }: { governor: Governor }) {
  const t = useT();
  const d = t.detail;
  const facts = [
    governor.power ? d.power(short(governor.power)) : d.noPower,
    governor.townCenter ? d.townCenter(governor.townCenter) : null,
    governor.allianceRank ? d.allianceRank(governor.allianceRank) : null,
    governor.points !== null ? d.prepPoints(exact(governor.points)) : null,
    governor.points !== null ? d.boardRank(governor.rank) : null,
    governor.points !== null && governor.power > 0 ? d.perPower((governor.points / governor.power).toFixed(2)) : null,
  ].filter(Boolean);
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
      {facts.map((fact) => (
        <li key={fact}>{fact}</li>
      ))}
    </ul>
  );
}

export function Days({ governor, season }: { governor: Governor; season: Season }) {
  const t = useT();
  if (!governor.days.length) return <p className="text-xs text-muted">{t.detail.totalOnly}</p>;
  const best = Math.max(1, ...governor.days.map((d) => d.total ?? 0));
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-bold">
        {t.detail.dayByDay}
        {governor.daysGained !== null && t.detail.gainedOn(governor.daysGained, governor.days.length)}
      </h4>
      {governor.days.map((d, index) => (
        <div key={d.day} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-2 text-xs">
          <span className="text-muted" title={t.detail.captured(stamp(season.captures[index]?.capturedAt ?? d.day, t.locale))}>
            {t.dayN(index + 1)}
          </span>
          <Bar value={(100 * (d.total ?? 0)) / best} />
          <span className="text-right">
            {d.total === null ? (
              <span className="text-muted">{t.detail.below}</span>
            ) : (
              <>
                <b>{short(d.total)}</b> <span className="text-champagne">{d.gain === null ? t.detail.fresh : `+${short(d.gain) === "–" ? 0 : short(d.gain)}`}</span>
              </>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

export function SideEvents({ governor, season }: { governor: Governor; season: Season }) {
  const t = useT();
  if (!season.savingsKnown) return <p className="text-xs text-muted">{t.detail.noSideRecord}</p>;
  if (!governor.side.length) {
    return <p className="text-xs text-champagne">{t.detail.noSide(season.sideEvents)}</p>;
  }
  return (
    <div className="space-y-1">
      <h4 className="text-sm font-bold">
        {t.detail.sideTitle(governor.side.length, season.sideEvents)}
      </h4>
      <ul className="divide-y divide-line text-xs">
        {governor.side.map((r) => (
          <li key={`${r.event}-${r.start}`} className="flex gap-3 py-1">
            <span className="min-w-0 flex-1 truncate">{t.events[r.event] ?? r.event}</span>
            <span className="text-muted">{day(r.start, t.locale)}</span>
            <span className="w-10 text-right font-bold">#{r.rank}</span>
            <span className="w-16 text-right text-muted">{short(r.score)}</span>
            <span className="w-8 text-right text-red">−{r.deduction}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PARTS = ["points", "saved", "weight", "days"] as const;

export function Scores({ governor }: { governor: Governor }) {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {PARTS.map((key) => {
        // Off the board only "Saved" has evidence; the rest is unknown, not zero.
        const unlisted = governor.points === null && key !== "saved";
        const value = unlisted ? null : governor.scores[key];
        return (
          <div key={key} className="space-y-1">
            <div className="flex justify-between gap-2 text-xs font-bold">
              <span>{t.detail.parts[key].label}</span>
              <span>{value ?? "–"}</span>
            </div>
            <Bar value={value ?? 0} />
            <p className="text-xs text-muted">
              {unlisted ? t.detail.unlisted : value === null ? t.detail.noEvidence : t.detail.parts[key].help} {t.detail.weightOf(WEIGHTS[key])}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/** The same governor across the loaded seasons, with the change in prep points. */
export function History({ id, seasons }: { id: string; seasons: Season[] }) {
  const t = useT();
  const rows = seasons.map((s) => ({ s, g: s.governors.find((x) => x.id === id && x.own) }));
  return (
    <div className="space-y-1">
      <h4 className="text-sm font-bold">{t.detail.seasons}</h4>
      <ul className="divide-y divide-line text-xs">
        {rows.map(({ s, g }, index) => {
          const before = rows[index + 1]?.g?.points;
          const change = g?.points && before ? g.points - before : null;
          return (
            <li key={s.season} className="flex gap-3 py-1">
              <span className="min-w-0 flex-1">
                {t.detail.season(s.season)} <span className="text-muted">{t.detail.versus(s.opponent, s.complete)}</span>
              </span>
              <span className="text-muted">{g?.points ? t.detail.points(exact(g.points)) : t.detail.notOnBoard}</span>
              <span className={`w-16 text-right ${change === null ? "text-muted" : change >= 0 ? "text-champagne" : "text-red"}`}>
                {change === null ? "–" : `${change >= 0 ? "▲" : "▼"} ${short(Math.abs(change)) === "–" ? 0 : short(Math.abs(change))}`}
              </span>
              <span className="w-10 text-right font-bold">{g?.rating?.toFixed(1) ?? "–"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export { Facts };
