import { notFound } from "next/navigation";
import OffBoardButton from "@/components/OffBoardButton";
import Tabs from "@/components/Tabs";
import { toId } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/server";

export default async function KingdomLayout({ children, params }: { children: React.ReactNode; params: Promise<{ kid: string }> }) {
  const kid = toId((await params).kid);
  if (!kid) notFound();
  const t = await getDictionary();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 border-b border-line">
        <h1 className="pb-1.5 font-display text-2xl font-black leading-none sm:text-3xl">{t.kingdom(kid)}</h1>
        <Tabs
          tabs={[
            { href: `/kingdom/${kid}/race`, label: t.tabRace },
            { href: `/kingdom/${kid}/ratings`, label: t.tabRatings },
            { href: `/kingdom/${kid}/scout`, label: t.tabScout },
          ]}
        />
      </div>
      {children}
      {/* Leaves room so the floating button never hides the last rows. */}
      <div aria-hidden className="h-16" />
      <OffBoardButton kid={kid} />
    </>
  );
}
