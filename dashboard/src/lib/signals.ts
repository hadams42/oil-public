import type { SignalLevel } from "@/types";

const LEVEL_RANK: Record<SignalLevel, number> = {
  baseline: 0,
  elevated: 1,
  high: 2,
  critical: 3,
};

const LEVEL_LABELS: Record<SignalLevel, string> = {
  baseline: "Baseline",
  elevated: "Elevated",
  high: "High",
  critical: "Critical",
};

export function signalLabel(level: SignalLevel): string {
  return LEVEL_LABELS[level];
}

export function isActiveSignal(level: SignalLevel): boolean {
  return LEVEL_RANK[level] >= 1;
}
