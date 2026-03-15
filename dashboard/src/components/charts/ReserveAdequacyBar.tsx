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

interface Props {
  scenarioId: string;
}

function coverColor(days: number | null): string {
  if (days === null) return "#6b7280";
  if (days < 30) return "#ef4444";
  if (days < 90) return "#eab308";
  return "#22c55e";
}

export function ReserveAdequacyBar({ scenarioId }: Props) {
  const data = Object.entries(riskMetrics.per_consumer)
    .map(([consumer, m]) => {
      const impact = m.scenario_impacts[scenarioId];
      if (!impact || impact.disrupted_supply_pct === 0) return null;
      return {
        consumer,
        days: impact.days_of_reserve_cover ?? 0,
      };
    })
    .filter(Boolean) as { consumer: string; days: number }[];

  data.sort((a, b) => a.days - b.days);

  if (data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={data.length * 28 + 40}>
      <BarChart data={data} layout="vertical" margin={{ left: 80, right: 20, top: 5, bottom: 5 }}>
        <XAxis type="number" fontSize={10} />
        <YAxis type="category" dataKey="consumer" width={75} fontSize={10} />
        <Tooltip formatter={(v) => `${Number(v).toFixed(0)} days`} />
        <ReferenceLine x={30} stroke="#ef4444" strokeDasharray="3 3" />
        <ReferenceLine x={90} stroke="#eab308" strokeDasharray="3 3" />
        <Bar dataKey="days" radius={[0, 4, 4, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={coverColor(d.days)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
