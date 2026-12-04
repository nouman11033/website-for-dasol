import type { BadgeKey } from "@/lib/kvk/rules";

const PATHS: Record<BadgeKey, string> = {
  saver: "M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z",
  weight: "M12 3c1 4 6 5.5 6 11a6 6 0 11-12 0c0-2.5 1.2-4 2.5-5 .2 1.8 1 2.8 2 3 .8-3.2-.2-6 1.5-9z",
  everyday: "M5 6h14v14H5zM5 10h14M9 3v5M15 3v5M9 15l2 2 4-4",
  compliant: "M4 12.5l5 5L20 6.5",
  spender: "M12 4a8 8 0 100 16 8 8 0 000-16zM14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.2 0-2.2-.6-2.6-1.6M12 6.5V8M12 16v1.5",
  missed: "M12 4a8 8 0 100 16 8 8 0 000-16zM6.5 6.5l11 11",
};

const TONES: Record<BadgeKey, string> = {
  saver: "border-gold/50 bg-gold/10 text-champagne",
  weight: "border-gold bg-gold text-bg",
  everyday: "border-ink/25 bg-ink/5 text-ink",
  compliant: "border-gold/50 bg-gold/10 text-gold",
  spender: "border-maroon bg-maroon/50 text-ink",
  missed: "border-red/60 bg-red/15 text-red",
};

export function BadgeIcon({ name, title }: { name: BadgeKey; title?: string }) {
  return (
    <span title={title} className={`inline-flex size-5 items-center justify-center rounded-[3px] border ${TONES[name]}`}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[name]} />
      </svg>
    </span>
  );
}

/** Tier gem; unrated governors get an empty outline. */
export function Gem({ color, label }: { color?: string; label: string }) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={label} className="size-4 shrink-0">
      <path d="M12 2l9 10-9 10-9-10z" fill={color ?? "none"} stroke={color ? "rgb(255 255 255 / 0.35)" : "#6b6b6b"} strokeWidth="1.5" />
      {color && <path d="M12 2l4 10-4 10-4-10z" fill="rgb(255 255 255 / 0.18)" />}
    </svg>
  );
}

export function Crest({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <path d="M16 2l12 4v9c0 7.5-5 12.5-12 15C9 27.500 4 22.500 4 15V6z" fill="#7a1022" stroke="#d8ab35" strokeWidth="1.6" />
      <path d="M9.500 20l-1-8 4.500 3.500 3-6 3 6 4.500-3.500-1 8z" fill="#d8ab35" />
    </svg>
  );
}
