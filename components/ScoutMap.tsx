"use client";

import { useEffect, useMemo, useRef } from "react";
import { BOUND, clampView, toScreen, toTile, WHOLE_MAP, type View } from "@/lib/scout/geometry";
import type { Shield } from "@/lib/scout/shields";
import type { City, Structures } from "@/lib/scout/types";
import { useT } from "./Language";

export interface Pin {
  id: string;
  label: string;
  city: City;
  match: boolean;
  shield: Shield | null;
}

const round = "flex size-9 items-center justify-center rounded-[4px] border border-line bg-panel/95 text-lg font-bold hover:border-gold";

/** Drag to pan, pinch or scroll to zoom, tap a city to select it. */
export default function ScoutMap({
  pins,
  structures,
  alliance,
  view,
  onView,
  selected,
  onSelect,
}: {
  pins: Pin[];
  structures: Structures;
  alliance: string;
  view: View;
  onView: (update: (view: View) => View) => void;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const t = useT();
  const s = t.scout;
  const svg = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const travelled = useRef(0);

  const zoom = (factor: number) => onView((v) => clampView({ ...v, size: v.size * factor }));

  // React's wheel handler cannot stop the page scrolling, so this one is bound by hand.
  useEffect(() => {
    const node = svg.current;
    if (!node) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      onView((v) => clampView({ ...v, size: v.size * (event.deltaY > 0 ? 1.15 : 0.87) }));
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [onView]);

  /** One path for all flags keeps thousands of them cheap to draw. */
  const flagPaths = useMemo(() => {
    const draw = (flags: Structures["flags"]) =>
      flags
        .map((f) => {
          const { sx, sy } = toScreen(f.x, f.y);
          return `M${sx} ${sy}h0`;
        })
        .join("");
    return {
      chosen: draw(structures.flags.filter((f) => alliance && f.tag === alliance)),
      rest: draw(structures.flags.filter((f) => !alliance || f.tag !== alliance)),
    };
  }, [structures, alliance]);

  const unit = view.size / 100;
  const box = `${view.cx - view.size / 2} ${view.cy - view.size / 2} ${view.size} ${view.size}`;
  const centre = toTile(view.cx, view.cy);
  const chosen = pins.find((p) => p.id === selected);

  function down(event: React.PointerEvent) {
    if (pointers.current.size === 0) travelled.current = 0;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: React.PointerEvent) {
    const before = pointers.current.get(event.pointerId);
    // The browser's own matrix stays right when the box is not square.
    const matrix = svg.current?.getScreenCTM();
    if (!before || !matrix) return;
    const now = { x: event.clientX, y: event.clientY };
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, now);
    travelled.current += Math.hypot(now.x - before.x, now.y - before.y);
    if (other) {
      const ratio = Math.hypot(before.x - other.x, before.y - other.y) / (Math.hypot(now.x - other.x, now.y - other.y) || 1);
      travelled.current += 10;
      onView((v) => clampView({ ...v, size: v.size * ratio }));
    } else {
      onView((v) => clampView({ ...v, cx: v.cx - (now.x - before.x) / matrix.a, cy: v.cy - (now.y - before.y) / matrix.d }));
    }
  }

  function up(event: React.PointerEvent) {
    const tap = pointers.current.size === 1 && travelled.current < 6;
    pointers.current.delete(event.pointerId);
    const matrix = svg.current?.getScreenCTM();
    if (!tap || !matrix) return;
    const scale = 1 / matrix.a;
    const { x: sx, y: sy } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    // The nearest city within a fingertip, preferring ones that match the filters.
    let best: { id: string; cost: number } | null = null;
    for (const pin of pins) {
      const at = toScreen(pin.city.x, pin.city.y);
      const distance = Math.hypot(at.sx - sx, at.sy - sy);
      const cost = distance + (pin.match ? 0 : 8 * scale);
      if (distance <= 22 * scale && (!best || cost < best.cost)) best = { id: pin.id, cost };
    }
    onSelect(best?.id ?? "");
  }

  return (
    <div className="space-y-1">
      <div className="relative overflow-hidden rounded-[6px] border border-line bg-panel">
        <svg
          ref={svg}
          viewBox={box}
          role="img"
          aria-label={s.mapName}
          className="block aspect-square max-h-[75vh] w-full cursor-grab touch-none select-none active:cursor-grabbing"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
        >
          <polygon points={`${BOUND},0 ${2 * BOUND},${BOUND} ${BOUND},${2 * BOUND} 0,${BOUND}`} fill="#1d1d1d" stroke="#7a1022" strokeWidth={unit * 0.4} />
          <path d={flagPaths.rest} stroke="#7a1022" strokeWidth={unit * 0.55} strokeLinecap="square" fill="none" />
          <path d={flagPaths.chosen} stroke="#ef4047" strokeWidth={unit * 0.8} strokeLinecap="square" fill="none" />
          {pins
            .filter((p) => !p.match)
            .map((p) => {
              const at = toScreen(p.city.x, p.city.y);
              return <circle key={p.id} cx={at.sx} cy={at.sy} r={unit * 0.45} fill="#8c8c8c" fillOpacity={0.55} />;
            })}
          {pins
            .filter((p) => p.match)
            .map((p) => {
              const at = toScreen(p.city.x, p.city.y);
              // Unshielded is the thing to hit, so it is red and larger; shielded is a white ring.
              if (p.shield === "shielded") return <circle key={p.id} cx={at.sx} cy={at.sy} r={unit * 0.65} fill="#0a0a0a" stroke="#f6f6f6" strokeWidth={unit * 0.35} />;
              const open = p.shield === "open";
              return <circle key={p.id} cx={at.sx} cy={at.sy} r={unit * (open ? 1 : 0.65)} fill={open ? "#ef4047" : "#d8ab35"} stroke={open ? "#f6f6f6" : "#0a0a0a"} strokeWidth={unit * (open ? 0.25 : 0.12)} />;
            })}
          {structures.halls.map((hall) => {
            const at = toScreen(hall.x, hall.y);
            return (
              <g key={`${hall.tag}-${hall.x}-${hall.y}`}>
                <rect x={at.sx - unit} y={at.sy - unit} width={unit * 2} height={unit * 2} fill="#ef4047" stroke="#f6f6f6" strokeWidth={unit * 0.2} />
                <text x={at.sx} y={at.sy - unit * 1.6} textAnchor="middle" fontSize={unit * 3} fontWeight={700} fill="#f6f6f6" stroke="#0a0a0a" strokeWidth={unit * 0.5} paintOrder="stroke">
                  {hall.tag}
                </text>
              </g>
            );
          })}
          {chosen &&
            (() => {
              const at = toScreen(chosen.city.x, chosen.city.y);
              return (
                <g pointerEvents="none">
                  <circle cx={at.sx} cy={at.sy} r={unit * 2} fill="none" stroke="#f6f6f6" strokeWidth={unit * 0.45} />
                  <circle cx={at.sx} cy={at.sy} r={unit * 0.8} fill="#f6f6f6" />
                  <text x={at.sx} y={at.sy + unit * 5} textAnchor="middle" fontSize={unit * 3} fontWeight={700} fill="#f6f6f6" stroke="#0a0a0a" strokeWidth={unit * 0.6} paintOrder="stroke">
                    {chosen.label} {chosen.city.x}:{chosen.city.y}
                  </text>
                </g>
              );
            })()}
        </svg>
        <div className="absolute right-2 top-2 flex flex-col gap-1">
          <button type="button" aria-label={s.zoomIn} onClick={() => zoom(0.6)} className={round}>
            +
          </button>
          <button type="button" aria-label={s.zoomOut} onClick={() => zoom(1.6)} className={round}>
            −
          </button>
          <button type="button" aria-label={s.wholeMap} onClick={() => onView(() => WHOLE_MAP)} className={round}>
            ⛶
          </button>
        </div>
        <span className="pointer-events-none absolute bottom-2 right-2 rounded-[4px] border border-gold bg-bg/90 px-2 py-0.5 text-xs font-bold tabular-nums text-gold">
          {centre.x}:{centre.y}
        </span>
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        <li>
          <span className="text-gold">●</span> {s.legendMatch}
        </li>
        <li>● {s.legendOther}</li>
        <li>
          <span className="text-red">●</span> {s.legendOpen}
        </li>
        <li>
          <span className="text-ink">○</span> {s.legendShielded}
        </li>
        <li>
          <span className="text-red">■</span> {s.legendHall}
        </li>
        <li>
          <span className="text-maroon">■</span> {s.legendFlag}
        </li>
      </ul>
    </div>
  );
}
