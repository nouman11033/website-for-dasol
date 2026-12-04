export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card p-3 sm:p-4 ${className}`}>{children}</section>;
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[4px] border-l-4 border-red bg-wine p-3 text-sm">{children}</div>;
}

export function Title({ children, as: Tag = "h2" }: { children: React.ReactNode; as?: "h2" | "h3" }) {
  return <Tag className="pt-3 font-display text-xl font-bold leading-tight">{children}</Tag>;
}

export function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return (
    <div className="border-t-2 border-maroon bg-panel px-2.5 py-2">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className="font-display text-2xl font-extrabold leading-tight tabular-nums">{value}</div>
      {note && <div className="text-xs leading-snug text-muted">{note}</div>}
    </div>
  );
}

const cell = "whitespace-nowrap px-3 py-1.5 text-right tabular-nums";
const first = "whitespace-nowrap px-3 py-1.5 text-left font-bold";

interface TableProps {
  head: string[];
  rows: { key: string; strong?: boolean; cells: React.ReactNode[] }[];
  /** On phones, give each value a full line. For long values such as names. */
  stacked?: boolean;
}

/** A table on wide screens. On phones each row becomes a small card, so nothing scrolls sideways. */
export function Table({ head, rows, stacked }: TableProps) {
  return (
    <>
      <ul className="card divide-y divide-line overflow-hidden sm:hidden">
        {rows.map((row) => (
          <li key={row.key} className={`px-3 py-1.5 ${row.strong ? "bg-wine" : ""}`}>
            <div className={`text-sm font-bold ${row.strong ? "text-champagne" : ""}`}>{row.cells[0]}</div>
            <dl className={`grid gap-x-3 gap-y-0.5 ${stacked ? "grid-cols-1" : "grid-cols-3"}`}>
              {row.cells.slice(1).map((content, index) => (
                <div key={head[index + 1]} className={stacked ? "flex justify-between gap-3" : "min-w-0"}>
                  <dt className="truncate text-xs leading-tight text-muted">{head[index + 1]}</dt>
                  <dd className={`text-sm font-semibold leading-tight tabular-nums ${stacked ? "text-right" : "truncate"}`}>{content}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="card hidden overflow-x-auto sm:block">
        <table className="w-full text-sm">
          <thead className="text-xs">
            <tr className="bg-maroon">
              {head.map((label, index) => (
                <th key={label} scope="col" className={`${index ? cell : `${first} sticky left-0 bg-maroon`} font-semibold`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.key} className={row.strong ? "bg-wine font-bold text-champagne" : "odd:bg-panel even:bg-raised"}>
                {row.cells.map((content, index) =>
                  index ? (
                    <td key={index} className={cell}>
                      {content}
                    </td>
                  ) : (
                    // The sticky first column takes the row colour so nothing shows through it.
                    <th key={index} scope="row" className={`${first} sticky left-0 bg-inherit`}>
                      {content}
                    </th>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Bar({ value, tone = "gold" }: { value: number; tone?: "gold" | "red" }) {
  return (
    <div className="h-1.5 overflow-hidden bg-raised">
      <div className={`h-full ${tone === "red" ? "bg-red" : "bg-gold"}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Position in a ranked list; the first three are gold. */
export function Place({ value }: { value: number }) {
  return <span className={`w-6 shrink-0 text-center font-display text-base font-extrabold tabular-nums ${value <= 3 ? "text-gold" : "text-muted"}`}>{value}</span>;
}
