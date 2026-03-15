import type { AlignmentCategory } from "@/types";

export const ALIGNMENT_COLORS: Record<AlignmentCategory, string> = {
  "Western Alliance": "#2166AC",
  "Western-Leaning": "#4EB3D3",
  "Chinese Sphere": "#B2182B",
  "Russian Sphere": "#762A83",
  "Non-Aligned": "#1B7837",
  Swing: "#E08214",
  Sanctioned: "#2D2D2D",
};

export const HHI_TIER_COLORS: Record<string, string> = {
  Unconcentrated: "#22c55e",
  Moderate: "#eab308",
  Concentrated: "#f97316",
  Critical: "#ef4444",
};

export const STABILITY_TIER_COLORS: Record<string, string> = {
  Stable: "#22c55e",
  Moderate: "#eab308",
  Fragile: "#f97316",
  Critical: "#ef4444",
};

export const LIKELIHOOD_COLORS: Record<string, string> = {
  Low: "#3b82f6",
  Moderate: "#eab308",
  High: "#ef4444",
  Active: "#dc2626",
};

export const SIGNAL_LEVEL_COLORS: Record<string, string> = {
  baseline: "#6b7280",
  elevated: "#eab308",
  high: "#f97316",
  critical: "#ef4444",
};

export function hexWithAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
