export interface Target {
  id: string;
  name: string;
  tag: string;
  power: number;
  townCenter: number;
  allianceRank: number;
  /** Cumulative KvK prep points; null when below the top-200 board. */
  prep: number | null;
  events: { name: string; rank: number; score: number; start: number }[];
  /** From the Mystic top 100; others are unknown until checked. */
  mystic: number | null;
  city: City | null;
}

export interface City {
  x: number;
  y: number;
  /** Unix seconds of the scan that saw it. */
  seen: number;
}

export interface Structures {
  halls: { x: number; y: number; tag: string }[];
  flags: { x: number; y: number; tag: string }[];
}

export interface ScanResult {
  status: string;
  cities: Record<string, City>;
  scansLeft: number | null;
}

export interface Profile {
  mystic: number | null;
  kills: number | null;
  vip: number | null;
  updatedAt: string;
}

/** Governors checked per press, which is also the list's page size. */
export const PAGE_SIZE = 25;
