import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InfoTip } from "@/components/shared/InfoTip";
import { riskMetrics, consumers, tradeMatrix } from "@/data";
import { fmtNumber } from "@/lib/format";

type SortKey = "producer" | "consumer" | "flow_mbd" | "consumer_dependency_pct" | "producer_export_share_pct" | "leverage_ratio";

function leverageColor(ratio: number): string {
  if (ratio < 0.5) return "oklch(0.65 0.18 145)";
  if (ratio < 1) return "oklch(0.75 0.12 145)";
  if (ratio < 2) return "oklch(0.75 0.12 85)";
  if (ratio < 5) return "oklch(0.70 0.18 55)";
  return "oklch(0.60 0.22 27)";
}

export function LeverageHeatmap() {
  const producerNames = tradeMatrix.producers;
  const consumerNames = consumers.map((c) => c.country);

  const pairMap = useMemo(() => {
    const m = new Map<string, (typeof riskMetrics.per_pair)[0]>();
    for (const p of riskMetrics.per_pair) {
      m.set(`${p.producer}|${p.consumer}`, p);
    }
    return m;
  }, []);

  return (
    <div className="space-y-6">
      {/* Heatmap grid */}
      <div className="overflow-x-auto">
        <table className="text-[10px]">
          <thead>
            <tr>
              <th className="p-1 text-left text-muted-foreground">Consumer ↓ / Producer →</th>
              {producerNames.map((p) => (
                <th key={p} className="p-1 text-center text-muted-foreground whitespace-nowrap">
                  {p.length > 12 ? p.slice(0, 10) + "…" : p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {consumerNames.map((consumer) => (
              <tr key={consumer}>
                <td className="p-1 font-medium whitespace-nowrap">{consumer}</td>
                {producerNames.map((producer) => {
                  const pair = pairMap.get(`${producer}|${consumer}`);
                  if (!pair) {
                    return <td key={producer} className="p-1 text-center text-muted-foreground/30">—</td>;
                  }
                  return (
                    <td
                      key={producer}
                      className="p-1 text-center font-medium text-white"
                      style={{ backgroundColor: leverageColor(pair.leverage_ratio) }}
                      title={`${producer} → ${consumer}: ${pair.leverage_ratio.toFixed(2)}`}
                    >
                      {pair.leverage_ratio.toFixed(1)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Sortable table */}
      <LeverageTable pairs={riskMetrics.per_pair} />
    </div>
  );
}

function LeverageTable({ pairs }: { pairs: typeof riskMetrics.per_pair }) {
  const [sortKey, setSortKey] = useState<SortKey>("leverage_ratio");
  const [sortAsc, setSortAsc] = useState(false);

  const sorted = useMemo(() => {
    const s = [...pairs].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv);
      return (av as number) - (bv as number);
    });
    return sortAsc ? s : s.reverse();
  }, [pairs, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const th = (key: SortKey, label: string) => (
    <TableHead className="cursor-pointer select-none text-xs" onClick={() => toggleSort(key)}>
      {label} {sortKey === key ? (sortAsc ? "↑" : "↓") : ""}
    </TableHead>
  );

  const thWithTip = (key: SortKey, label: string, term: string) => (
    <TableHead className="cursor-pointer select-none text-xs" onClick={() => toggleSort(key)}>
      <InfoTip term={term}>{label}</InfoTip> {sortKey === key ? (sortAsc ? "↑" : "↓") : ""}
    </TableHead>
  );

  return (
    <Table className="min-w-[600px]">
      <TableHeader>
        <TableRow>
          {th("producer", "Producer")}
          {th("consumer", "Consumer")}
          {th("flow_mbd", "Flow (mbd)")}
          {thWithTip("consumer_dependency_pct", "Consumer Dep%", "consumerDependency")}
          {thWithTip("producer_export_share_pct", "Producer Exp%", "producerExportShare")}
          {thWithTip("leverage_ratio", "Leverage", "leverageRatio")}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((p, i) => (
          <TableRow key={i}>
            <TableCell className="text-xs">{p.producer}</TableCell>
            <TableCell className="text-xs">{p.consumer}</TableCell>
            <TableCell className="text-xs">{fmtNumber(p.flow_mbd)}</TableCell>
            <TableCell className="text-xs">{fmtNumber(p.consumer_dependency_pct)}%</TableCell>
            <TableCell className="text-xs">{fmtNumber(p.producer_export_share_pct)}%</TableCell>
            <TableCell className="text-xs font-medium" style={{ color: leverageColor(p.leverage_ratio) }}>
              {p.leverage_ratio.toFixed(2)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
