"use client";

import { useState } from "react";
import type { Dataset } from "@/lib/data";
import { DataError } from "@/lib/data";
import { readFile, sheetToDataset, type Workbook } from "@/lib/load";
import { SAMPLE_NAME, sampleGrid } from "@/lib/sample";
import { Welcome } from "@/components/Welcome";
import { Explorer } from "@/components/Explorer";

type State = { status: "idle" } | { status: "loading"; name: string } | { status: "error"; message: string };

function messageOf(e: unknown) {
  return e instanceof DataError
    ? e.message
    : "Une erreur inattendue s'est produite pendant la lecture. Réessayez avec un autre fichier.";
}

export default function Home() {
  const [state, setState] = useState<State>({ status: "idle" });
  const [wb, setWb] = useState<Workbook | null>(null);
  const [sheet, setSheet] = useState(0);
  const [ds, setDs] = useState<Dataset | null>(null);
  const [version, setVersion] = useState(0);

  const open = (book: Workbook, index: number) => {
    const next = sheetToDataset(book, index);
    setWb(book);
    setSheet(index);
    setDs(next);
    setVersion((v) => v + 1);
    setState({ status: "idle" });
  };

  const onFile = async (file: File) => {
    setState({ status: "loading", name: file.name });
    try {
      const book = await readFile(file);
      open(book, 0);
    } catch (e) {
      setState({ status: "error", message: messageOf(e) });
    }
  };

  const onSample = () => {
    open({ fileName: SAMPLE_NAME, sheets: [{ name: "", grid: sampleGrid() }] }, 0);
  };

  const onSheet = (i: number) => {
    if (!wb) return;
    try {
      open(wb, i);
    } catch (e) {
      setState({ status: "error", message: messageOf(e) });
    }
  };

  if (!ds || !wb) {
    return (
      <div className="min-h-dvh">
        <header className="border-rule bg-paper border-b py-3">
          <p className="mx-auto max-w-3xl px-5 text-[15px] font-semibold tracking-[-0.01em]">Recherche de données</p>
        </header>
        <Welcome
          status={state.status}
          loadingName={state.status === "loading" ? state.name : undefined}
          error={state.status === "error" ? state.message : undefined}
          onFile={onFile}
          onSample={onSample}
        />
      </div>
    );
  }

  return (
    <Explorer
      key={version}
      ds={ds}
      wb={wb}
      sheet={sheet}
      onSheet={onSheet}
      onFile={onFile}
      loading={state.status === "loading"}
      error={state.status === "error" ? state.message : undefined}
    />
  );
}
