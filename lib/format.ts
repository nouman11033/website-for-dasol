const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-US");
/** The API uses 0 for "not enriched yet", so 0 is shown as unknown. */
export const short = (n: number | null | undefined) => (n ? compact.format(n) : "–");
export const exact = (n: number | null | undefined) => (n === null || n === undefined ? "–" : full.format(n));
export const day = (unix: number, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }).format(unix * 1000);
export const stamp = (unix: number, locale: string) =>
  `${new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }).format(unix * 1000)} UTC`;
export const percent = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : "–");

/** Route params are untrusted: only digits ever reach the API path. */
export const toId = (value: string | undefined) => (value && /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null);
