import type { Metadata } from "next";
import Link from "next/link";
import { Crest } from "@/components/icons";
import { LanguageProvider, LanguageSwitch } from "@/components/Language";
import { dictionary } from "@/lib/i18n";
import { getDictionary, getLang } from "@/lib/i18n/server";
import "@fontsource-variable/big-shoulders-display";
import "@fontsource-variable/source-sans-3";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  // Crawlers would spend the daily API budget, so keep them out.
  return { title: t.appName, description: t.description, robots: { index: false, follow: false } };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const t = dictionary(lang);
  return (
    <html lang={lang}>
      <body className="min-h-screen antialiased">
        <LanguageProvider lang={lang}>
          <header className="border-b-2 border-maroon bg-bg">
            <div className="mx-auto flex max-w-4xl items-center gap-2 px-3 py-2">
              <Crest className="size-5" />
              <Link href="/" className="mr-auto truncate font-display text-lg font-bold">
                {t.appName}
              </Link>
              <LanguageSwitch />
            </div>
          </header>
          <main className="mx-auto max-w-4xl space-y-3 px-3 py-3 sm:py-4">{children}</main>
          <footer className="mx-auto max-w-4xl border-t border-line px-3 py-4 text-xs text-muted">{t.footer}</footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
