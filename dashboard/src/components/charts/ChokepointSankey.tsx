import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { chokepoints, consumers } from "@/data";

/**
 * Stacked bar chart showing each consumer's supply exposure through each chokepoint.
 * (Recharts Sankey is limited; a stacked bar conveys the same dependency data clearly.)
 */
export function ChokepointSankey() {
  const cpNames = chokepoints.profiles.map((p) => p.name);
  const COLORS = [
    "#2166AC", "#B2182B", "#1B7837", "#E08214", "#762A83", "#4EB3D3", "#ef4444",
  ];

  const data = useMemo(() => {
    const consumerCp: Record<string, Record<string, number>> = {};

    for (const c of consumers) {
      consumerCp[c.country] = {};
      for (const cp of cpNames) consumerCp[c.country][cp] = 0;
    }

    for (const route of chokepoints.routes) {
      for (const cp of route.primary_route_chokepoints) {
        if (consumerCp[route.consumer]) {
          consumerCp[route.consumer][cp] =
            (consumerCp[route.consumer][cp] ?? 0) + route.supply_pct;
        }
      }
    }

    return Object.entries(consumerCp)
      .map(([consumer, cps]): Record<string, string | number> => ({ consumer, ...cps }))
      .filter((d) => cpNames.some((cp) => (d[cp] as number) > 0))
      .sort((a, b) => {
        const sumA = cpNames.reduce((s, cp) => s + ((a[cp] as number) || 0), 0);
        const sumB = cpNames.reduce((s, cp) => s + ((b[cp] as number) || 0), 0);
        return sumB - sumA;
      });
  }, [cpNames]);

  return (
    <ResponsiveContainer width="100%" height={data.length * 28 + 80}>
      <BarChart data={data} layout="vertical" margin={{ left: 100, right: 20, top: 5, bottom: 5 }}>
        <XAxis type="number" tickFormatter={(v) => `${v}%`} fontSize={10} />
        <YAxis type="category" dataKey="consumer" width={95} fontSize={10} />
        <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
        <Legend wrapperStyle={{ fontSize: 10 }} />
        {cpNames.map((cp, i) => (
          <Bar key={cp} dataKey={cp} stackId="a" fill={COLORS[i % COLORS.length]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
