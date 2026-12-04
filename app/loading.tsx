"use client";

import { useT } from "@/components/Language";

export default function Loading() {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-3 py-14 text-muted">
      <span className="size-8 animate-spin rounded-full border-2 border-line border-t-gold" />
      <p className="text-sm">{t.loading}</p>
    </div>
  );
}
