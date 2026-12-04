"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Tabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-4">
      {tabs.map((tab) => {
        const on = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch={false}
            aria-current={on ? "page" : undefined}
            className={`-mb-px border-b-2 px-1 pb-1.5 font-display text-base font-bold sm:text-lg ${on ? "border-gold text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
