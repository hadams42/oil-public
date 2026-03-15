import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";
import { priceSensitivity } from "@/data";

export function PriceSensitivityBar() {
  const data = [...priceSensitivity]
    .sort((a, b) => Math.abs(b.gdp_impact_per_10usd_bbl_pct) - Math.abs(a.gdp_impact_per_10usd_bbl_pct))
    .map((d) => ({
      country: d.country,
      impact: d.net_importer ? -Math.abs(d.gdp_impact_per_10usd_bbl_pct) : Math.abs(d.gdp_impact_per_10usd_bbl_pct),
    }));

  return (
    <ResponsiveContainer width="100%" height={data.length * 28 + 40}>
      <BarChart data={data} layout="vertical" margin={{ left: 100, right: 20, top: 5, bottom: 5 }}>
        <XAxis type="number" fontSize={10} tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}%`} />
        <YAxis type="category" dataKey="country" width={95} fontSize={10} />
        <Tooltip formatter={(v) => `${Number(v) > 0 ? "+" : ""}${Number(v).toFixed(2)}%`} />
        <ReferenceLine x={0} stroke="#6b7280" />
        <Bar dataKey="impact" radius={4}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.impact < 0 ? "#ef4444" : "#22c55e"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
