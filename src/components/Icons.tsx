type P = { className?: string };

const base = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const SearchIcon = ({ className }: P) => (
  <svg {...base} className={className}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);

export const CloseIcon = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
);

export const UploadIcon = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M8 10.5V2.5M5 5.5l3-3 3 3M2.5 10v3.5h11V10" />
  </svg>
);

export const DownloadIcon = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M8 2.5v8M5 7.5l3 3 3-3M2.5 10v3.5h11V10" />
  </svg>
);

export const ColumnsIcon = ({ className }: P) => (
  <svg {...base} className={className}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="1" />
    <path d="M6.2 2.5v11M9.8 2.5v11" />
  </svg>
);

export const SortIcon = ({ dir, className }: P & { dir: "asc" | "desc" | null }) => (
  <svg {...base} className={className}>
    <path d="M5.5 6.5 8 4l2.5 2.5" opacity={dir === "desc" ? 0.3 : 1} />
    <path d="M5.5 9.5 8 12l2.5-2.5" opacity={dir === "asc" ? 0.3 : 1} />
  </svg>
);

export const ChevronIcon = ({ className, flip }: P & { flip?: boolean }) => (
  <svg {...base} className={className} style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);
