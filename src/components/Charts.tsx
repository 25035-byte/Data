import { formatKey, formatNumber, type ColumnType } from "@/lib/data";
import type { Profile } from "@/lib/analyse";

/** Petite répartition affichée sous chaque en-tête de colonne. */
export function Spark({ profile, type }: { profile: Profile; type: ColumnType }) {
  const w = 96;
  const h = 18;
  if (profile.numeric) {
    const bins = profile.numeric.bins;
    const max = Math.max(...bins.map((b) => b.count), 1);
    const bw = w / bins.length;
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="block">
        {bins.map((b, i) => {
          const bh = b.count === 0 ? 0 : Math.max(1.5, (b.count / max) * h);
          return (
            <rect
              key={i}
              x={i * bw + 0.5}
              y={h - bh}
              width={bw - 1}
              height={bh}
              fill="var(--color-accent)"
              opacity={0.55}
            />
          );
        })}
      </svg>
    );
  }
  if (type !== "text" || profile.count === 0) return <div style={{ height: h }} />;
  // Texte : part des valeurs les plus fréquentes, de la plus grande à la plus petite.
  const filled = profile.count - profile.missing;
  let x = 0;
  const top = profile.top.slice(0, 4);
  const shades = [0.75, 0.5, 0.35, 0.22];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="block">
      <rect x={0} y={h - 6} width={w} height={6} fill="var(--color-rule-soft)" />
      {filled > 0 &&
        top.map((t, i) => {
          const tw = (t.count / profile.count) * w;
          const el = (
            <rect
              key={i}
              x={x}
              y={h - 6}
              width={Math.max(0, tw - 1)}
              height={6}
              fill="var(--color-accent)"
              opacity={shades[i]}
            />
          );
          x += tw;
          return el;
        })}
    </svg>
  );
}

export function Histogram({ profile, type }: { profile: Profile; type: ColumnType }) {
  const num = profile.numeric;
  if (!num) return null;
  const w = 280;
  const h = 96;
  const max = Math.max(...num.bins.map((b) => b.count), 1);
  const bw = w / num.bins.length;
  return (
    <figure>
      <svg
        viewBox={`0 0 ${w} ${h + 1}`}
        className="block w-full"
        role="img"
        aria-label={`Répartition de ${formatKey(type, num.min)} à ${formatKey(type, num.max)}`}
      >
        {num.bins.map((b, i) => {
          const bh = b.count === 0 ? 0 : Math.max(2, (b.count / max) * h);
          return (
            <rect key={i} x={i * bw + 1} y={h - bh} width={bw - 2} height={bh} fill="var(--color-accent)" opacity={0.7}>
              <title>{`${formatKey(type, b.from)} – ${formatKey(type, b.to)} : ${b.count} ligne${b.count > 1 ? "s" : ""}`}</title>
            </rect>
          );
        })}
        <line x1={0} x2={w} y1={h + 0.5} y2={h + 0.5} stroke="var(--color-rule)" />
      </svg>
      <figcaption className="tabular text-muted mt-1.5 flex justify-between text-xs">
        <span>{formatKey(type, num.min)}</span>
        <span>{formatKey(type, num.max)}</span>
      </figcaption>
    </figure>
  );
}

export function pct(n: number, total: number) {
  if (total === 0) return "0 %";
  const p = (n / total) * 100;
  return `${formatNumber(p < 10 ? Math.round(p * 10) / 10 : Math.round(p))} %`;
}
