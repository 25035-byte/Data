import type { Column, Dataset } from "./data";

export type Filter =
  | { kind: "range"; min: number | null; max: number | null }
  | { kind: "values"; values: string[] }
  | { kind: "contains"; text: string };

export type Filters = Record<number, Filter>;

export interface Sort {
  col: number;
  dir: "asc" | "desc";
}

/** Minuscules, sans accents : « Nouakchott » trouve « NOUAKCHOTT » et « é » trouve « e ». */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function buildSearchIndex(ds: Dataset): string[] {
  return ds.rows.map((r) => normalize(r.join("\u0001")));
}

export function isFilterActive(f: Filter | undefined): boolean {
  if (!f) return false;
  if (f.kind === "range") return f.min !== null || f.max !== null;
  if (f.kind === "values") return f.values.length > 0;
  return f.text.trim() !== "";
}

export function applyView(ds: Dataset, index: string[], query: string, filters: Filters, sort: Sort | null): number[] {
  const q = normalize(query.trim());
  const terms = q ? q.split(/\s+/) : [];
  // Chaque filtre actif devient un test sur une ligne.
  const tests: ((i: number) => boolean)[] = Object.entries(filters)
    .filter(([, f]) => isFilterActive(f))
    .map(([c, f]) => {
      const col = Number(c);
      if (f.kind === "values") {
        const set = new Set(f.values);
        return (i) => set.has(ds.rows[i][col].trim());
      }
      if (f.kind === "contains") {
        const needle = normalize(f.text.trim());
        return (i) => normalize(ds.rows[i][col]).includes(needle);
      }
      return (i) => {
        const v = ds.keys[i][col];
        return v !== null && (f.min === null || v >= f.min) && (f.max === null || v <= f.max);
      };
    });

  const out: number[] = [];
  outer: for (let i = 0; i < ds.rows.length; i++) {
    for (const t of terms) if (!index[i].includes(t)) continue outer;
    for (const test of tests) if (!test(i)) continue outer;
    out.push(i);
  }

  if (sort) {
    const col = ds.columns[sort.col];
    const dir = sort.dir === "asc" ? 1 : -1;
    const collator = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });
    out.sort((a, b) => {
      if (col.type === "text") {
        const va = ds.rows[a][col.index];
        const vb = ds.rows[b][col.index];
        // Les cellules vides vont toujours à la fin.
        if (!va.trim() || !vb.trim()) return !va.trim() && !vb.trim() ? 0 : !va.trim() ? 1 : -1;
        return collator.compare(va, vb) * dir;
      }
      const ka = ds.keys[a][col.index];
      const kb = ds.keys[b][col.index];
      if (ka === null || kb === null) return ka === kb ? 0 : ka === null ? 1 : -1;
      return (ka - kb) * dir;
    });
  }
  return out;
}

export interface Profile {
  count: number;
  missing: number;
  distinct: number;
  numeric?: {
    min: number;
    max: number;
    mean: number;
    median: number;
    std: number;
    bins: { from: number; to: number; count: number }[];
  };
  top: { value: string; count: number }[];
}

export function profileColumn(ds: Dataset, col: Column, rowIdx: number[], binCount?: number): Profile {
  const counts = new Map<string, number>();
  const nums: number[] = [];
  let missing = 0;
  for (const i of rowIdx) {
    const raw = ds.rows[i][col.index].trim();
    if (!raw) {
      missing++;
      continue;
    }
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
    if (col.type !== "text") {
      const k = ds.keys[i][col.index];
      if (k !== null) nums.push(k);
    }
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([value, count]) => ({ value, count }));

  const profile: Profile = { count: rowIdx.length, missing, distinct: counts.size, top };

  if (col.type !== "text" && nums.length > 0) {
    nums.sort((a, b) => a - b);
    const n = nums.length;
    const mean = nums.reduce((s, v) => s + v, 0) / n;
    const median = n % 2 ? nums[(n - 1) / 2] : (nums[n / 2 - 1] + nums[n / 2]) / 2;
    const std = Math.sqrt(nums.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, n - 1));
    const min = nums[0];
    const max = nums[n - 1];
    const k = binCount ?? Math.min(20, Math.max(5, Math.ceil(Math.log2(n) + 1)));
    const width = (max - min) / k || 1;
    const bins = Array.from({ length: k }, (_, b) => ({ from: min + b * width, to: min + (b + 1) * width, count: 0 }));
    for (const v of nums) bins[Math.min(k - 1, Math.floor((v - min) / width))].count++;
    profile.numeric = { min, max, mean, median, std, bins };
  }
  return profile;
}

export function toCsv(ds: Dataset, rowIdx: number[]): string {
  const esc = (v: string) => (/[";\n\r,]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [ds.columns.map((c) => esc(c.name)).join(",")];
  for (const i of rowIdx) lines.push(ds.rows[i].map(esc).join(","));
  return "\ufeff" + lines.join("\r\n");
}
