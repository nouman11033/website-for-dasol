"use client";

import { useSyncExternalStore } from "react";

/**
 * The data has no shield information at all, so scouts record what they see in
 * the game. Marks stay in this browser and lapse, because shields run out.
 */
export const SHIELD_MARK_HOURS = 8;

export type Shield = "shielded" | "open";
export interface Mark {
  state: Shield;
  /** Milliseconds since 1970. */
  at: number;
}
export type Marks = Record<string, Mark>;

const KEY = "scout-shields";
const NONE: Marks = {};
const listeners = new Set<() => void>();
let cached: Marks | null = null;

function read(): Marks {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Marks;
    const oldest = Date.now() - SHIELD_MARK_HOURS * 3_600_000;
    return Object.fromEntries(Object.entries(saved).filter(([, mark]) => mark.at > oldest));
  } catch {
    return {};
  }
}

function changed() {
  cached = null;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", changed);
  // Lapsed marks drop off an open page too.
  const timer = setInterval(changed, 60_000);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", changed);
    clearInterval(timer);
  };
}

const snapshot = () => (cached ??= read());

function save(marks: Marks) {
  try {
    localStorage.setItem(KEY, JSON.stringify(marks));
  } catch {
    // Private windows can refuse storage; the mark is simply not kept.
  }
  changed();
}

/** Sets a mark, or clears it when the same one is pressed again. */
export function toggleShield(id: string, state: Shield) {
  const marks = { ...read() };
  if (marks[id]?.state === state) delete marks[id];
  else marks[id] = { state, at: Date.now() };
  save(marks);
}

export const clearShields = () => save({});

export const useShields = () => useSyncExternalStore(subscribe, snapshot, () => NONE);
