"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { formatKey, formatNumber, type Dataset } from "@/lib/data";
import {
  applyView,
  buildSearchIndex,
  isFilterActive,
  toCsv,
  type Filter,
  type Filters,
  type Sort,
} from "@/lib/analyse";
import type { Workbook } from "@/lib/load";
import { DataTable, RowList } from "./DataTable";
import { ColumnPanel } from "./ColumnPanel";
import { Button, inputClass } from "./ui";
import { ChevronIcon, CloseIcon, ColumnsIcon, DownloadIcon, SearchIcon, UploadIcon } from "./Icons";
import { ACCEPT } from "./Welcome";

interface Props {
  ds: Dataset;
  wb: Workbook;
  sheet: number;
  onSheet: (i: number) => void;
  onFile: (f: File) => void;
  loading: boolean;
  error?: string;
}

const PAGE_SIZES = [25, 50, 100];

export function Explorer({ ds, wb, sheet, onSheet, onFile, loading, error }: Props) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const [sort, setSort] = useState<Sort | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "table">("list");
  const fileInput = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const index = useMemo(() => buildSearchIndex(ds), [ds]);
  const dQuery = useDeferredValue(query);
  const dFilters = useDeferredValue(filters);
  const rowIdx = useMemo(() => applyView(ds, index, dQuery, dFilters, sort), [ds, index, dQuery, dFilters, sort]);
  const stale = dQuery !== query || dFilters !== filters;

  const pages = Math.max(1, Math.ceil(rowIdx.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const pageRows = rowIdx.slice(safePage * pageSize, safePage * pageSize + pageSize);

  // Revenir en haut du tableau quand la page change.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [safePage, pageSize]);

  // Fermer le panneau mobile avec Échap.
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheetOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  const activeFilters = Object.entries(filters).filter(([, f]) => isFilterActive(f));
  const hasConstraints = activeFilters.length > 0 || query.trim() !== "";

  const setFilter = (col: number, f: Filter | undefined) => {
    setPage(0);
    setFilters((prev) => {
      const next = { ...prev };
      if (f) next[col] = f;
      else delete next[col];
      return next;
    });
  };

  const cycleSort = (col: number) => {
    setPage(0);
    setSort((s) => (s?.col !== col ? { col, dir: "asc" } : s.dir === "asc" ? { col, dir: "desc" } : null));
  };

  const selectColumn = (col: number | null) => {
    setSelected(col);
    if (col !== null) setSheetOpen(true);
  };

  const clearAll = () => {
    setQuery("");
    setFilters({});
    setPage(0);
  };

  const exportCsv = () => {
    const blob = new Blob([toCsv(ds, rowIdx)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const base = ds.fileName.replace(/\.[^.]+$/, "");
    a.href = url;
    a.download = `${base}${hasConstraints ? "-filtre" : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const panel = (onClose?: () => void) => (
    <ColumnPanel
      ds={ds}
      rowIdx={rowIdx}
      selected={selected}
      filters={filters}
      sort={sort}
      onSelect={setSelected}
      onFilter={setFilter}
      onSort={(s) => {
        setPage(0);
        setSort(s);
      }}
      onClose={onClose}
    />
  );

  return (
    <div className="flex h-dvh flex-col">
      {/* Barre du haut : le fichier ouvert et ce qu'on peut en faire. */}
      <header className="border-rule bg-paper flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5 sm:px-5">
        <p className="text-[15px] font-semibold tracking-[-0.01em]">Recherche de données</p>
        <span className="bg-rule hidden h-5 w-px sm:block" aria-hidden />
        <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <span className="truncate font-medium" title={ds.fileName}>
            {ds.fileName}
          </span>
          {wb.sheets.length > 1 && (
            <select
              aria-label="Feuille du classeur"
              className="border-rule bg-paper h-8 rounded-sm border px-2 text-sm"
              value={sheet}
              onChange={(e) => onSheet(Number(e.target.value))}
            >
              {wb.sheets.map((s, i) => (
                <option key={i} value={i}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <span className="text-muted hidden shrink-0 md:inline">
            {formatNumber(ds.rows.length)} lignes, {ds.columns.length} colonnes
          </span>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={exportCsv} disabled={rowIdx.length === 0}>
            <DownloadIcon />
            <span>
              Exporter<span className="hidden sm:inline"> {hasConstraints ? "la sélection" : "en CSV"}</span>
            </span>
          </Button>
          <Button size="sm" variant="ghost" onClick={() => fileInput.current?.click()} disabled={loading}>
            <UploadIcon />
            <span className="hidden sm:inline">{loading ? "Lecture…" : "Changer de fichier"}</span>
            <span className="sm:hidden">Fichier</span>
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
        </div>
      </header>

      {error && (
        <div role="alert" className="border-danger/30 bg-danger-soft shrink-0 border-b px-5 py-2 text-sm">
          <span className="text-danger font-medium">Le nouveau fichier n&apos;a pas été ouvert. </span>
          {error}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <section className="flex min-w-0 flex-1 flex-col">
          {/* Recherche et filtres actifs */}
          <div className="border-rule bg-paper shrink-0 space-y-2.5 border-b px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <div className="relative max-w-xl flex-1">
                <SearchIcon className="text-faint pointer-events-none absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Rechercher dans toutes les colonnes"
                  aria-label="Rechercher dans toutes les colonnes"
                  className={`${inputClass} ps-9`}
                  dir="auto"
                />
              </div>
              <Button className="lg:hidden" onClick={() => setSheetOpen(true)} aria-label="Colonnes et filtres">
                <ColumnsIcon />
                <span className="hidden sm:inline">Colonnes</span>
                {activeFilters.length > 0 && (
                  <span className="tabular bg-accent rounded-sm px-1.5 text-xs text-white">{activeFilters.length}</span>
                )}
              </Button>
              <p className="tabular text-muted ms-auto hidden shrink-0 text-sm sm:block" aria-live="polite">
                <span className={`text-ink font-medium ${stale ? "opacity-50" : ""}`}>
                  {formatNumber(rowIdx.length)}
                </span>
                {hasConstraints && <> sur {formatNumber(ds.rows.length)}</>} ligne{rowIdx.length > 1 ? "s" : ""}
              </p>
            </div>

            {/* Téléphone : nombre de lignes et choix fiches / tableau. */}
            <div className="flex items-center justify-between gap-3 sm:hidden">
              <p className="tabular text-muted text-sm" aria-live="polite">
                <span className={`text-ink font-medium ${stale ? "opacity-50" : ""}`}>
                  {formatNumber(rowIdx.length)}
                </span>
                {hasConstraints && <> sur {formatNumber(ds.rows.length)}</>} ligne{rowIdx.length > 1 ? "s" : ""}
              </p>
              <div role="group" aria-label="Affichage" className="border-rule flex rounded-sm border p-0.5 text-[13px]">
                {(["list", "table"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={mobileView === v}
                    onClick={() => setMobileView(v)}
                    className={`rounded-[3px] px-2.5 py-1 ${mobileView === v ? "bg-ink text-white" : "text-muted"}`}
                  >
                    {v === "list" ? "Fiches" : "Tableau"}
                  </button>
                ))}
              </div>
            </div>

            {(activeFilters.length > 0 || sort) && (
              <ul className="flex flex-wrap items-center gap-2 text-[13px]">
                {activeFilters.map(([c, f]) => {
                  const col = ds.columns[Number(c)];
                  return (
                    <li
                      key={c}
                      className="border-accent/30 bg-accent-soft text-accent flex items-center rounded-sm border"
                    >
                      <button
                        type="button"
                        className="py-1 ps-2.5 pe-1 text-start"
                        onClick={() => selectColumn(col.index)}
                      >
                        <span className="font-medium">{col.name}</span> : {describeFilter(f, col.type)}
                      </button>
                      <button
                        type="button"
                        className="hover:text-accent-strong px-1.5 py-1.5"
                        aria-label={`Retirer le filtre sur ${col.name}`}
                        onClick={() => setFilter(col.index, undefined)}
                      >
                        <CloseIcon className="size-3.5" />
                      </button>
                    </li>
                  );
                })}
                {sort && (
                  <li className="border-rule bg-canvas text-muted flex items-center rounded-sm border">
                    <span className="py-1 ps-2.5 pe-1">
                      Trié par <span className="text-ink font-medium">{ds.columns[sort.col].name}</span>,{" "}
                      {sort.dir === "asc" ? "ordre croissant" : "ordre décroissant"}
                    </span>
                    <button
                      type="button"
                      className="hover:text-ink px-1.5 py-1.5"
                      aria-label="Annuler le tri"
                      onClick={() => setSort(null)}
                    >
                      <CloseIcon className="size-3.5" />
                    </button>
                  </li>
                )}
                {activeFilters.length > 1 && (
                  <li>
                    <button
                      type="button"
                      className="text-muted hover:text-ink px-1 py-1 underline-offset-2 hover:underline"
                      onClick={() => setFilters({})}
                    >
                      Retirer tous les filtres
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Tableau */}
          <div ref={scroller} className="bg-paper relative min-h-0 flex-1 overflow-auto">
            {rowIdx.length === 0 ? (
              <div className="mx-auto max-w-md px-6 py-16 text-center">
                <p className="font-medium">Aucune ligne ne correspond</p>
                <p className="text-muted mt-1 text-sm">
                  {query.trim() ? (
                    <>
                      Aucune ligne ne contient « {query.trim()} »{activeFilters.length ? " avec ces filtres" : ""}.{" "}
                    </>
                  ) : (
                    "Les filtres actuels excluent toutes les lignes. "
                  )}
                  Essayez un autre terme ou retirez un filtre.
                </p>
                <Button className="mt-5" onClick={clearAll}>
                  Effacer la recherche et les filtres
                </Button>
              </div>
            ) : (
              <>
                {mobileView === "list" && (
                  <div className="sm:hidden">
                    <RowList ds={ds} pageRows={pageRows} query={dQuery} selected={selected} />
                  </div>
                )}
                <div className={mobileView === "list" ? "hidden sm:block" : ""}>
                  <DataTable
                    ds={ds}
                    rowIdx={rowIdx}
                    pageRows={pageRows}
                    query={dQuery}
                    filters={filters}
                    sort={sort}
                    selected={selected}
                    onSelect={selectColumn}
                    onSort={cycleSort}
                  />
                </div>
              </>
            )}
          </div>

          {/* Pagination */}
          {rowIdx.length > 0 && (
            <footer className="tabular border-rule bg-paper flex shrink-0 flex-wrap items-center justify-between gap-3 border-t px-4 py-2 text-sm sm:px-5">
              <p className="text-muted">
                Lignes {formatNumber(safePage * pageSize + 1)} à{" "}
                {formatNumber(Math.min(rowIdx.length, (safePage + 1) * pageSize))} sur {formatNumber(rowIdx.length)}
              </p>
              <div className="flex items-center gap-2">
                <label className="text-muted hidden items-center gap-2 sm:flex">
                  Par page
                  <select
                    className="border-rule bg-paper text-ink h-8 rounded-sm border px-2"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(0);
                    }}
                  >
                    {PAGE_SIZES.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <Button
                  size="sm"
                  onClick={() => setPage(safePage - 1)}
                  disabled={safePage === 0}
                  aria-label="Page précédente"
                >
                  <ChevronIcon flip />
                </Button>
                <span className="text-muted min-w-16 text-center">
                  {safePage + 1} / {pages}
                </span>
                <Button
                  size="sm"
                  onClick={() => setPage(safePage + 1)}
                  disabled={safePage >= pages - 1}
                  aria-label="Page suivante"
                >
                  <ChevronIcon />
                </Button>
              </div>
            </footer>
          )}
        </section>

        {/* Panneau des colonnes : fixe sur grand écran, en tiroir sur mobile et tablette. */}
        <aside
          className="border-rule bg-paper hidden w-[340px] shrink-0 border-s lg:block"
          aria-label="Détail des colonnes"
        >
          {panel()}
        </aside>
      </div>

      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Colonnes et filtres">
          <button
            type="button"
            aria-label="Fermer"
            className="bg-ink/30 absolute inset-0"
            onClick={() => setSheetOpen(false)}
          />
          <div className="bg-paper absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-md shadow-[0_-8px_24px_rgba(27,35,48,0.12)] sm:inset-y-0 sm:start-auto sm:end-0 sm:max-h-none sm:w-[380px] sm:rounded-none">
            {panel(() => setSheetOpen(false))}
          </div>
        </div>
      )}
    </div>
  );
}

function describeFilter(f: Filter, type: "number" | "date" | "text"): string {
  if (f.kind === "values") return f.values.length === 1 ? f.values[0] : `${f.values.length} valeurs`;
  if (f.kind === "contains") return `contient « ${f.text} »`;
  if (f.min !== null && f.max !== null) return `${formatKey(type, f.min)} à ${formatKey(type, f.max)}`;
  if (f.min !== null) return `à partir de ${formatKey(type, f.min)}`;
  return `jusqu'à ${formatKey(type, f.max!)}`;
}
