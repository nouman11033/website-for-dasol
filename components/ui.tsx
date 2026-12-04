export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card p-3 sm:p-4 ${className}`}>{children}</section>;
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[4px] border-l-4 border-red bg-wine p-3 text-sm">{children}</div>;
}

export function Title({ children, as: Tag = "h2" }: { children: React.ReactNode; as?: "h2" | "h3" }) {
  return <Tag className="pt-3 font-display text-xl font-bold leading-tight">{children}</Tag>;
}

const cell = "whitespace-nowrap px-3 py-1.5 text-right tabular-nums";
const first = "whitespace-nowrap px-3 py-1.5 text-left font-bold";

interface TableProps {
  head: string[];
  rows: { key: string; strong?: boolean; cells: React.ReactNode[] }[];
  /** On phones, give each value a full line. For long values such as names. */
  stacked?: boolean;
  /** Short rows that stay a table at every width. Keep phone tables to a few columns. */
  dense?: boolean;
}

/** A table on wide screens. On phones each row becomes a small card, so nothing scrolls sideways. */
export function Table({ head, rows, stacked, dense }: TableProps) {
  if (dense) {
    const tight = "whitespace-nowrap px-2 py-1 tabular-nums sm:px-3";
    return (
      <div className="card overflow-x-auto">
        <table className="w-full text-xs sm:text-sm">
          <thead className="text-xs">
            <tr className="bg-maroon">
              {head.map((label, index) => (
                <th key={label} scope="col" className={`${tight} font-semibold ${index ? "text-right" : "sticky left-0 bg-maroon text-left"}`}>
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
                    <td key={index} className={`${tight} text-right`}>
                      {content}
                    </td>
                  ) : (
                    <th key={index} scope="row" className={`${tight} sticky left-0 bg-inherit text-left font-bold`}>
                      {content}
                    </th>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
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

/** Headline figures in one tight block. The explanation under each shows on wider screens. */
export function Figures({ items, columns }: { items: { label: string; value: React.ReactNode; note?: string }[]; columns: string }) {
  return (
    <dl className={`grid gap-px overflow-hidden rounded-[6px] border border-line bg-line ${columns}`}>
      {items.map((item) => (
        <div key={item.label} className="bg-panel px-2 py-1.5" title={item.note}>
          <dt className="truncate text-xs text-muted">{item.label}</dt>
          <dd className="font-display text-lg font-extrabold leading-tight tabular-nums">{item.value}</dd>
          {item.note && <dd className="hidden text-xs leading-tight text-muted sm:block">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** Detail that stays shut until asked for. */
export function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="card">
      <summary className="cursor-pointer px-3 py-2 text-sm font-bold text-gold">{title}</summary>
      <div className="space-y-3 border-t border-line p-2">{children}</div>
    </details>
  );
}
