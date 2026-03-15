import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { AlignmentCategory } from "@/types";
import { tradeMatrix, alignments } from "@/data";
import { ALIGNMENT_COLORS } from "@/lib/colors";

interface Props {
  consumer: string;
}

export function SupplyDonut({ consumer }: Props) {
  const row = tradeMatrix.matrix.find((r) => r.consumer === consumer);
  if (!row) return <p className="text-xs text-muted-foreground">No data</p>;

  const alignMap = new Map(alignments.map((a) => [a.entity, a]));
  const data = Object.entries(row.supply_pct)
    .filter(([, pct]) => pct >= 1)
    .map(([producer, pct]) => ({
      name: producer,
      value: pct,
      fill: ALIGNMENT_COLORS[(alignMap.get(producer)?.alignment ?? "") as AlignmentCategory] ?? "#6b7280",
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={80}
          paddingAngle={2}
          label={({ name, value }) => `${name} ${value.toFixed(0)}%`}
          fontSize={10}
        >
          {data.map((d, i) => (
            <Cell key={i} fill={d.fill} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
      </PieChart>
    </ResponsiveContainer>
  );
}
