/**
 * Jeu d'exemple fictif : contrôle qualité de lots de comprimés de metformine 500 mg.
 * Généré de façon déterministe pour que l'exemple soit toujours le même.
 */
export const SAMPLE_NAME = "controle-qualite-metformine-exemple.csv";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function sampleGrid(): string[][] {
  const rand = rng(2025);
  const gauss = (mean: number, sd: number) => {
    const u = Math.max(rand(), 1e-9);
    const v = rand();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const fr = (n: number, d = 1) => n.toFixed(d).replace(".", ",");

  const fabricants = [
    { nom: "Laboratoire Atlas", pays: "Maroc", bias: 0 },
    { nom: "Medipharm Sahel", pays: "Sénégal", bias: -1.2 },
    { nom: "Indus Generics", pays: "Inde", bias: 0.4 },
    { nom: "Nilus Pharma", pays: "Égypte", bias: -0.6 },
    { nom: "Carthage Santé", pays: "Tunisie", bias: 0.2 },
  ];

  const header = [
    "Lot",
    "Date d'analyse",
    "Fabricant",
    "Pays d'origine",
    "Masse moyenne (mg)",
    "Dureté (N)",
    "Friabilité (%)",
    "Désagrégation (min)",
    "Dissolution 30 min (%)",
    "Teneur en metformine (%)",
    "Résultat",
  ];

  const rows: string[][] = [header];
  const start = Date.UTC(2025, 1, 3);
  for (let i = 0; i < 140; i++) {
    const f = pick(fabricants);
    const date = new Date(start + Math.floor(rand() * 125) * 86400000);
    const masse = gauss(550, 7);
    const durete = gauss(118, 14);
    const friab = Math.max(0.05, gauss(0.35, 0.18));
    const desag = Math.max(2, gauss(8.5, 2.8));
    const dissol = Math.min(101, gauss(91 + f.bias * 3, 4.5));
    const teneur = gauss(100 + f.bias, 2.2);
    const ok = teneur >= 95 && teneur <= 105 && dissol >= 80 && friab <= 1 && desag <= 15;
    rows.push([
      `MET-${String(2501 + i)}-${f.nom.slice(0, 2).toUpperCase()}`,
      `${String(date.getUTCDate()).padStart(2, "0")}/${String(date.getUTCMonth() + 1).padStart(2, "0")}/${date.getUTCFullYear()}`,
      f.nom,
      f.pays,
      fr(masse),
      fr(durete, 0),
      fr(friab, 2),
      fr(desag),
      fr(dissol),
      fr(teneur),
      ok ? "Conforme" : "Non conforme",
    ]);
  }
  return rows;
}
