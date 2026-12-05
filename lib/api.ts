import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { Alliance, Calendar, EventDetail, Kingdom, KingdomEvents, Leaderboard, MapData, Matchups, Player } from "./types";

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

const TIMEOUT_MS = 20_000;
/** The plan allows 5 requests/second and 50/minute; keep starts 220 ms apart. */
const SPACING_MS = 220;
const MAX_RETRY_WAIT_S = 5;

let nextSlot = 0;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForSlot() {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + SPACING_MS;
  if (slot > now) await sleep(slot - now);
}

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const MESSAGES: Record<number, string> = {
  401: "The API token was rejected. Check JEABSLIST_API_TOKEN.",
  402: "This needs a higher jeabslist plan, or the subscription has lapsed.",
  403: "jeabslist refused the request.",
  404: "jeabslist has no record of this.",
  429: "The jeabslist rate limit was reached. Try again later.",
  503: "jeabslist is busy. Try again in a few seconds.",
};

async function request(path: string, attempt = 1): Promise<Result<unknown>> {
  const token = process.env.JEABSLIST_API_TOKEN?.trim();
  if (!token) {
    throw new ApiError(0, "JEABSLIST_API_TOKEN is not set on the server.");
  }
  const base = process.env.JEABSLIST_API_BASE_URL?.trim() || "https://jeabslist.com";

  await waitForSlot();
  let response: Response;
  try {
    response = await fetch(`${base}/api/v1${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "User-Agent": "kingshot-leaderboard/0.1",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, "Could not reach jeabslist.");
  }

  if (response.ok) {
    return { ok: true, data: await response.json() };
  }

  const { status } = response;
  const message = MESSAGES[status] ?? `jeabslist answered with status ${status}.`;
  const retryAfter = Number(response.headers.get("Retry-After") ?? 1);
  if ((status === 429 || status === 503) && attempt === 1 && retryAfter <= MAX_RETRY_WAIT_S) {
    await sleep(retryAfter * 1000);
    return request(path, 2);
  }
  // 402 and 404 will not change on a retry, so they are cached like answers.
  if (status === 402 || status === 404) return { ok: false, status, message };
  throw new ApiError(status, message);
}

/**
 * Every page read goes through here. The plan has a daily request budget, so
 * answers are cached across visitors; temporary failures are never cached.
 */
function cachedGet<T>(path: string, seconds: number): Promise<Result<T>> {
  const load = unstable_cache(() => request(path), ["jeabslist", path], {
    revalidate: seconds,
  });
  return load().catch((error: unknown): Result<unknown> => {
    if (error instanceof ApiError) {
      return { ok: false, status: error.status, message: error.message };
    }
    throw error;
  }) as Promise<Result<T>>;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
/** For results that are over and will not change. */
const SETTLED = 7 * 24 * HOUR;

export const getKingdom = cache((kid: number) =>
  cachedGet<Kingdom>(`/kingdoms/${kid}`, HOUR),
);

export const getAlliance = cache((aid: number, kid: number) =>
  cachedGet<Alliance>(`/alliances/${aid}?kid=${kid}`, HOUR),
);

export const getMatchups = cache((kid: number, season?: number) =>
  cachedGet<Matchups>(
    `/kvk/matchups?kid=${kid}${season ? `&season=${season}` : ""}`,
    season ? SETTLED : 20 * MINUTE,
  ),
);

export const getCalendar = cache((kid: number, from: number) =>
  cachedGet<Calendar>(`/kingdoms/${kid}/calendar?from=${from}`, 6 * HOUR),
);

export const getEvent = cache((kid: number, eventId: number, start: number, over: boolean) =>
  cachedGet<EventDetail>(`/kingdoms/${kid}/events/${eventId}?start=${start}`, over ? SETTLED : 30 * MINUTE),
);

export const getEvents = cache((kid: number) => cachedGet<KingdomEvents>(`/kingdoms/${kid}/events`, 30 * MINUTE));

/** One request per governor, so only fetched when asked for. The game refreshes these six-hourly. */
export const getPlayer = cache((id: string) => cachedGet<Player>(`/players/${id}`, 6 * HOUR));

/* The routes below need Jeabs Plus+ Premium. */

/** Stored positions for one alliance. Reading them never spends a map scan. */
export const getAllianceMap = cache((kid: number, aid: number) =>
  cachedGet<MapData>(`/kingdoms/${kid}/map?alliance_id=${aid}&limit=5000&cached=1`, 5 * MINUTE),
);

/** Mystic Trial top 100 in one request (board 20). */
export const getMysticBoard = cache((kid: number) => cachedGet<Leaderboard>(`/kingdoms/${kid}/leaderboards/20`, HOUR));

/** A fresh scan of the square around a tile. Counts against 6 an hour and 40 a day, so it is never automatic. */
export async function scanSquare(kid: number, x: number, y: number): Promise<Result<MapData>> {
  try {
    return (await request(`/kingdoms/${kid}/map?x=${x}&y=${y}&r=30&refresh=1&limit=2000`)) as Result<MapData>;
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, status: error.status, message: error.message };
    throw error;
  }
}
