import Papa from "papaparse";
import { buildDataset, DataError, type Dataset } from "./data";

export const MAX_BYTES = 50 * 1024 * 1024;

export interface Workbook {
  fileName: string;
  sheets: { name: string; grid: string[][] }[];
}

function cellToText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? "" : v.toISOString().slice(0, 10);
  return String(v);
}

function parseCsv(file: File): Promise<string[][]> {
  return new Promise((resolve, reject) => {
    Papa.parse<string[]>(file, {
      skipEmptyLines: "greedy",
      complete: (res) => {
        if (res.data.length === 0) reject(new DataError("Le fichier est vide."));
        else resolve(res.data);
      },
      error: () => reject(new DataError("Le fichier n'a pas pu être lu. Vérifiez qu'il s'agit bien d'un CSV.")),
    });
  });
}

/** Lit un fichier CSV, TSV ou Excel. Les classeurs peuvent contenir plusieurs feuilles. */
export async function readFile(file: File): Promise<Workbook> {
  if (file.size === 0) throw new DataError("Le fichier est vide.");
  if (file.size > MAX_BYTES) {
    throw new DataError("Le fichier dépasse 50 Mo. Exportez une partie des données puis réessayez.");
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (ext === "xlsx") {
    const { default: readXlsxFile } = await import("read-excel-file/browser");
    let sheets;
    try {
      sheets = await readXlsxFile(file);
    } catch {
      throw new DataError("Ce classeur Excel n'a pas pu être lu. Enregistrez-le de nouveau au format .xlsx.");
    }
    const usable = sheets
      .map((s) => ({ name: s.sheet, grid: s.data.map((r) => r.map(cellToText)) }))
      .filter((s) => s.grid.some((r) => r.some((c) => c.trim() !== "")));
    if (usable.length === 0) throw new DataError("Toutes les feuilles du classeur sont vides.");
    return { fileName: file.name, sheets: usable };
  }

  if (ext === "xls") {
    throw new DataError(
      "Le format .xls (Excel 97-2003) n'est pas pris en charge. Enregistrez le fichier en .xlsx ou en .csv.",
    );
  }

  if (ext === "csv" || ext === "tsv" || ext === "txt" || file.type.includes("csv")) {
    const grid = await parseCsv(file);
    return { fileName: file.name, sheets: [{ name: "", grid }] };
  }

  throw new DataError(
    `Les fichiers .${ext || "inconnus"} ne sont pas pris en charge. Utilisez un fichier CSV ou Excel (.xlsx).`,
  );
}

export function sheetToDataset(wb: Workbook, sheetIndex: number): Dataset {
  const s = wb.sheets[sheetIndex];
  const ds = buildDataset(s.grid, wb.fileName, s.name || undefined);
  if (ds.rows.length === 0) throw new DataError("Le fichier ne contient que la ligne d'en-têtes, sans données.");
  return ds;
}
