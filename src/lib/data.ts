export type ColumnType = "number" | "date" | "text";

export interface Column {
  index: number;
  name: string;
  type: ColumnType;
}

export interface Dataset {
  fileName: string;
  sheetName?: string;
  columns: Column[];
  /** Valeurs brutes, toujours en texte. */
  rows: string[][];
  /** Valeur triable par colonne : nombre, horodatage ou null. */
  keys: (number | null)[][];
}

const NBSP = /[\s\u00a0\u202f]/g;

/** Lit un nombre écrit à la française ou à l'anglaise : « 1 234,5 », « 1,234.5 », « 12.5 ». */
export function parseNumber(raw: string): number | null {
  let s = raw.trim();
  if (!s) return null;
  s = s.replace(NBSP, "");
  if (s.endsWith("%")) s = s.slice(0, -1);
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma !== -1 && lastDot !== -1) {
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma !== -1) {
    // « 1,5 » = décimal ; « 1,234,567 » = milliers
    s = /^-?\d{1,3}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Dates ISO (2025-03-14) ou jour/mois/année (14/03/2025). */
export function parseDate(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(s);
  if (m) {
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
    return Number.isNaN(t) || +m[2] > 12 || +m[3] > 31 ? null : t;
  }
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (m) {
    if (+m[2] > 12 || +m[1] > 31) return null;
    return Date.UTC(+m[3], +m[2] - 1, +m[1]);
  }
  return null;
}

function inferType(values: string[]): ColumnType {
  const filled = values.filter((v) => v.trim() !== "").slice(0, 1000);
  if (filled.length === 0) return "text";
  const ratio = (fn: (v: string) => number | null) =>
    filled.reduce((acc, v) => acc + (fn(v) === null ? 0 : 1), 0) / filled.length;
  if (ratio(parseNumber) >= 0.95) return "number";
  if (ratio(parseDate) >= 0.95) return "date";
  return "text";
}

/** Construit un jeu de données à partir d'une grille (1re ligne = en-têtes). */
export function buildDataset(grid: string[][], fileName: string, sheetName?: string): Dataset {
  const nonEmpty = grid.filter((r) => r.some((c) => c.trim() !== ""));
  if (nonEmpty.length === 0) throw new DataError("Le fichier est vide.");
  const header = nonEmpty[0];
  const body = nonEmpty.slice(1);
  const width = Math.max(header.length, ...body.slice(0, 2000).map((r) => r.length));

  const seen = new Map<string, number>();
  const names = Array.from({ length: width }, (_, i) => {
    const base = (header[i] ?? "").trim() || `Colonne ${i + 1}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base} (${n + 1})`;
  });

  const rows = body.map((r) => {
    const out = r.slice(0, width).map((c) => c ?? "");
    while (out.length < width) out.push("");
    return out;
  });

  const columns: Column[] = names.map((name, index) => ({
    index,
    name,
    type: inferType(rows.map((r) => r[index])),
  }));

  const keys = rows.map((r) =>
    columns.map((c) =>
      c.type === "number" ? parseNumber(r[c.index]) : c.type === "date" ? parseDate(r[c.index]) : null,
    ),
  );

  return { fileName, sheetName, columns, rows, keys };
}

export class DataError extends Error {}

export const TYPE_LABEL: Record<ColumnType, string> = {
  number: "Nombre",
  date: "Date",
  text: "Texte",
};

const numberFmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });
const dateFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", dateStyle: "medium" });

export function formatNumber(n: number): string {
  return numberFmt.format(n);
}

export function formatKey(type: ColumnType, v: number): string {
  return type === "date" ? dateFmt.format(v) : numberFmt.format(v);
}
