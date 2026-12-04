import { en, type Dictionary } from "./en";
import { ko } from "./ko";

export type Lang = "en" | "ko";
export type { Dictionary };

export const LANG_COOKIE = "lang";
export const LANGUAGES: { value: Lang; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ko", label: "한국어" },
];

export const toLang = (value: string | undefined): Lang => (value === "ko" ? "ko" : "en");
export const dictionary = (lang: Lang): Dictionary => (lang === "ko" ? ko : en);
