"use client";

import { useState } from "react";

/** A list row that opens to show a governor's detail. Detail is built only when open. */
export default function Expandable({ summary, children }: { summary: React.ReactNode; children: () => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`border-b border-line last:border-0 ${open ? "bg-raised" : ""}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center gap-2 border-l-2 px-1.5 py-1.5 text-left text-sm hover:bg-raised sm:gap-3 sm:px-2.5 ${open ? "border-gold" : "border-transparent"}`}
      >
        {summary}
        <svg viewBox="0 0 24 24" aria-hidden className={`size-3.5 shrink-0 text-muted transition-transform ${open ? "rotate-180 text-gold" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && <div className="space-y-4 border-t border-line bg-bg px-3 py-3 sm:px-5">{children()}</div>}
    </li>
  );
}
