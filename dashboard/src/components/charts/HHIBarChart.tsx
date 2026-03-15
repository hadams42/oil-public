import { useState } from "react";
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
import { riskMetrics } from "@/data";
import { HHI_TIER_COLORS } from "@/lib/colors";
import { SupplyDonut } from "./SupplyDonut";

export function HHIBarChart() {
  const [expanded, setExpanded] = useState<string | null>(null);

  const data = Object.entries(riskMetrics.per_consumer)
    .map(([consumer, m]) => ({
      consumer,
      hhi: m.hhi.value,
      tier: m.hhi.tier,
    }))
    .sort((a, b) => b.hhi - a.hhi);

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={data.length * 28 + 60}>
        <BarChart data={data} layout="vertical" margin={{ left: 100, right: 20, top: 5, bottom: 5 }}>
          <XAxis type="number" domain={[0, 10000]} fontSize={10} />
          <YAxis
            type="category"
            dataKey="consumer"
            width={95}
            fontSize={10}
            tick={{ cursor: "pointer" }}
            onClick={(e: { value?: string }) => {
              if (e.value) setExpanded(expanded === e.value ? null : e.value);
            }}
          />
          <Tooltip formatter={(v) => Number(v).toLocaleString()} />
          <ReferenceLine x={1500} stroke="#22c55e" strokeDasharray="3 3" label={{ value: "1500", fontSize: 9 }} />
          <ReferenceLine x={2500} stroke="#eab308" strokeDasharray="3 3" label={{ value: "2500", fontSize: 9 }} />
          <ReferenceLine x={5000} stroke="#f97316" strokeDasharray="3 3" label={{ value: "5000", fontSize: 9 }} />
          <Bar
            dataKey="hhi"
            radius={[0, 4, 4, 0]}
            onClick={(_d, index) => {
              const item = data[index];
              if (item) setExpanded(expanded === item.consumer ? null : item.consumer);
            }}
            cursor="pointer"
          >
            {data.map((d, i) => (
              <Cell key={i} fill={HHI_TIER_COLORS[d.tier] ?? "#6b7280"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {expanded && (
        <div className="rounded-md border border-border p-4">
          <h4 className="mb-2 text-sm font-semibold">{expanded} — Supply Breakdown</h4>
          <SupplyDonut consumer={expanded} />
        </div>
      )}
    </div>
  );
}
