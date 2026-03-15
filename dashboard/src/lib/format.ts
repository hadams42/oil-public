export function fmtNumber(n: number, decimals = 1): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtPct(n: number, decimals = 1): string {
  return `${fmtNumber(n, decimals)}%`;
}

export function fmtMbd(n: number): string {
  return `${fmtNumber(n)} mbd`;
}

export function hhiTierLabel(value: number): string {
  if (value < 1500) return "Unconcentrated";
  if (value < 2500) return "Moderate";
  if (value < 5000) return "Concentrated";
  return "Critical";
}
