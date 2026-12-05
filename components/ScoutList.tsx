"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { rescanCity, scoutProfiles } from "@/app/kingdom/[kid]/scout/actions";
import { day, exact, short, stamp } from "@/lib/format";
import { clampView, inView, toScreen, type View } from "@/lib/scout/geometry";
import { clearShields, SHIELD_MARK_HOURS, toggleShield, useShields, type Shield } from "@/lib/scout/shields";
import { PAGE_SIZE, type City, type Profile, type Structures, type Target } from "@/lib/scout/types";
import { control, filters, Segments } from "./Controls";
import Expandable from "./Expandable";
import { useT } from "./Language";
import ScoutMap from "./ScoutMap";

type Direction = "min" | "max";
type SortKey = "power" | "mystic" | "townCenter" | "prep";
type ShieldFilter = "any" | Shield;

const POWER_STEP = 5_000_000;
const CENTER_FLOORS = [45, 40, 35, 30, 25];
/** How often an open page asks for newer positions. Matches the server cache. */
const REFRESH_MS = 5 * 60 * 1000;
const CLOSE_UP = 260;
const XY = /^\s*(\d{1,4})\s*[:, ]\s*(\d{1,4})\s*$/;
const MYSTIC_STEP = 25;
const button = "rounded-[4px] border border-line bg-panel px-3 py-1.5 text-sm font-semibold hover:border-gold disabled:opacity-40";
const primary = "rounded-[4px] bg-gold px-3 py-1.5 text-sm font-bold text-bg hover:bg-champagne disabled:opacity-40";

/** A slider at zero means "Any"; the switch picks whether the value is a floor or a ceiling. */
function Range({
  label,
  value,
  max,
  step,
  direction,
  onValue,
  onDirection,
}: {
  label: string;
  value: number;
  max: number;
  step: number;
  direction: Direction;
  onValue: (n: number) => void;
  onDirection: (d: Direction) => void;
}) {
  const t = useT();
  return (
    <div className="grid grid-cols-[6.5rem_1fr_3.5rem_auto] items-center gap-2">
      <span className="truncate text-sm font-semibold">{label}</span>
      <input type="range" aria-label={label} min={0} max={max} step={step} value={value} onChange={(e) => onValue(Number(e.target.value))} className="w-full min-w-0" />
      <span className="text-right text-sm font-bold tabular-nums">{value ? short(value) : t.scout.any}</span>
      <div className="flex overflow-hidden rounded-[4px] border border-line">
        {(["min", "max"] as const).map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={direction === d}
            aria-label={`${label}: ${d === "min" ? t.scout.atLeast : t.scout.atMost}`}
            onClick={() => onDirection(d)}
            className={`w-8 py-1 text-sm font-bold ${direction === d ? "bg-maroon text-ink" : "bg-panel text-muted"}`}
          >
            {d === "min" ? "≥" : "≤"}
          </button>
        ))}
      </div>
    </div>
  );
}

const within = (value: number, limit: number, direction: Direction) => !limit || (direction === "min" ? value >= limit : value <= limit);

export default function ScoutList({
  kid,
  opponent,
  alliances,
  targets,
  structures,
}: {
  kid: number;
  opponent: number;
  alliances: string[];
  targets: Target[];
  structures: Structures;
}) {
  const t = useT();
  const s = t.scout;
  const [alliance, setAlliance] = useState("");
  const [power, setPower] = useState(0);
  const [powerDirection, setPowerDirection] = useState<Direction>("max");
  const [mystic, setMystic] = useState(0);
  const [mysticDirection, setMysticDirection] = useState<Direction>("max");
  const [unknown, setUnknown] = useState(true);
  const [center, setCenter] = useState(0);
  const [shield, setShield] = useState<ShieldFilter>("any");
  const [unmarked, setUnmarked] = useState(false);
  const marks = useShields();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("power");
  const [descending, setDescending] = useState(true);
  const [page, setPage] = useState(0);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [failed, setFailed] = useState(0);
  const [copied, setCopied] = useState("");
  const [pending, startTransition] = useTransition();
  const [layout, setLayout] = useState<"map" | "list">("map");
  const [view, setView] = useState<View>({ cx: 1200, cy: 1200, size: 1500 });
  const [onlyInView, setOnlyInView] = useState(false);
  const [selected, setSelected] = useState("");
  const [rescanned, setRescanned] = useState<Record<string, City>>({});
  const [scanNote, setScanNote] = useState("");
  const [scanning, startScan] = useTransition();
  const mapTop = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  const maxPower = Math.ceil(Math.max(POWER_STEP, ...targets.map((x) => x.power)) / POWER_STEP) * POWER_STEP;
  const maxMystic = Math.max(2000, ...Object.values(profiles).map((p) => p.mystic ?? 0));
  const mysticOf = (x: Target) => profiles[x.id]?.mystic ?? x.mystic;
  /** A rescan from this visit counts only while it is newer than what the page loaded. */
  const cityOf = (x: Target) => {
    const fresh = rescanned[x.id];
    return fresh && (!x.city || fresh.seen >= x.city.seen) ? fresh : x.city;
  };
  const sortValue = (x: Target) => (sort === "mystic" ? mysticOf(x) : sort === "prep" ? x.prep : x[sort] || null);

  /** Every filter change starts again from the first page. */
  const change =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(0);
    };

  const typedTile = XY.exec(query);
  const needle = typedTile ? "" : query.trim().toLocaleLowerCase();
  const matching = targets
    .filter((x) => !alliance || x.tag === alliance)
    .filter((x) => within(x.power, power, powerDirection))
    .filter((x) => {
      if (!mystic) return true;
      const value = mysticOf(x);
      return value === null ? unknown : within(value, mystic, mysticDirection);
    })
    .filter((x) => !center || x.townCenter >= center)
    .filter((x) => !needle || x.name.toLocaleLowerCase().includes(needle))
    .filter((x) => {
      if (!onlyInView || layout !== "map") return true;
      const city = cityOf(x);
      return city !== null && inView(view, city.x, city.y);
    });
  const shieldOf = (x: Target) => marks[x.id]?.state ?? null;
  const countShield = (state: Shield | null) => matching.filter((x) => shieldOf(x) === state).length;
  const rows = matching
    .filter((x) => shield === "any" || shieldOf(x) === shield || (unmarked && shieldOf(x) === null))
    .sort((a, b) => {
      const [x, y] = [sortValue(a), sortValue(b)];
      // Unknown values stay at the end whichever way the list runs.
      if (x === null || y === null) return x === null && y === null ? b.power - a.power : x === null ? 1 : -1;
      return descending ? y - x : x - y;
    });

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const unchecked = shown.filter((x) => !profiles[x.id]).map((x) => x.id);

  function check(ids: string[]) {
    startTransition(async () => {
      try {
        const found = await scoutProfiles(kid, ids);
        setProfiles((known) => ({ ...known, ...found }));
        setFailed(ids.length - Object.keys(found).length);
      } catch {
        setFailed(ids.length);
      }
    });
  }

  const rowIds = new Set(rows.map((x) => x.id));
  const pins = targets.flatMap((x) => {
    const city = cityOf(x);
    return city ? [{ id: x.id, label: `[${x.tag}] ${x.name}`, city, match: rowIds.has(x.id), shield: shieldOf(x) }] : [];
  });
  const picked = targets.find((x) => x.id === selected);
  const newest = Math.max(0, ...pins.map((pin) => pin.city.seen));

  function centreOn(x: number, y: number) {
    const { sx, sy } = toScreen(x, y);
    setView((v) => clampView({ cx: sx, cy: sy, size: Math.min(v.size, CLOSE_UP) }));
  }

  function showOnMap(x: Target) {
    const city = cityOf(x);
    if (!city) return;
    setLayout("map");
    setSelected(x.id);
    centreOn(city.x, city.y);
    mapTop.current?.scrollIntoView({ behavior: "smooth" });
  }

  function search(value: string) {
    setQuery(value);
    setPage(0);
    const tile = XY.exec(value);
    if (tile) centreOn(Number(tile[1]), Number(tile[2]));
  }

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
    } catch {
      setCopied("");
    }
  }

  function rescan(id: string) {
    startScan(async () => {
      try {
        const result = await rescanCity(kid, id);
        setRescanned((known) => ({ ...known, ...result.cities }));
        setScanNote(result.status === "scanned" ? s.scanned(result.scansLeft) : result.status === "queued" ? s.scanQueued : s.scanStored(result.status, result.scansLeft));
      } catch {
        setScanNote(s.scanStored("error", null));
      }
    });
  }

  /** Buttons for one governor, shared by the list rows and the map's selection card. */
  function actions(x: Target) {
    const city = cityOf(x);
    const mark = marks[x.id];
    const pressed = (state: Shield) =>
      `rounded-[4px] border px-3 py-1.5 text-sm font-semibold ${mark?.state !== state ? "border-line bg-panel hover:border-gold" : state === "open" ? "border-red bg-red text-bg" : "border-ink bg-ink text-bg"}`;
    return (
      <div className="flex flex-wrap items-center gap-2">
        {(["open", "shielded"] as const).map((state) => (
          <button key={state} type="button" aria-pressed={mark?.state === state} onClick={() => toggleShield(x.id, state)} className={pressed(state)}>
            {state === "open" ? s.markOpen : s.markShielded}
          </button>
        ))}
        <span className="w-full text-xs text-muted">{mark ? s.markedAt(stamp(mark.at / 1000, t.locale)) : s.unmarked}</span>
        {city && (
          <button type="button" onClick={() => copyText(`xy-${x.id}`, `${city.x}:${city.y}`)} className={primary}>
            {copied === `xy-${x.id}` ? s.copiedXY : `${s.copyXY} ${city.x}:${city.y}`}
          </button>
        )}
        {city && (
          <button type="button" onClick={() => showOnMap(x)} className={button}>
            {s.showOnMap}
          </button>
        )}
        {!profiles[x.id] && (
          <button type="button" onClick={() => check([x.id])} disabled={pending} className={button}>
            {pending ? s.checking : s.checkOne}
          </button>
        )}
        <button type="button" onClick={() => copyText(`id-${x.id}`, x.id)} className={button}>
          {copied === `id-${x.id}` ? s.copiedId : s.copyId}
        </button>
        {city && (
          <button type="button" onClick={() => rescan(x.id)} disabled={scanning} className={button}>
            {scanning ? s.rescanning : s.rescan}
          </button>
        )}
      </div>
    );
  }

  function reset() {
    setAlliance("");
    setPower(0);
    setMystic(0);
    setCenter(0);
    setShield("any");
    setUnmarked(false);
    setQuery("");
    setPage(0);
  }

  return (
    <div className="space-y-3">
      <div ref={mapTop} className="flex scroll-mt-2 flex-wrap items-center justify-between gap-2">
        <Segments
          label={s.viewLabel}
          value={layout}
          onChange={setLayout}
          options={[
            { value: "map" as const, label: s.mapView },
            { value: "list" as const, label: s.listView },
          ]}
        />
        <div className="flex items-center gap-2 text-xs text-muted">
          {newest > 0 && <span>{s.mapped(stamp(newest, t.locale))}</span>}
          <button type="button" onClick={() => router.refresh()} className={button}>
            {s.refresh}
          </button>
        </div>
      </div>

      <div className="space-y-1">
        {/* jeabslist forbids framing (X-Frame-Options), so its map can only be linked. */}
        <a href={`https://jeabslist.com/kingdom/${opponent}`} target="_blank" rel="noreferrer" className={`${button} block text-center`}>
          {s.openTheirs}
        </a>
        <p className="text-xs text-muted">{s.theirsNote}</p>
      </div>

      {layout === "map" && (
        <>
          <ScoutMap pins={pins} structures={structures} alliance={alliance} view={view} onView={setView} selected={selected} onSelect={setSelected} />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={onlyInView} onChange={(e) => change(setOnlyInView)(e.target.checked)} /> {s.inView}
            </label>
            <span className="text-xs text-muted">{s.onMap(pins.filter((pin) => pin.match).length)}</span>
          </div>
          {picked && (
            <div className="card space-y-2 border-gold p-3">
              <p className="text-sm font-bold">
                [{picked.tag}] {picked.name}
              </p>
              <p className="text-xs text-muted">
                {short(picked.power)} {s.power}. TC {picked.townCenter || "–"}. {s.mystic} {mysticOf(picked) === null ? "?" : exact(mysticOf(picked))}.{" "}
                {picked.prep === null ? s.prepOff : s.prepOn}.{cityOf(picked) && ` ${s.seenAt(stamp(cityOf(picked)!.seen, t.locale))}.`}
              </p>
              {actions(picked)}
            </div>
          )}
          {scanNote && (
            <p className="text-xs text-gold" role="status">
              {scanNote}
            </p>
          )}
        </>
      )}

      <div className="card space-y-3 p-3">
        <div className={filters}>
          <select aria-label={t.col.alliance} value={alliance} onChange={(e) => change(setAlliance)(e.target.value)} className={control}>
            <option value="">{t.allAlliances}</option>
            {alliances.map((tag) => (
              <option key={tag}>{tag}</option>
            ))}
          </select>
          <select aria-label={s.townCenter} value={center} onChange={(e) => change(setCenter)(Number(e.target.value))} className={control}>
            <option value={0}>{s.anyCenter}</option>
            {CENTER_FLOORS.map((n) => (
              <option key={n} value={n}>
                {s.centerFrom(n)}
              </option>
            ))}
          </select>
          <input aria-label={s.searchScout} placeholder={s.searchScout} value={query} onChange={(e) => search(e.target.value)} className={`${control} col-span-2 sm:flex-1`} />
        </div>
        <Range label={s.power} value={power} max={maxPower} step={POWER_STEP} direction={powerDirection} onValue={change(setPower)} onDirection={change(setPowerDirection)} />
        <Range label={s.mystic} value={mystic} max={maxMystic} step={MYSTIC_STEP} direction={mysticDirection} onValue={change(setMystic)} onDirection={change(setMysticDirection)} />
        <div className="space-y-1.5">
          <Segments
            label={s.shieldFilter}
            value={shield}
            onChange={change(setShield)}
            options={[
              { value: "any" as const, label: s.shieldAny },
              { value: "open" as const, label: `${s.shieldOpen} ${countShield("open")}` },
              { value: "shielded" as const, label: `${s.shieldOn} ${countShield("shielded")}` },
            ]}
          />
          {shield !== "any" && (
            <label className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={unmarked} onChange={(e) => change(setUnmarked)(e.target.checked)} /> {s.unmarkedToo} ({countShield(null)})
            </label>
          )}
          <p className="text-xs text-muted">
            {s.shieldNote(SHIELD_MARK_HOURS)}
            {Object.keys(marks).length > 0 && (
              <button type="button" onClick={clearShields} className="ml-2 text-gold underline">
                {s.clearMarks}
              </button>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" checked={unknown} onChange={(e) => change(setUnknown)(e.target.checked)} /> {s.unknown}
          </label>
          <button type="button" onClick={reset} className="text-sm text-gold underline">
            {s.reset}
          </button>
        </div>
        <button type="button" onClick={() => check(unchecked)} disabled={pending || !unchecked.length} className={`${primary} w-full`}>
          {pending ? s.checking : unchecked.length ? s.check(unchecked.length) : s.checked}
        </button>
        <p className="text-xs text-muted" role="status">
          {failed > 0 ? s.failed(failed) : s.cost}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong className="text-sm">{s.targets(rows.length)}</strong>
          <p className="text-xs text-muted">{s.shieldCounts(countShield("open"), countShield("shielded"), countShield(null))}</p>
        </div>
        <div className="flex gap-1.5">
          <select aria-label={s.sortBy} value={sort} onChange={(e) => change(setSort)(e.target.value as SortKey)} className={control}>
            <option value="power">{s.power}</option>
            <option value="mystic">{s.mystic}</option>
            <option value="townCenter">{s.townCenter}</option>
            <option value="prep">{s.prep}</option>
          </select>
          <button type="button" onClick={() => change(setDescending)(!descending)} className={button}>
            {descending ? `↓ ${s.highFirst}` : `↑ ${s.lowFirst}`}
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{s.none}</p>
      ) : (
        <ol className="card overflow-hidden">
          {shown.map((x) => {
            const profile = profiles[x.id];
            return (
              <Expandable
                key={x.id}
                summary={
                  <>
                    <span
                      role="img"
                      aria-label={shieldOf(x) === "open" ? s.shieldOpen : shieldOf(x) === "shielded" ? s.shieldOn : s.unmarked}
                      title={shieldOf(x) === "open" ? s.shieldOpen : shieldOf(x) === "shielded" ? s.shieldOn : s.unmarked}
                      className={`size-2.5 shrink-0 rounded-full border ${shieldOf(x) === "open" ? "border-red bg-red" : shieldOf(x) === "shielded" ? "border-2 border-ink" : "border-muted"}`}
                    />
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      <span className="font-normal text-muted">[{x.tag}]</span> {x.name}
                    </span>
                    <span className="w-14 shrink-0 text-right font-bold tabular-nums">{short(x.power)}</span>
                    <span className="w-11 shrink-0 text-right tabular-nums text-champagne" title={s.mystic}>
                      {mysticOf(x) !== null ? exact(mysticOf(x)) : profile ? "–" : "?"}
                    </span>
                    <span className="w-[4.5rem] shrink-0 text-right text-xs tabular-nums" title={s.position}>
                      {cityOf(x) ? `${cityOf(x)!.x}:${cityOf(x)!.y}` : "–"}
                    </span>
                    <span className="hidden w-12 shrink-0 text-right text-xs text-muted sm:inline">TC {x.townCenter || "–"}</span>
                  </>
                }
              >
                {() => (
                  <>
                    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                      <li>ID {x.id}</li>
                      <li>{t.detail.townCenter(x.townCenter)}</li>
                      <li>{t.detail.allianceRank(x.allianceRank)}</li>
                      <li>{x.prep === null ? s.prepOff : t.detail.prepPoints(exact(x.prep))}</li>
                      {profile && (
                        <>
                          <li>
                            {s.mystic} {exact(mysticOf(x))}
                          </li>
                          <li>
                            {s.kills} {short(profile.kills)}
                          </li>
                          <li>
                            {s.vip} {profile.vip ?? "–"}
                          </li>
                          <li>{s.asOf(stamp(Date.parse(profile.updatedAt) / 1000 || 0, t.locale))}</li>
                        </>
                      )}
                    </ul>
                    <p className="text-xs text-muted">
                      {cityOf(x) ? s.seenAt(stamp(cityOf(x)!.seen, t.locale)) : s.noPosition}
                    </p>
                    {actions(x)}
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold">{s.events}</h4>
                      {x.events.length === 0 ? (
                        <p className="text-xs text-muted">{s.noEvents}</p>
                      ) : (
                        <ul className="divide-y divide-line text-xs">
                          {x.events.map((e) => (
                            <li key={`${e.name}-${e.start}`} className="flex gap-3 py-1">
                              <span className="min-w-0 flex-1 truncate">{t.events[e.name] ?? e.name}</span>
                              <span className="text-muted">{day(e.start, t.locale)}</span>
                              <span className="w-10 text-right font-bold">#{e.rank}</span>
                              <span className="w-16 text-right text-muted">{short(e.score)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </Expandable>
            );
          })}
        </ol>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button type="button" onClick={() => setPage(current - 1)} disabled={current === 0} className={button}>
            {s.previous}
          </button>
          <span className="text-sm tabular-nums">{s.page(current + 1, pages)}</span>
          <button type="button" onClick={() => setPage(current + 1)} disabled={current === pages - 1} className={button}>
            {s.next}
          </button>
        </div>
      )}
    </div>
  );
}
