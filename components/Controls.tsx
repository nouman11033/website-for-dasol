"use client";

export const control = "min-w-0 rounded-[4px] border border-line bg-panel px-2.5 py-1.5 text-sm outline-none hover:border-muted focus:border-gold";
/** Filters: two to a row on phones, in a line on wider screens. */
export const filters = "grid grid-cols-[2fr_3fr] items-center gap-1.5 sm:flex sm:flex-wrap sm:gap-2";

export function Segments<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-full flex-wrap gap-px overflow-hidden rounded-[4px] border border-line bg-line sm:inline-flex sm:w-auto">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex-auto whitespace-nowrap px-2.5 py-1.5 text-sm font-semibold sm:px-3 ${
            value === option.value ? "bg-maroon text-ink shadow-[inset_0_-2px_0_var(--color-gold)]" : "bg-panel text-muted hover:bg-raised hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
