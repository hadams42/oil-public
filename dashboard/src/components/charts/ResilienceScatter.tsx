import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Label,
} from "recharts";
import { riskMetrics, energyTransition, consumers } from "@/data";
import { HHI_TIER_COLORS } from "@/lib/colors";

interface DataPoint {
  name: string;
  x: number;
  y: number;
  z: number;
  tier: string;
}

export function ResilienceScatter() {
  const data: DataPoint[] = consumers
    .map((c) => {
      const m = riskMetrics.per_consumer[c.country];
      const et = energyTransition.find((e) => e.country === c.country);
      if (!m || !et) return null;
      return {
        name: c.country,
        x: et.oil_intensity_boe_per_1000usd_gdp,
        y: m.alignment_risk.composite_score,
        z: c.consumption_mbd,
        tier: m.hhi.tier,
      };
    })
    .filter(Boolean) as DataPoint[];

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={400}>
        <ScatterChart margin={{ top: 20, right: 30, bottom: 30, left: 20 }}>
          <XAxis type="number" dataKey="x" name="Oil Intensity" fontSize={10}>
            <Label value="Oil Intensity (boe/$1k GDP)" position="bottom" offset={10} fontSize={11} />
          </XAxis>
          <YAxis type="number" dataKey="y" name="Alignment Risk" fontSize={10}>
            <Label value="Alignment Risk Score" angle={-90} position="insideLeft" offset={0} fontSize={11} />
          </YAxis>
          <ZAxis type="number" dataKey="z" range={[40, 400]} name="Consumption (mbd)" />
          <Tooltip
            content={({ payload }) => {
              if (!payload?.[0]) return null;
              const d = payload[0].payload as DataPoint;
              return (
                <div className="rounded-md border bg-popover p-2 text-xs shadow-md">
                  <p className="font-semibold">{d.name}</p>
                  <p>Oil Intensity: {d.x.toFixed(2)}</p>
                  <p>Alignment Risk: {d.y.toFixed(1)}</p>
                  <p>Consumption: {d.z.toFixed(1)} mbd</p>
                  <p>HHI Tier: {d.tier}</p>
                </div>
              );
            }}
          />
          <Scatter data={data}>
            {data.map((d, i) => (
              <Cell key={i} fill={HHI_TIER_COLORS[d.tier] ?? "#6b7280"} fillOpacity={0.8} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      {/* Quadrant labels */}
      <span className="absolute top-6 right-8 text-[10px] text-destructive/60">
        High risk, high intensity
      </span>
      <span className="absolute bottom-10 left-8 text-[10px] text-green-500/60">
        Low risk, low intensity
      </span>
    </div>
  );
}
