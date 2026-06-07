"use client";
import type { RoomStyle } from "@/types";

/**
 * Rooms have no photo field in the API, so each room style gets a distinctive,
 * deterministic decorative panel — a layered gradient plus a line motif — that
 * keeps the catalogue looking intentional rather than empty.
 */

const STYLE_META: Record<
  RoomStyle,
  { label: string; from: string; via: string; to: string; accent: string }
> = {
  Standard: {
    label: "Standard",
    from: "#1e293b",
    via: "#243245",
    to: "#0f172a",
    accent: "#94a3b8",
  },
  Deluxe: {
    label: "Deluxe",
    from: "#27313f",
    via: "#3a2f23",
    to: "#1a1f29",
    accent: "#fbbf24",
  },
  FamilySuite: {
    label: "Family Suite",
    from: "#1f2e2b",
    via: "#26403a",
    to: "#0f1a18",
    accent: "#34d399",
  },
  BusinessSuite: {
    label: "Business Suite",
    from: "#1e2436",
    via: "#2a2140",
    to: "#11101c",
    accent: "#a78bfa",
  },
};

export function styleLabel(style: RoomStyle): string {
  return STYLE_META[style]?.label ?? style;
}

export default function RoomVisual({
  style,
  className = "",
  seed = 0,
}: {
  style: RoomStyle;
  className?: string;
  seed?: number;
}) {
  const m = STYLE_META[style] ?? STYLE_META.Standard;
  // small deterministic variation so adjacent cards aren't identical
  const shift = (seed % 5) * 6;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${m.from} 0%, ${m.via} ${
          45 + shift
        }%, ${m.to} 100%)`,
      }}
    >
      {/* faint architectural line motif */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.18]"
        viewBox="0 0 400 220"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <defs>
          <linearGradient id={`g-${style}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={m.accent} stopOpacity="0.9" />
            <stop offset="100%" stopColor={m.accent} stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <g stroke={`url(#g-${style})`} strokeWidth="1" fill="none">
          <path d={`M${20 + shift} 200 L${20 + shift} 60 L120 20 L120 200`} />
          <path d="M120 200 L120 80 L230 50 L230 200" />
          <path d="M230 200 L230 70 L360 30 L360 200" />
          <line x1="0" y1="200" x2="400" y2="200" />
          <line x1="0" y1="150" x2="400" y2="150" strokeOpacity="0.5" />
        </g>
      </svg>

      {/* soft glow */}
      <div
        className="absolute -top-10 -right-10 h-32 w-32 rounded-full blur-2xl"
        style={{ background: m.accent, opacity: 0.12 }}
      />

      <div className="absolute bottom-3 left-4">
        <span
          className="text-[10px] font-semibold uppercase tracking-[0.25em]"
          style={{ color: m.accent }}
        >
          {m.label}
        </span>
      </div>
    </div>
  );
}
