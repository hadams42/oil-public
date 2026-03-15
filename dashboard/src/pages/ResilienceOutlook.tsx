import { useState, useMemo } from "react";
import { useNavigate } from "react-router";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/shared/InfoTip";
import { ResilienceScatter } from "@/components/charts/ResilienceScatter";
import { PriceSensitivityBar } from "@/components/charts/PriceSensitivityBar";
import { energyTransition, reserves } from "@/data";
import { fmtNumber, fmtPct } from "@/lib/format";

type SortKey = keyof (typeof energyTransition)[0];

export default function ResilienceOutlook() {
  const navigate = useNavigate();
  const [sortKey, setSortKey] = useState<SortKey>("oil_intensity_boe_per_1000usd_gdp");
  const [sortAsc, setSortAsc] = useState(false);

  const sorted = useMemo(() => {
    const s = [...energyTransition].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv);
      return (av as number) - (bv as number);
    });
    return sortAsc ? s : s.reverse();
  }, [sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const reserveData = [...reserves]
    .sort((a, b) => a.days_of_total_consumption_cover - b.days_of_total_consumption_cover);

  const th = (key: SortKey, label: string) => (
    <TableHead
      className="cursor-pointer select-none text-xs"
      onClick={() => toggleSort(key)}
    >
      {label} {sortKey === key ? (sortAsc ? "↑" : "↓") : ""}
    </TableHead>
  );

  const thWithTip = (key: SortKey, label: string, term: string) => (
    <TableHead
      className="cursor-pointer select-none text-xs"
      onClick={() => toggleSort(key)}
    >
      <InfoTip term={term}>{label}</InfoTip> {sortKey === key ? (sortAsc ? "↑" : "↓") : ""}
    </TableHead>
  );

  return (
    <div className="space-y-8">
      {/* Bubble scatter */}
      <section>
        <h2 className="mb-3 text-sm font-semibold">
          <InfoTip term="oilIntensityVsAlignment">Oil Intensity vs Alignment Risk</InfoTip>
        </h2>
        <ResilienceScatter />
      </section>

      {/* Energy transition table */}
      <section>
        <h2 className="mb-3 text-sm font-semibold">
          <InfoTip term="energyTransition">Energy Transition Metrics</InfoTip>
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              {th("country", "Country")}
              {thWithTip("ev_share_new_sales_pct", "EV Sales%", "evSalesShare")}
              {thWithTip("ev_share_fleet_pct", "EV Fleet%", "evFleetShare")}
              {thWithTip("renewable_electricity_pct", "Renewables%", "renewableElectricity")}
              {thWithTip("oil_intensity_boe_per_1000usd_gdp", "Oil Intensity", "oilIntensity")}
              {th("oil_intensity_5yr_trend", "Trend")}
              {thWithTip("refinery_capacity_utilization_pct", "Refinery%", "refineryUtilization")}
              {thWithTip("lng_substitution_potential", "LNG Sub.", "lngSubstitution")}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((e) => (
              <TableRow
                key={e.country}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => navigate(`/country/${encodeURIComponent(e.country)}`)}
              >
                <TableCell className="text-xs font-medium">{e.country}</TableCell>
                <TableCell className="text-xs">{fmtPct(e.ev_share_new_sales_pct, 0)}</TableCell>
                <TableCell className="text-xs">{fmtPct(e.ev_share_fleet_pct)}</TableCell>
                <TableCell className="text-xs">{fmtPct(e.renewable_electricity_pct, 0)}</TableCell>
                <TableCell className="text-xs">{fmtNumber(e.oil_intensity_boe_per_1000usd_gdp, 2)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-[10px]">{e.oil_intensity_5yr_trend}</Badge>
                </TableCell>
                <TableCell className="text-xs">{fmtPct(e.refinery_capacity_utilization_pct, 0)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-[10px]">{e.lng_substitution_potential}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {/* Reserve adequacy ranking */}
      <section>
        <h2 className="mb-3 text-sm font-semibold">
          <InfoTip term="reserveRanking">Reserve Adequacy Ranking</InfoTip>
        </h2>
        <ResponsiveContainer width="100%" height={reserveData.length * 28 + 40}>
          <BarChart data={reserveData} layout="vertical" margin={{ left: 100, right: 20, top: 5, bottom: 5 }}>
            <XAxis type="number" fontSize={10} />
            <YAxis type="category" dataKey="country" width={95} fontSize={10} />
            <Tooltip formatter={(v) => `${Number(v).toFixed(0)} days`} />
            <ReferenceLine x={30} stroke="#ef4444" strokeDasharray="3 3" />
            <ReferenceLine x={60} stroke="#eab308" strokeDasharray="3 3" />
            <Bar dataKey="days_of_total_consumption_cover" radius={[0, 4, 4, 0]}>
              {reserveData.map((d, i) => (
                <Cell
                  key={i}
                  fill={
                    d.days_of_total_consumption_cover < 30
                      ? "#ef4444"
                      : d.days_of_total_consumption_cover < 60
                        ? "#eab308"
                        : "#22c55e"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </section>

      {/* Price sensitivity */}
      <section>
        <h2 className="mb-3 text-sm font-semibold">
          <InfoTip term="priceSensitivity">Price Sensitivity (GDP Impact per $10/bbl)</InfoTip>
        </h2>
        <PriceSensitivityBar />
      </section>
    </div>
  );
}
