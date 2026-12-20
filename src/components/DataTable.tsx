"use client";

import { memo, useMemo } from "react";
import { formatNumber, type Dataset } from "@/lib/data";
import { isFilterActive, normalize, profileColumn, type Filters, type Sort } from "@/lib/analyse";
import { Spark } from "./Charts";
import { SortIcon } from "./Icons";

interface Props {
  ds: Dataset;
  rowIdx: number[];
  pageRows: number[];
  query: string;
  filters: Filters;
  sort: Sort | null;
  selected: number | null;
  onSelect: (col: number) => void;
  onSort: (col: number) => void;
}

export function DataTable({ ds, rowIdx, pageRows, query, filters, sort, selected, onSelect, onSort }: Props) {
  const profiles = useMemo(() => ds.columns.map((c) => profileColumn(ds, c, rowIdx, 14)), [ds, rowIdx]);
  const terms = useMemo(() => normalize(query.trim()).split(/\s+/).filter(Boolean), [query]);

  return (
    <table className="w-max min-w-full border-separate border-spacing-0 text-sm">
      <thead>
        <tr>
          <th
            scope="col"
            className="border-rule bg-paper text-faint sticky start-0 top-0 z-30 w-12 border-e border-b px-3 text-end align-bottom text-xs font-normal"
          >
            <span className="sr-only">Numéro de ligne</span>
          </th>
          {ds.columns.map((c, i) => {
            const isSel = selected === c.index;
            const dir = sort?.col === c.index ? sort.dir : null;
            const filtered = isFilterActive(filters[c.index]);
            return (
              <th
                key={c.index}
                scope="col"
                aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}
                className={`border-rule sticky top-0 z-20 border-b p-0 text-start align-bottom font-normal ${
                  isSel ? "bg-accent-soft" : "bg-paper"
                }`}
              >
                <div className={`flex items-stretch ${isSel ? "shadow-[inset_0_-2px_0_var(--color-accent)]" : ""}`}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.index)}
                    className={`hover:bg-canvas/60 min-w-0 flex-1 px-3 pt-2.5 pb-2 ${c.type === "text" ? "text-start" : "text-end"}`}
                    title="Voir le détail de la colonne"
                  >
                    <span className={`flex items-center gap-1.5 ${c.type === "text" ? "" : "flex-row-reverse"}`}>
                      <span className="text-ink block max-w-[220px] truncate font-semibold" dir="auto">
                        {c.name}
                      </span>
                      {filtered && (
                        <span className="bg-accent size-1.5 shrink-0 rounded-full" aria-label="Colonne filtrée" />
                      )}
                    </span>
                    <span className={`mt-1.5 flex ${c.type === "text" ? "" : "justify-end"}`}>
                      <Spark profile={profiles[i]} type={c.type} />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSort(c.index)}
                    aria-label={`Trier par ${c.name}`}
                    className={`hover:text-ink flex w-7 shrink-0 items-start justify-center pt-3 ${dir ? "text-accent" : "text-faint"}`}
                  >
                    <SortIcon dir={dir} />
                  </button>
                </div>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {pageRows.map((r) => (
          <tr key={r} className="group">
            <td className="tabular border-rule-soft bg-paper text-faint group-hover:bg-canvas sticky start-0 z-10 border-e border-b px-3 py-2 text-end text-xs">
              {formatNumber(r + 1)}
            </td>
            {ds.columns.map((c) => {
              const v = ds.rows[r][c.index];
              return (
                <Cell
                  key={c.index}
                  value={v}
                  numeric={c.type !== "text"}
                  terms={terms}
                  selected={selected === c.index}
                />
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const Cell = memo(function Cell({
  value,
  numeric,
  terms,
  selected,
}: {
  value: string;
  numeric: boolean;
  terms: string[];
  selected: boolean;
}) {
  const empty = value.trim() === "";
  return (
    <td
      dir={numeric ? undefined : "auto"}
      title={value.length > 40 ? value : undefined}
      className={`border-rule-soft group-hover:bg-canvas max-w-[320px] truncate border-b px-3 py-2 ${
        selected ? "bg-accent-soft/40" : ""
      } ${numeric ? "tabular text-end font-mono text-[13px]" : ""}`}
    >
      {empty ? <span className="text-faint">vide</span> : <Highlight text={value} terms={terms} />}
    </td>
  );
});

/** Sur téléphone : une fiche par ligne, chaque colonne lisible sans défilement horizontal. */
export function RowList({ ds, pageRows, query, selected }: Pick<Props, "ds" | "pageRows" | "query" | "selected">) {
  const terms = useMemo(() => normalize(query.trim()).split(/\s+/).filter(Boolean), [query]);
  const [first, ...rest] = ds.columns;
  return (
    <ol className="divide-rule divide-y">
      {pageRows.map((r) => (
        <li key={r} className="px-4 py-3.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate font-semibold" dir="auto">
              <Highlight text={ds.rows[r][first.index] || "vide"} terms={terms} />
            </p>
            <span className="tabular text-faint shrink-0 text-xs">Ligne {formatNumber(r + 1)}</span>
          </div>
          <dl className="mt-2 grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-1 text-[13px]">
            {rest.map((c) => {
              const v = ds.rows[r][c.index];
              return (
                <div key={c.index} className={`contents ${selected === c.index ? "[&>*]:text-accent" : ""}`}>
                  <dt className="text-muted truncate" dir="auto">
                    {c.name}
                  </dt>
                  <dd className={`min-w-0 break-words ${c.type !== "text" ? "tabular" : ""}`} dir="auto">
                    {v.trim() ? <Highlight text={v} terms={terms} /> : <span className="text-faint">vide</span>}
                  </dd>
                </div>
              );
            })}
          </dl>
        </li>
      ))}
    </ol>
  );
}

/** Surligne les termes recherchés, sans tenir compte des accents ni des majuscules. */
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return <>{text}</>;
  const chars = [...text];
  const norm = chars.map((ch) => normalize(ch));
  if (norm.some((n) => n.length !== 1)) return <>{text}</>;
  const flat = norm.join("");
  const marks = new Array(chars.length).fill(false);
  for (const t of terms) {
    let at = flat.indexOf(t);
    while (at !== -1) {
      for (let k = at; k < at + t.length; k++) marks[k] = true;
      at = flat.indexOf(t, at + t.length);
    }
  }
  if (!marks.includes(true)) return <>{text}</>;
  const parts: { s: string; m: boolean }[] = [];
  chars.forEach((ch, i) => {
    const last = parts[parts.length - 1];
    if (last && last.m === marks[i]) last.s += ch;
    else parts.push({ s: ch, m: marks[i] });
  });
  return (
    <>
      {parts.map((p, i) =>
        p.m ? (
          <mark key={i} className="bg-mark text-mark-ink rounded-[2px]">
            {p.s}
          </mark>
        ) : (
          <span key={i}>{p.s}</span>
        ),
      )}
    </>
  );
}
