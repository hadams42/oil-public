import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { riskMetrics } from "@/data";
import { ALIGNMENT_COLORS } from "@/lib/colors";
import type { AlignmentCategory } from "@/types";

const CATEGORIES: AlignmentCategory[] = [
  "Western Alliance",
  "Western-Leaning",
  "Non-Aligned",
  "Swing",
  "Chinese Sphere",
  "Russian Sphere",
  "Sanctioned",
];

const KEYS: Record<AlignmentCategory, string> = {
  "Western Alliance": "pct_western_alliance",
  "Western-Leaning": "pct_western_leaning",
  "Non-Aligned": "pct_non_aligned",
  Swing: "pct_swing",
  "Chinese Sphere": "pct_chinese_sphere",
  "Russian Sphere": "pct_russian_sphere",
  Sanctioned: "pct_sanctioned",
};

export function AlignmentStackedBar() {
  const data = Object.entries(riskMetrics.per_consumer)
    .map(([consumer, m]) => ({
      consumer,
      composite: m.alignment_risk.composite_score,
      ...Object.fromEntries(
        CATEGORIES.map((cat) => [cat, (m.alignment_risk as unknown as Record<string, number>)[KEYS[cat]] ?? 0]),
      ),
    }))
    .sort((a, b) => b.composite - a.composite);

  return (
    <ResponsiveContainer width="100%" height={data.length * 28 + 60}>
      <BarChart data={data} layout="vertical" margin={{ left: 100, right: 20, top: 5, bottom: 5 }}>
        <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} fontSize={10} />
        <YAxis type="category" dataKey="consumer" width={95} fontSize={10} />
        <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
        <Legend wrapperStyle={{ fontSize: 10 }} />
        {CATEGORIES.map((cat) => (
          <Bar key={cat} dataKey={cat} stackId="a" fill={ALIGNMENT_COLORS[cat]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
