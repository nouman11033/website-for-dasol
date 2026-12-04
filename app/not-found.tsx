"use client";

import Link from "next/link";
import { useT } from "@/components/Language";

export default function NotFound() {
  const t = useT();
  return (
    <div className="space-y-2 py-10 text-center">
      <h1 className="text-2xl font-bold">{t.notFound}</h1>
      <Link href="/" className="text-gold underline">
        {t.backToRace}
      </Link>
    </div>
  );
}
