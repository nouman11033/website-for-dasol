import { notFound } from "next/navigation";
import ScoutList from "@/components/ScoutList";
import { Notice, Title } from "@/components/ui";
import { toId } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/server";
import { loadTargets } from "@/lib/scout/load";

/** A cold load, or a full page of look-ups, is a few dozen paced API calls. */
export const maxDuration = 60;

export default async function Scout({ params }: { params: Promise<{ kid: string }> }) {
  const kid = toId((await params).kid);
  if (!kid) notFound();
  const data = await loadTargets(kid);
  if (!data.ok) return <Notice>{data.message}</Notice>;
  const t = await getDictionary();

  return (
    <div className="space-y-3">
      <Title>{t.scout.title(data.opponent)}</Title>
      <p className="text-xs text-muted">
        {t.scout.coverage(data.targets.length, data.alliances.length)} {t.scout.limits}
      </p>
      {data.problems.length > 0 && (
        <Notice>
          {t.incomplete} {data.problems.slice(0, 3).join(". ")}
        </Notice>
      )}
      <ScoutList kid={kid} opponent={data.opponent} alliances={data.alliances} targets={data.targets} structures={data.structures} />
    </div>
  );
}
