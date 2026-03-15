import { useMemo } from "react";
import {
  consumers,
  producers,
  alignments,
  riskMetrics,
  reserves,
  priceSensitivity,
  energyTransition,
  stability,
  tradeMatrix,
} from "@/data";
import type {
  Consumer,
  Producer,
  AlignmentEntry,
  ConsumerRiskMetrics,
  ReserveEntry,
  PriceSensitivity,
  EnergyTransition,
  ProducerStability,
  PairMetrics,
  TradeMatrixRow,
} from "@/types";

export interface CountryData {
  entity: string;
  consumer: Consumer | null;
  producer: Producer | null;
  alignment: AlignmentEntry | null;
  risk: ConsumerRiskMetrics | null;
  reserve: ReserveEntry | null;
  price: PriceSensitivity | null;
  transition: EnergyTransition | null;
  stab: ProducerStability | null;
  pairs: PairMetrics[];
  supplyRow: TradeMatrixRow | null;
  exportDestinations: { consumer: string; pct: number }[];
}

export function useCountryData(entity: string | undefined): CountryData | null {
  return useMemo(() => {
    if (!entity) return null;
    const decoded = decodeURIComponent(entity);

    const consumer = consumers.find((c) => c.country === decoded) ?? null;
    const producer = producers.find((p) => p.country === decoded) ?? null;
    const alignment = alignments.find((a) => a.entity === decoded) ?? null;
    const risk = riskMetrics.per_consumer[decoded] ?? null;
    const reserve = reserves.find((r) => r.country === decoded) ?? null;
    const price = priceSensitivity.find((p) => p.country === decoded) ?? null;
    const transition = energyTransition.find((e) => e.country === decoded) ?? null;
    const stab = stability.find((s) => s.country === decoded) ?? null;
    const pairs = riskMetrics.per_pair.filter(
      (p) => p.consumer === decoded || p.producer === decoded,
    );
    const supplyRow = tradeMatrix.matrix.find((r) => r.consumer === decoded) ?? null;

    const exportDestinations: { consumer: string; pct: number }[] = [];
    for (const row of tradeMatrix.matrix) {
      const pct = row.supply_pct[decoded];
      if (pct && pct >= 1) {
        exportDestinations.push({ consumer: row.consumer, pct });
      }
    }
    exportDestinations.sort((a, b) => b.pct - a.pct);

    return {
      entity: decoded,
      consumer,
      producer,
      alignment,
      risk,
      reserve,
      price,
      transition,
      stab,
      pairs,
      supplyRow,
      exportDestinations,
    };
  }, [entity]);
}
