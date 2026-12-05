"use client";

import { usePathname, useRouter } from "next/navigation";
import { useT } from "./Language";

/** Floating shortcut: opens the Ratings governor list filtered to "Off the prep board". */
export default function OffBoardButton({ kid }: { kid: number }) {
  const router = useRouter();
  const t = useT();
  const pathname = usePathname();
  // On the scouting page it would sit on top of the target buttons.
  if (pathname.endsWith("/scout")) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-end px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
      <button
        type="button"
        // The timestamp makes every press apply the filter afresh, even from the Ratings page.
        onClick={() => router.push(`/kingdom/${kid}/ratings?show=offboard&at=${Date.now()}`)}
        className="pointer-events-auto max-w-[17rem] rounded-[6px] border border-gold bg-maroon px-3 py-1.5 text-left text-xs font-bold leading-snug text-ink shadow-[0_8px_20px_rgb(0_0_0/0.8)] sm:max-w-xs sm:text-sm hover:bg-wine active:translate-y-px"
      >
        {t.offBoardButton}
      </button>
    </div>
  );
}
