import { notFound } from "next/navigation";
import Ratings from "@/components/Ratings";
import { Notice } from "@/components/ui";
import { toId } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/server";
import { loadSeasons } from "@/lib/kvk/load";

/** A cold load makes a few dozen paced API calls. */
export const maxDuration = 60;

export default async function RatingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ kid: string }>;
  searchParams: Promise<{ show?: string; at?: string }>;
}) {
  const { show, at } = await searchParams;
  const kid = toId((await params).kid);
  if (!kid) notFound();
  const data = await loadSeasons(kid);
  const t = await getDictionary();
  if (!data.ok) return <Notice>{data.message}</Notice>;

  return (
    <div className="space-y-4">
      {data.problems.length > 0 && <Notice>{t.incomplete} {data.problems.slice(0, 3).join(". ")}</Notice>}
      <Ratings
        key={`${show ?? "all"}-${at ?? ""}`}
        offBoard={show === "offboard"}
        seasons={data.seasons}
        kid={kid}
        nap={data.alliances.nap.map((a) => ({ tag: a.tag, members: a.members }))}
        kingdomMembers={data.alliances.kingdomMembers}
      />
    </div>
  );
}
