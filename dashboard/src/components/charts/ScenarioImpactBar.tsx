import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { riskMetrics } from "@/data";

interface Props {
  scenarioId: string;
}

export function ScenarioImpactBar({ scenarioId }: Props) {
  const data = Object.entries(riskMetrics.per_consumer)
    .map(([consumer, m]) => {
      const impact = m.scenario_impacts[scenarioId];
      return {
        consumer,
        disrupted: impact?.disrupted_supply_pct ?? 0,
      };
    })
    .filter((d) => d.disrupted > 0)
    .sort((a, b) => b.disrupted - a.disrupted);

  if (data.length === 0) {
    return <p className="text-xs text-muted-foreground">No consumers affected.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={data.length * 28 + 40}>
      <BarChart data={data} layout="vertical" margin={{ left: 80, right: 20, top: 5, bottom: 5 }}>
        <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} fontSize={10} />
        <YAxis type="category" dataKey="consumer" width={75} fontSize={10} />
        <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
        <Bar dataKey="disrupted" radius={[0, 4, 4, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.disrupted > 50 ? "#ef4444" : d.disrupted > 20 ? "#f97316" : "#eab308"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
