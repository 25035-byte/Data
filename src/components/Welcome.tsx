"use client";

import { useRef, useState } from "react";
import { Button } from "./ui";
import { UploadIcon } from "./Icons";

interface Props {
  status: "idle" | "loading" | "error";
  loadingName?: string;
  error?: string;
  onFile: (file: File) => void;
  onSample: () => void;
}

export const ACCEPT = ".csv,.tsv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export function Welcome({ status, loadingName, error, onFile, onSample }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const loading = status === "loading";

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pt-10 pb-16 sm:pt-20">
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.01em] sm:text-[34px]">
        Explorez un fichier de données
      </h1>
      <p className="text-muted mt-3 max-w-[58ch]">
        Importez un CSV ou un classeur Excel pour rechercher, filtrer et trier ses lignes, et voir la répartition de
        chaque colonne. Le fichier est lu dans votre navigateur : il n&apos;est envoyé nulle part.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!loading) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files[0];
          if (f && !loading) onFile(f);
        }}
        className={`bg-paper relative mt-8 overflow-hidden rounded-md border transition-colors ${
          over ? "border-accent" : "border-rule"
        }`}
      >
        {/* Quadrillage de tableur : annonce ce que l'outil manipule. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--color-rule-soft) 1px, transparent 1px), linear-gradient(to bottom, var(--color-rule-soft) 1px, transparent 1px)",
            backgroundSize: "112px 32px",
            maskImage: "linear-gradient(to bottom, black, transparent 85%)",
          }}
        />
        <div className={`relative px-6 py-12 sm:px-10 sm:py-16 ${over ? "bg-accent-soft/60" : ""}`}>
          {loading ? (
            <div role="status" aria-live="polite">
              <p className="text-lg font-medium">Lecture du fichier…</p>
              <p className="text-muted mt-1 truncate text-sm">{loadingName}</p>
              <div className="bg-rule-soft mt-6 h-1 w-full max-w-sm overflow-hidden rounded-full">
                <div className="bg-accent h-full w-1/3 animate-[slide_1.1s_ease-in-out_infinite] rounded-full" />
              </div>
            </div>
          ) : (
            <>
              <p className="text-lg font-medium">
                {over ? "Relâchez pour ouvrir le fichier" : "Déposez votre fichier ici"}
              </p>
              <p className="text-muted mt-1 text-sm">
                CSV, TSV ou Excel (.xlsx), jusqu&apos;à 50 Mo. La première ligne doit contenir les noms des colonnes.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button variant="primary" onClick={() => input.current?.click()}>
                  <UploadIcon />
                  Choisir un fichier
                </Button>
                <Button onClick={onSample}>Ouvrir l&apos;exemple</Button>
              </div>
            </>
          )}
        </div>
      </div>

      {status === "error" && error && (
        <div role="alert" className="border-danger/30 bg-danger-soft mt-4 rounded-md border px-4 py-3 text-sm">
          <p className="text-danger font-medium">Impossible d&apos;ouvrir ce fichier</p>
          <p className="text-ink mt-0.5">{error}</p>
        </div>
      )}

      <p className="text-faint mt-6 text-[13px]">
        L&apos;exemple contient 140 lots fictifs de comprimés de metformine 500 mg et leurs résultats de contrôle
        qualité.
      </p>

      <input
        ref={input}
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
    </main>
  );
}
