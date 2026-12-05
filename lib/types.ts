/** Response shapes from the jeabslist public API v1 (the fields this app reads). */

export interface AllianceRef {
  id: number;
  abbr: string;
  name: string;
}

export interface Kingdom {
  kid: number;
  tracked_players: number;
  alliances?: (AllianceRef & { power: number; member_count: number })[];
  stats?: { key: string; label: string; total: number; rank: number; out_of: number; provisional?: boolean }[];
  grade?: string;
  grade_score?: number;
}

export interface AllianceMember {
  /** Governor ID. Empty when the member is not yet linked to a tracked player. */
  id: string;
  name: string;
  power: number;
  town_hall_level: number;
  rank: number;
}

export interface Alliance extends AllianceRef {
  kingdom: number;
  /** The live API sends 0 for level and member_max, and "" for leader, when unknown. */
  level: number;
  power: number;
  kills: number;
  member_count: number;
  member_max: number;
  leader: string;
  members?: AllianceMember[];
  updated_at: string;
}

export interface BoardEntry {
  rank: number;
  uid: number;
  player_id?: string;
  name?: string;
  alliance?: string;
  kingdom_id: number;
  score: number;
}

export interface BoardSnapshot {
  day: number;
  captured_at: number;
  final: boolean;
  count: number;
  entries?: BoardEntry[];
}

export interface EventSummary {
  id: number;
  name?: string;
  start_ts: number;
  end_ts: number;
  status: string;
  board?: BoardSnapshot | null;
}

export interface EventDetail {
  kid: number;
  event: Omit<EventSummary, "board">;
  snapshots?: BoardSnapshot[];
}

export interface Matchups {
  season: number;
  seasons?: number[];
  matchups?: {
    kingdoms: number[];
    stage_ts: number[];
    battle_ts: number;
    observed_at: number;
    /** Present on the live API: both kingdoms' exact prep totals. */
    prep?: {
      points?: Record<string, number>;
      day?: number;
      days_total?: number;
      complete?: boolean;
      start: number;
      end: number;
      observed_at: number;
    };
  }[];
}

export interface Calendar {
  history_from?: number;
  activities?: { id: number; name?: string; begin_ts: number; end_ts: number; board?: boolean }[];
}

export interface Player {
  id: string;
  kills: number;
  vip: number;
  mystic_trial_score: number;
  updated_at: string;
}

export interface KingdomEvents {
  kid: number;
  events?: {
    id: number;
    name?: string;
    start_ts: number;
    status: string;
    board?: { entries?: BoardEntry[] } | null;
  }[];
}

export interface MapEntity {
  type: string;
  x: number;
  y: number;
  seen_at: string;
  player_id?: string;
  alliance_id?: number;
}

export interface MapData {
  observed_at: string | null;
  refresh?: string;
  scan_quota?: { limit_day: number; remaining_day: number; limit_hour: number; remaining_hour: number };
  entities?: MapEntity[];
}

export interface Leaderboard {
  entries?: { player_id?: string; score: number }[];
}
