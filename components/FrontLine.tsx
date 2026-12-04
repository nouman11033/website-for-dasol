import { exact, percent, short } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import type { SeasonInfo } from "@/lib/kvk/types";

/** The race drawn as a battlefield: our maroon ground against theirs, split at a gold front line. */
export default function FrontLine({ season, kid, t }: { season: SeasonInfo; kid: number; t: Dictionary }) {
  const ours = season.ownTotal ?? 0;
  const theirs = season.opponentTotal ?? 0;
  const both = ours + theirs;
  const share = both ? (100 * ours) / both : 50;
  const lead = ours - theirs;
  const figure = "font-display text-[clamp(1.45rem,6vw,2.5rem)] font-extrabold leading-none tabular-nums";

  return (
    <section aria-label={t.race.label} className="space-y-2">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold text-muted">{t.race.ours(kid)}</h2>
          <p className={`${figure} text-ink`}>{exact(season.ownTotal)}</p>
        </div>
        <div className="min-w-0 text-right">
          <h2 className="text-xs font-semibold text-muted">{t.race.enemy(season.opponent)}</h2>
          <p className={`${figure} text-red`}>{exact(season.opponentTotal)}</p>
        </div>
      </div>

      <div className="relative flex h-8 overflow-hidden rounded-[4px] border border-line bg-[repeating-linear-gradient(135deg,#1d1d1d_0_10px,#131313_10px_20px)] sm:h-10">
        <div className="front relative bg-maroon" style={{ width: `${share}%` }}>
          <span aria-hidden className="absolute inset-y-0 -right-0.5 w-1 bg-gold" />
          <span className="absolute inset-y-0 left-2 flex items-center font-display text-base font-bold sm:text-xl">{percent(ours, both)}</span>
        </div>
        <span className="absolute inset-y-0 right-2 flex items-center font-display text-base font-bold text-red sm:text-xl">{percent(theirs, both)}</span>
      </div>

      {both > 0 && (
        <p className="text-sm">
          <strong className={lead >= 0 ? "text-gold" : "text-red"}>
            {lead >= 0 ? t.race.lead(short(lead)) : t.race.trail(short(-lead))}
          </strong>{" "}
          <span className="text-muted">{t.race.attackNote}</span>
        </p>
      )}
    </section>
  );
}
