import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong border border-accent hover:border-accent-strong",
  secondary: "bg-paper text-ink border border-rule hover:border-faint",
  ghost: "text-muted hover:text-ink hover:bg-rule-soft border border-transparent",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" }) {
  const sizing = size === "sm" ? "h-8 px-2.5 text-[13px] gap-1.5" : "h-10 px-4 text-sm gap-2";
  return (
    <button
      type="button"
      className={`inline-flex shrink-0 items-center justify-center rounded-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${sizing} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

/** Champ texte ou nombre, même hauteur que les boutons. */
export const inputClass =
  "h-10 w-full rounded-sm border border-rule bg-paper px-3 text-sm text-ink placeholder:text-faint hover:border-faint focus:border-accent focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-accent/20";
