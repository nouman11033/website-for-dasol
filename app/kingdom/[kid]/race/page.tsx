import { notFound } from "next/navigation";
import RaceList from "@/components/RaceList";
import FrontLine from "@/components/FrontLine";
import { Notice, Table, Title } from "@/components/ui";
import { day, percent, short, stamp, toId } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/server";
import { loadSeasons } from "@/lib/kvk/load";
import { benchmark } from "@/lib/kvk/score";

/** A cold load makes a few dozen paced API calls. */
export const maxDuration = 60;

export default async function Race({ params }: { params: Promise<{ kid: string }> }) {
  const kid = toId((await params).kid);
  if (!kid) notFound();
  // The race needs the current season only; it still reads the one before for savings.
  const data = await loadSeasons(kid, 1);
  if (!data.ok) return <Notice>{data.message}</Notice>;
  const t = await getDictionary();
  const season = data.seasons[0];
  const { nap } = data.alliances;
  const { ownTotal } = season;

  const ours = season.governors.filter((g) => g.own && g.points !== null);
  const theirs = season.governors.filter((g) => !g.own && g.points !== null);
  const napGovernors = season.governors.filter((g) => g.nap);
  const napMembers = nap.reduce((sum, a) => sum + a.members, 0);
  const groups = [
    ...nap.map((a) => benchmark(a.tag, a.tag, napGovernors.filter((g) => g.tag === a.tag), a.members)),
    benchmark("nap", `NAP ${nap.length}`, napGovernors, napMembers),
  ];

  const listed = (own: boolean | "nap", index: number) =>
    season.governors.filter((g) => (own === "nap" ? g.nap : g.own === own)).reduce((sum, g) => sum + (g.days[index]?.total ?? 0), 0);

  return (
    <div className="space-y-4">
      {data.problems.length > 0 && <Notice>{t.incomplete} {data.problems.slice(0, 3).join(". ")}</Notice>}

      <p className="text-sm">
        <strong>{t.race.seasonLine(season.season, season.complete, season.day, season.daysTotal)}</strong>{" "}
        <span className="text-muted">{t.race.battleLine(day(season.prepEnd, t.locale), stamp(season.observedAt, t.locale))}</span>
      </p>

      <FrontLine season={season} kid={kid} t={t} />

      <Title>{t.race.napTitle(nap.length)}</Title>
      <Table
        head={[t.col.alliance, t.col.prepPoints, t.col.share, t.col.onBoard, t.col.perListed, t.col.showedUp, t.col.savings]}
        rows={groups.map((g) => ({
          key: g.key,
          strong: g.key === "nap",
          cells: [g.label, g.points ? short(g.points) : "0", percent(g.points, ownTotal ?? 0), `${g.onBoard}/${g.members}`, short(g.onBoard ? Math.round(g.points / g.onBoard) : 0), g.days ?? "–", g.saved ?? "–"],
        }))}
      />
      <p className="text-sm text-muted">{t.race.boardNote(ours.length, theirs.length)}</p>

      {season.captures.length > 0 && (
        <>
          <Title>{t.race.dayTitle}</Title>
          <Table
            head={[t.col.day, `NAP ${nap.length}`, `K${kid}`, `K${season.opponent}`, t.col.ourShare, t.col.readAt]}
            rows={season.captures.map((c, i) => ({
              key: String(c.day),
              cells: [t.dayN(i + 1), short(listed("nap", i)), short(listed(true, i)), short(listed(false, i)), percent(listed(true, i), listed(true, i) + listed(false, i)), stamp(c.capturedAt, t.locale)],
            }))}
          />
          <p className="text-sm text-muted">{t.race.runningNote}</p>

          <Title>{t.race.allianceDays(nap.length)}</Title>
          <Table
            head={[t.col.alliance, ...season.captures.map((_, i) => t.dayN(i + 1))]}
            rows={nap.map((a) => ({
              key: a.tag,
              cells: [
                a.tag,
                ...season.captures.map((_, i) => {
                  const total = napGovernors.filter((g) => g.tag === a.tag).reduce((sum, g) => sum + (g.days[i]?.total ?? 0), 0);
                  return total ? short(total) : "0";
                }),
              ],
            }))}
          />
          <Title>{t.race.gainers}</Title>
          <Table
            stacked
            head={[t.col.day, t.col.first, t.col.second, t.col.third]}
            rows={season.captures.map((c, i) => {
              const best = napGovernors
                .filter((g) => (g.days[i]?.gain ?? 0) > 0)
                .sort((x, y) => y.days[i].gain! - x.days[i].gain!)
                .slice(0, 3);
              return {
                key: String(c.day),
                cells: [
                  t.dayN(i + 1),
                  ...[0, 1, 2].map((place) => (best[place] ? `${best[place].name} [${best[place].tag}] +${short(best[place].days[i].gain)}` : "–")),
                ],
              };
            })}
          />
        </>
      )}

      <Title>{t.race.personal}</Title>
      <RaceList season={season} kid={kid} napTags={nap.map((a) => a.tag)} />
    </div>
  );
}
