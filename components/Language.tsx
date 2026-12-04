"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext } from "react";
import { dictionary, LANG_COOKIE, LANGUAGES, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("en");

export function LanguageProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useT = () => dictionary(useContext(LangContext));

const remember = (lang: Lang) => {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
};

/** Remembers the choice in a cookie and redraws the page in that language. */
export function LanguageSwitch() {
  const lang = useContext(LangContext);
  const t = useT();
  const router = useRouter();

  function choose(next: Lang) {
    remember(next);
    router.refresh();
  }

  return (
    <div role="group" aria-label={t.languageLabel} className="flex shrink-0 overflow-hidden rounded-[4px] border border-line">
      {LANGUAGES.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.value}
          aria-pressed={lang === l.value}
          onClick={() => choose(l.value)}
          className={`px-2 py-1 text-xs font-semibold ${lang === l.value ? "bg-maroon text-ink shadow-[inset_0_-3px_0_var(--color-gold)]" : "text-muted hover:bg-raised hover:text-ink"}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
