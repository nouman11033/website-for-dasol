"use client";

import { exact, short } from "@/lib/format";
import { BADGE_KEYS, DEDUCTIONS, FLAGS, TIERS, WEIGHTS, type FlagKey } from "@/lib/kvk/rules";
import type { Season } from "@/lib/kvk/types";
import { BadgeIcon, Gem } from "./icons";
import { useT } from "./Language";

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="font-display text-base font-bold">{title}</h4>
      {children}
    </section>
  );
}

function Terms({ rows }: { rows: { key: string; name: React.ReactNode; meaning: React.ReactNode }[] }) {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.map((row) => (
        <div key={row.key} className="grid gap-x-4 py-1.5 sm:grid-cols-[12rem_1fr]">
          <dt className="flex items-center gap-2 font-bold">{row.name}</dt>
          <dd className="text-muted">{row.meaning}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Every term on the page in plain words. Numbers come from the rules, so they stay true. */
export default function Guide({ season }: { season: Season }) {
  const t = useT();
  const g_ = t.guide;
  const boardScores = season.governors.flatMap((g) => (g.points === null ? [] : [g.points]));
  const lowest = boardScores.length ? Math.min(...boardScores) : null;
  const rankRange = (index: number) => {
    const from = index ? DEDUCTIONS[index - 1].upToRank + 1 : 1;
    const to = DEDUCTIONS[index].upToRank;
    return Number.isFinite(to) ? g_.placeRange(from, to) : g_.placeFrom(from);
  };

  return (
    <details className="card">
      <summary className="cursor-pointer px-3 py-2 text-sm font-bold text-gold">{g_.open}</summary>
      <div className="space-y-4 border-t border-line p-3 text-sm">
        <Part title={g_.boardTitle}>
          <p className="font-bold">{g_.boardIs}</p>
          <p className="text-muted">
            {g_.offBoard}
            {lowest !== null && ` ${g_.lowest(season.season, exact(lowest), short(lowest))}`}
          </p>
        </Part>

        <Part title={g_.scoresTitle}>
          <Terms
            rows={(["points", "saved", "weight", "days"] as const).map((key) => ({
              key,
              name: `${t.detail.parts[key].label} (${WEIGHTS[key]}%)`,
              meaning: g_.scores[key],
            }))}
          />
          <p className="text-muted">{g_.ratingNote}</p>
        </Part>

        <Part title={g_.savedTitle}>
          <Terms rows={DEDUCTIONS.map((d, index) => ({ key: String(index), name: rankRange(index), meaning: g_.lose(d.points) }))} />
          <p className="text-muted">{g_.example(DEDUCTIONS[0].points, DEDUCTIONS[1].points)}</p>
        </Part>

        <Part title={g_.badgesTitle}>
          <Terms
            rows={BADGE_KEYS.map((key) => ({
              key,
              name: (
                <>
                  <BadgeIcon name={key} /> {t.badges[key].label}
                </>
              ),
              meaning: `${t.badges[key].why}.`,
            }))}
          />
        </Part>

        <Part title={g_.groupTitle}>
          <Terms rows={g_.group.map(([name, meaning]) => ({ key: name, name, meaning }))} />
        </Part>

        <Part title={g_.tiersTitle}>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {TIERS.map((tier) => (
              <li key={tier.name} className="flex items-center gap-1.5">
                <Gem color={tier.color} label="" /> {t.tierNames[tier.name]}{" "}
                <span className="text-muted">{tier.from ? g_.andUp(tier.from) : g_.under(TIERS[TIERS.length - 2].from)}</span>
              </li>
            ))}
          </ul>
          <Terms
            rows={(Object.keys(FLAGS) as FlagKey[]).map((key) => ({
              key,
              name: <span style={{ color: FLAGS[key].color }}>⚑ {t.flags[key].label}</span>,
              meaning: `${t.flags[key].why}.`,
            }))}
          />
        </Part>

        <p className="border-l-4 border-red bg-wine p-3">{g_.caveat}</p>
      </div>
    </details>
  );
}
