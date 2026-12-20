"use client";

import { useMemo, useState } from "react";
import { formatKey, formatNumber, parseNumber, TYPE_LABEL, type Column, type Dataset } from "@/lib/data";
import { isFilterActive, normalize, profileColumn, type Filter, type Filters, type Sort } from "@/lib/analyse";
import { Histogram, pct } from "./Charts";
import { Button, inputClass } from "./ui";
import { ChevronIcon, CloseIcon } from "./Icons";

interface Props {
  ds: Dataset;
  rowIdx: number[];
  selected: number | null;
  filters: Filters;
  sort: Sort | null;
  onSelect: (col: number | null) => void;
  onFilter: (col: number, f: Filter | undefined) => void;
  onSort: (s: Sort | null) => void;
  onClose?: () => void;
}

const MAX_CHOICES = 60;

export function ColumnPanel(props: Props) {
  const { ds, selected, filters, onSelect, onClose } = props;

  return (
    <div className="flex h-full flex-col">
      <div className="border-rule flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4">
        {selected === null ? (
          <h2 className="text-sm font-semibold">Colonnes ({ds.columns.length})</h2>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-muted hover:text-ink -ms-1.5 inline-flex items-center gap-1 rounded-sm px-1.5 py-1 text-sm"
          >
            <ChevronIcon flip />
            Toutes les colonnes
          </button>
        )}
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Fermer le panneau">
            <CloseIcon />
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {selected === null ? (
          <ul className="py-1">
            {ds.columns.map((c) => (
              <li key={c.index}>
                <button
                  type="button"
                  onClick={() => onSelect(c.index)}
                  className="hover:bg-canvas flex w-full items-center gap-3 px-4 py-2 text-start"
                >
                  <span className="min-w-0 flex-1 truncate text-sm" dir="auto">
                    {c.name}
                  </span>
                  {isFilterActive(filters[c.index]) && (
                    <span className="bg-accent-soft text-accent rounded-sm px-1.5 text-xs font-medium">Filtrée</span>
                  )}
                  <span className="text-faint w-14 shrink-0 text-end text-xs">{TYPE_LABEL[c.type]}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ColumnDetail key={selected} {...props} col={ds.columns[selected]} />
        )}
      </div>
    </div>
  );
}

function ColumnDetail({ ds, rowIdx, col, filters, sort, onFilter, onSort }: Props & { col: Column }) {
  const profile = useMemo(() => profileColumn(ds, col, rowIdx), [ds, col, rowIdx]);
  const filter = filters[col.index];
  const sortDir = sort?.col === col.index ? sort.dir : null;
  const filled = profile.count - profile.missing;

  return (
    <div className="space-y-6 px-4 py-4">
      <div>
        <h2 className="text-lg leading-snug font-semibold break-words" dir="auto">
          {col.name}
        </h2>
        <p className="text-muted mt-0.5 text-sm">
          {TYPE_LABEL[col.type]}, calculé sur {formatNumber(profile.count)} ligne{profile.count > 1 ? "s" : ""} affichée
          {profile.count > 1 ? "s" : ""}
        </p>
      </div>

      <dl className="tabular border-rule-soft grid grid-cols-3 border-y py-3 text-sm">
        <Stat label="Remplies" value={formatNumber(filled)} />
        <Stat label="Vides" value={formatNumber(profile.missing)} />
        <Stat label="Distinctes" value={formatNumber(profile.distinct)} />
      </dl>

      {profile.numeric ? (
        <section>
          <h3 className="mb-3 text-sm font-semibold">Répartition</h3>
          <Histogram profile={profile} type={col.type} />
          <dl className="tabular mt-4 space-y-1.5 text-sm">
            <Row label="Moyenne" value={formatKey(col.type, profile.numeric.mean)} />
            <Row label="Médiane" value={formatKey(col.type, profile.numeric.median)} />
            {col.type === "number" && <Row label="Écart-type" value={formatNumber(profile.numeric.std)} />}
            {col.type === "number" && (
              <Row
                label="Coef. de variation"
                value={profile.numeric.mean ? pct(profile.numeric.std, Math.abs(profile.numeric.mean)) : "–"}
              />
            )}
          </dl>
        </section>
      ) : (
        filled > 0 && (
          <section>
            <h3 className="mb-3 text-sm font-semibold">Valeurs les plus fréquentes</h3>
            <ul className="space-y-2.5">
              {profile.top.map((t) => (
                <li key={t.value} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="truncate" dir="auto" title={t.value}>
                      {t.value}
                    </span>
                    <span className="tabular text-muted shrink-0">
                      {formatNumber(t.count)} <span className="text-faint">({pct(t.count, profile.count)})</span>
                    </span>
                  </div>
                  <div className="bg-rule-soft mt-1 h-1">
                    <div className="bg-accent/70 h-full" style={{ width: `${(t.count / profile.count) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-sm font-semibold">Filtrer</h3>
          {isFilterActive(filter) && (
            <button
              type="button"
              className="text-accent text-sm hover:underline"
              onClick={() => onFilter(col.index, undefined)}
            >
              Retirer le filtre
            </button>
          )}
        </div>
        {col.type === "text" ? (
          <TextFilter ds={ds} col={col} filter={filter} onFilter={(f) => onFilter(col.index, f)} />
        ) : (
          <RangeFilter ds={ds} col={col} filter={filter} onFilter={(f) => onFilter(col.index, f)} />
        )}
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold">Trier les lignes</h3>
        <div className="flex gap-2">
          {(["asc", "desc"] as const).map((d) => (
            <Button
              key={d}
              size="sm"
              aria-pressed={sortDir === d}
              className={sortDir === d ? "!border-accent bg-accent-soft text-accent" : ""}
              onClick={() => onSort(sortDir === d ? null : { col: col.index, dir: d })}
            >
              {col.type === "text"
                ? d === "asc"
                  ? "De A à Z"
                  : "De Z à A"
                : d === "asc"
                  ? "Croissant"
                  : "Décroissant"}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-rule-soft flex justify-between gap-2 border-b pb-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function TextFilter({
  ds,
  col,
  filter,
  onFilter,
}: {
  ds: Dataset;
  col: Column;
  filter: Filter | undefined;
  onFilter: (f: Filter | undefined) => void;
}) {
  const choices = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of ds.rows) {
      const v = r[col.index].trim();
      if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    if (counts.size > MAX_CHOICES) return null;
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [ds, col]);
  const [find, setFind] = useState("");

  if (!choices) {
    return (
      <label className="block text-sm">
        <span className="text-muted mb-1.5 block">Contient le texte</span>
        <input
          className={inputClass}
          value={filter?.kind === "contains" ? filter.text : ""}
          onChange={(e) => onFilter(e.target.value ? { kind: "contains", text: e.target.value } : undefined)}
          placeholder="Par exemple : Nouakchott"
          dir="auto"
        />
      </label>
    );
  }

  const selected = filter?.kind === "values" ? filter.values : [];
  const toggle = (v: string) => {
    const next = selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v];
    onFilter(next.length ? { kind: "values", values: next } : undefined);
  };
  const shown = find ? choices.filter(([v]) => normalize(v).includes(normalize(find))) : choices;

  return (
    <div>
      {choices.length > 10 && (
        <input
          className={`${inputClass} mb-2`}
          value={find}
          onChange={(e) => setFind(e.target.value)}
          placeholder="Chercher une valeur"
        />
      )}
      <fieldset className="border-rule max-h-64 overflow-y-auto rounded-sm border">
        <legend className="sr-only">Garder les lignes dont la valeur est</legend>
        {shown.map(([v, n]) => (
          <label
            key={v}
            className="border-rule-soft hover:bg-canvas flex cursor-pointer items-center gap-2.5 border-b px-3 py-2 text-sm last:border-b-0"
          >
            <input
              type="checkbox"
              className="accent-accent size-4"
              checked={selected.includes(v)}
              onChange={() => toggle(v)}
            />
            <span className="min-w-0 flex-1 truncate" dir="auto">
              {v}
            </span>
            <span className="tabular text-faint text-xs">{formatNumber(n)}</span>
          </label>
        ))}
        {shown.length === 0 && <p className="text-muted px-3 py-2 text-sm">Aucune valeur ne correspond.</p>}
      </fieldset>
    </div>
  );
}

function RangeFilter({
  ds,
  col,
  filter,
  onFilter,
}: {
  ds: Dataset;
  col: Column;
  filter: Filter | undefined;
  onFilter: (f: Filter | undefined) => void;
}) {
  const bounds = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const k of ds.keys) {
      const v = k[col.index];
      if (v === null) continue;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    return { min, max };
  }, [ds, col]);

  const cur = filter?.kind === "range" ? filter : { kind: "range" as const, min: null, max: null };
  const isDate = col.type === "date";
  const [text, setText] = useState(() => ({
    min: cur.min === null ? "" : isDate ? toIso(cur.min) : String(cur.min).replace(".", ","),
    max: cur.max === null ? "" : isDate ? toIso(cur.max) : String(cur.max).replace(".", ","),
  }));

  const update = (side: "min" | "max", raw: string) => {
    setText((t) => ({ ...t, [side]: raw }));
    const v = raw.trim() === "" ? null : isDate ? Date.parse(raw + "T00:00:00Z") : parseNumber(raw);
    if (raw.trim() !== "" && (v === null || Number.isNaN(v))) return;
    const next = { ...cur, [side]: v };
    onFilter(next.min === null && next.max === null ? undefined : next);
  };

  const invalid = (raw: string) => raw.trim() !== "" && !isDate && parseNumber(raw) === null;

  return (
    <div className="grid grid-cols-2 gap-3">
      {(["min", "max"] as const).map((side) => (
        <label key={side} className="block text-sm">
          <span className="text-muted mb-1.5 block">{side === "min" ? "À partir de" : "Jusqu'à"}</span>
          <input
            className={`${inputClass} tabular ${invalid(text[side]) ? "!border-danger" : ""}`}
            type={isDate ? "date" : "text"}
            inputMode={isDate ? undefined : "decimal"}
            value={text[side]}
            aria-invalid={invalid(text[side])}
            placeholder={Number.isFinite(bounds[side]) ? formatKey(col.type, bounds[side]) : ""}
            onChange={(e) => update(side, e.target.value)}
          />
        </label>
      ))}
      {(invalid(text.min) || invalid(text.max)) && (
        <p className="text-danger col-span-2 text-sm">Saisissez un nombre, par exemple 12,5.</p>
      )}
    </div>
  );
}

function toIso(t: number) {
  return new Date(t).toISOString().slice(0, 10);
}
