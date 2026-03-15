import { useState } from "react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { riskMetrics, energyTransition } from "@/data";

const AXES = [
  { key: "hhi", label: "HHI", max: 10000 },
  { key: "alignment", label: "Alignment Risk", max: 100 },
  { key: "maxDisruption", label: "Max Disruption %", max: 100 },
  { key: "reserveDays", label: "Reserve Days", max: 300 },
  { key: "oilIntensity", label: "Oil Intensity", max: 2 },
];

const COLORS = ["#2166AC", "#B2182B", "#1B7837", "#E08214"];

function getMetrics(consumer: string) {
  const m = riskMetrics.per_consumer[consumer];
  if (!m) return null;
  const maxDisruption = Math.max(
    ...Object.values(m.scenario_impacts).map((i) => i.disrupted_supply_pct),
    0,
  );
  const et = energyTransition.find((e) => e.country === consumer);
  return {
    hhi: (m.hhi.value / 10000) * 100,
    alignment: m.alignment_risk.composite_score,
    maxDisruption,
    reserveDays: Math.min(
      (Math.max(
        ...Object.values(m.scenario_impacts)
          .map((i) => i.days_of_reserve_cover)
          .filter((d): d is number => d !== null),
        0,
      ) / 300) * 100,
      100,
    ),
    oilIntensity: et ? (et.oil_intensity_boe_per_1000usd_gdp / 2) * 100 : 0,
  };
}

const ALL_CONSUMERS = Object.keys(riskMetrics.per_consumer);

export function AlignmentRadar() {
  const [selected, setSelected] = useState<string[]>(ALL_CONSUMERS.slice(0, 3));

  const data = AXES.map((axis) => {
    const point: Record<string, string | number> = { axis: axis.label };
    for (const consumer of selected) {
      const m = getMetrics(consumer);
      if (m) point[consumer] = m[axis.key as keyof ReturnType<typeof getMetrics> & object] as number;
    }
    return point;
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {ALL_CONSUMERS.map((c) => (
          <button
            key={c}
            onClick={() =>
              setSelected((prev) =>
                prev.includes(c)
                  ? prev.filter((x) => x !== c)
                  : prev.length < 4
                    ? [...prev, c]
                    : prev,
              )
            }
            className={`rounded-sm border px-2 py-0.5 text-[10px] transition-opacity ${
              selected.includes(c) ? "border-primary opacity-100" : "border-border opacity-50"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={350}>
        <RadarChart data={data}>
          <PolarGrid />
          <PolarAngleAxis dataKey="axis" fontSize={10} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          {selected.map((consumer, i) => (
            <Radar
              key={consumer}
              name={consumer}
              dataKey={consumer}
              stroke={COLORS[i % COLORS.length]}
              fill={COLORS[i % COLORS.length]}
              fillOpacity={0.1}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
