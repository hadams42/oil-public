import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlignmentBadge } from "@/components/shared/AlignmentBadge";
import { TierBadge } from "@/components/shared/TierBadge";
import { SupplyDonut } from "@/components/charts/SupplyDonut";
import { useCountryData, type CountryData } from "@/hooks/useCountryData";
import { fmtNumber, fmtPct, fmtMbd } from "@/lib/format";
import { LikelihoodBadge } from "@/components/shared/LikelihoodBadge";
import { scenarios } from "@/data";
import type { GraphNode } from "reagraph";

interface Props {
  node: GraphNode | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NodeDetailSheet({ node, open, onOpenChange }: Props) {
  const entity =
    (node?.data as Record<string, string>)?.entity ?? node?.label ?? node?.id ?? "";
  const data = useCountryData(entity || undefined);

  if (!node) return null;

  const availableTabs: string[] = [];
  if (data?.consumer && data.risk) availableTabs.push("supply");
  if (data?.producer) availableTabs.push("exports");
  availableTabs.push("scenarios", "economy", "reserves");

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetContent className="w-full max-w-[28rem] overflow-y-auto px-4 sm:px-5" onInteractOutside={(e) => e.preventDefault()}>
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {data?.entity ?? entity}
          </SheetTitle>
          {data?.alignment && <AlignmentBadge alignment={data.alignment.alignment} />}
        </SheetHeader>

        {!data ? (
          <p className="mt-4 text-sm text-muted-foreground">No data available for this entity.</p>
        ) : entity === "Other" ? (
          <OtherAggregateSummary data={data} />
        ) : (
          <Tabs defaultValue={availableTabs[0]} className="mt-4 space-y-4">
            <TabsList className="flex h-auto gap-1 w-full text-xs">
              {availableTabs.includes("supply") && <TabsTrigger value="supply">Supply</TabsTrigger>}
              {availableTabs.includes("exports") && <TabsTrigger value="exports">Exports</TabsTrigger>}
              <TabsTrigger value="scenarios">Scenarios</TabsTrigger>
              <TabsTrigger value="economy">Econ</TabsTrigger>
              <TabsTrigger value="reserves">Reserves</TabsTrigger>
            </TabsList>

            {data.consumer && data.risk && (
              <TabsContent value="supply" className="space-y-4">
                <Card>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">HHI</span>
                      <span className="flex items-center gap-2 font-medium">
                        {fmtNumber(data.risk.hhi.value, 0)}
                        <TierBadge tier={data.risk.hhi.tier} />
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Alignment Risk</span>
                      <span className="font-medium">{fmtNumber(data.risk.alignment_risk.composite_score)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Consumption</span>
                      <span className="font-medium">{fmtMbd(data.consumer.consumption_mbd)}</span>
                    </div>
                  </CardContent>
                </Card>
                <SupplyDonut consumer={data.entity} />
              </TabsContent>
            )}

            {data.producer && (
              <TabsContent value="exports" className="space-y-4">
                <Card>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Production</span>
                      <span className="font-medium">{fmtMbd(data.producer.oilProduction)}</span>
                    </div>
                    {data.stab && (
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Stability</span>
                          <span className="flex items-center gap-2 font-medium">
                            {data.stab.stability_score}
                            <TierBadge tier={data.stab.stability_tier} variant="stability" />
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Spare Capacity</span>
                          <span className="font-medium">{fmtMbd(data.stab.spare_capacity_mbd)}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          <p className="font-medium">Key Risks:</p>
                          <ul className="list-disc pl-4">
                            {data.stab.key_risks.map((r, i) => <li key={i}>{r}</li>)}
                          </ul>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
                {data.exportDestinations.length > 0 && (
                  <ResponsiveContainer width="100%" height={data.exportDestinations.length * 28 + 40}>
                    <BarChart
                      data={data.exportDestinations}
                      layout="vertical"
                      margin={{ left: 80, right: 20, top: 5, bottom: 5 }}
                    >
                      <XAxis type="number" tickFormatter={(v) => `${v}%`} fontSize={10} />
                      <YAxis type="category" dataKey="consumer" width={75} fontSize={10} />
                      <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
                      <Bar dataKey="pct" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </TabsContent>
            )}

            <TabsContent value="scenarios">
              {data.risk ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Scenario</TableHead>
                      <TableHead className="text-xs">Disrupted%</TableHead>
                      <TableHead className="text-xs">At Risk</TableHead>
                      <TableHead className="text-xs">Reserve</TableHead>
                      <TableHead className="text-xs">Likelihood</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.entries(data.risk.scenario_impacts).map(([id, impact]) => {
                      const s = scenarios.find((sc) => sc.id === id);
                      return (
                        <TableRow key={id}>
                          <TableCell className="text-xs">{s?.name ?? id}</TableCell>
                          <TableCell
                            className="text-xs font-medium"
                            style={{
                              color:
                                impact.disrupted_supply_pct > 50
                                  ? "#ef4444"
                                  : impact.disrupted_supply_pct > 20
                                    ? "#eab308"
                                    : undefined,
                            }}
                          >
                            {fmtPct(impact.disrupted_supply_pct)}
                          </TableCell>
                          <TableCell className="text-xs">{fmtNumber(impact.at_risk_mbd)}</TableCell>
                          <TableCell className="text-xs">
                            {impact.days_of_reserve_cover !== null
                              ? `${fmtNumber(impact.days_of_reserve_cover, 0)}d`
                              : "N/A"}
                          </TableCell>
                          <TableCell>
                            {s && (
                              <LikelihoodBadge
                                tier={s.likelihood_tier}
                                rationale={s.likelihood_rationale}
                                updatedAt={s.likelihood_updated_at}
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : data.producer ? (
                <p className="text-sm text-muted-foreground">
                  Scenario impact analysis is computed per importing country.
                  See individual consumer nodes for disruption scenarios
                  involving {data.entity} supply.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">No scenario data for this entity.</p>
              )}
            </TabsContent>

            <TabsContent value="economy" className="space-y-4">
              {data.price && (
                <Card>
                  <CardContent className="p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">GDP</span>
                      <span className="font-medium">${fmtNumber(data.price.gdp_trillion_usd)}T</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Oil Import Bill</span>
                      <span className="font-medium">${fmtNumber(data.price.oil_import_bill_billion_usd, 0)}B</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Import Bill % GDP</span>
                      <span className="font-medium">{fmtPct(data.price.oil_import_bill_pct_gdp)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">GDP Impact per $10/bbl</span>
                      <span className="font-medium">{fmtPct(data.price.gdp_impact_per_10usd_bbl_pct, 2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Net Importer</span>
                      <Badge variant="outline" className="text-xs">
                        {data.price.net_importer ? "Yes" : "No"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )}
              {data.transition && (
                <Card>
                  <CardContent className="p-4 space-y-2 text-sm">
                    <h4 className="font-semibold text-xs text-muted-foreground">Energy Transition</h4>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">EV New Sales</span>
                      <span className="font-medium">{fmtPct(data.transition.ev_share_new_sales_pct, 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">EV Fleet Share</span>
                      <span className="font-medium">{fmtPct(data.transition.ev_share_fleet_pct)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Renewables</span>
                      <span className="font-medium">{fmtPct(data.transition.renewable_electricity_pct, 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Oil Intensity</span>
                      <span className="font-medium">{data.transition.oil_intensity_boe_per_1000usd_gdp} boe/$1k</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">5yr Trend</span>
                      <Badge variant="outline" className="text-xs">{data.transition.oil_intensity_5yr_trend}</Badge>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="reserves">
              {data.reserve ? (
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <div className="space-y-2 text-sm">
                      {[
                        { label: "SPR", value: data.reserve.spr_million_barrels, max: 800 },
                        { label: "Commercial", value: data.reserve.commercial_stocks_million_barrels, max: 1500 },
                        { label: "Total", value: data.reserve.total_stocks_million_barrels, max: 2000 },
                      ].map(({ label, value, max }) => (
                        <div key={label}>
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">{label}</span>
                            <span className="font-medium">{fmtNumber(value, 0)}M bbl</span>
                          </div>
                          <div className="mt-0.5 h-2 rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${Math.min((value / max) * 100, 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-2 text-sm">
                      <DaysCover label="Net Import Cover" days={data.reserve.days_of_net_import_cover} />
                      <DaysCover label="Total Consumption" days={data.reserve.days_of_total_consumption_cover} />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-xs text-muted-foreground">IEA Member</span>
                      <Badge variant={data.reserve.iea_member ? "default" : "outline"} className="text-xs">
                        {data.reserve.iea_member ? "Yes" : "No"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <p className="text-sm text-muted-foreground">No reserve data for this entity.</p>
              )}
            </TabsContent>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}

function DaysCover({ label, days }: { label: string; days: number | null }) {
  const color =
    days === null
      ? "text-muted-foreground"
      : days < 30
        ? "text-destructive"
        : days < 90
          ? "text-yellow-500"
          : "text-green-500";

  return (
    <div className="text-center">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>
        {days !== null ? Math.round(days) : "N/A"}
      </p>
      {days !== null && <p className="text-[10px] text-muted-foreground">days</p>}
    </div>
  );
}

function OtherAggregateSummary({ data }: { data: CountryData }) {
  return (
    <div className="mt-4 space-y-4">
      <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
        &ldquo;Other&rdquo; aggregates all countries not individually tracked
        (~120 nations). Detailed supply-chain and scenario analysis is not
        available for this group.
      </p>

      {(data.consumer || data.stab) && (
        <Card>
          <CardContent className="p-4 space-y-2 text-sm">
            <h4 className="font-semibold text-xs text-muted-foreground">At a Glance</h4>
            {data.consumer && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Consumption</span>
                  <span className="font-medium">
                    {fmtMbd(data.consumer.consumption_mbd)}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({fmtPct(data.consumer.world_share)} world)
                    </span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Self-Produced</span>
                  <span className="font-medium">{fmtPct(data.consumer.self_produced_pct, 0)}</span>
                </div>
              </>
            )}
            {data.stab && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Production</span>
                  <span className="font-medium">{fmtMbd(data.stab.production_mbd)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Stability</span>
                  <span className="flex items-center gap-2 font-medium">
                    {data.stab.stability_score}
                    <TierBadge tier={data.stab.stability_tier} variant="stability" />
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Spare Capacity</span>
                  <span className="font-medium">{fmtMbd(data.stab.spare_capacity_mbd)}</span>
                </div>
                {data.stab.key_risks.length > 0 && (
                  <div className="text-xs text-muted-foreground pt-1">
                    <p className="font-medium">Key Risks:</p>
                    <ul className="list-disc pl-4">
                      {data.stab.key_risks.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {data.exportDestinations.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <h4 className="mb-2 font-semibold text-xs text-muted-foreground">Export Destinations</h4>
            <ResponsiveContainer width="100%" height={data.exportDestinations.length * 28 + 40}>
              <BarChart
                data={data.exportDestinations}
                layout="vertical"
                margin={{ left: 80, right: 20, top: 5, bottom: 5 }}
              >
                <XAxis type="number" tickFormatter={(v) => `${v}%`} fontSize={10} />
                <YAxis type="category" dataKey="consumer" width={75} fontSize={10} />
                <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
                <Bar dataKey="pct" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {data.price && (
        <Card>
          <CardContent className="p-4 space-y-2 text-sm">
            <h4 className="font-semibold text-xs text-muted-foreground">Economy</h4>
            <div className="flex justify-between">
              <span className="text-muted-foreground">GDP</span>
              <span className="font-medium">${fmtNumber(data.price.gdp_trillion_usd)}T</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Oil Import Bill</span>
              <span className="font-medium">${fmtNumber(data.price.oil_import_bill_billion_usd, 0)}B</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Import Bill % GDP</span>
              <span className="font-medium">{fmtPct(data.price.oil_import_bill_pct_gdp)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">GDP Impact per $10/bbl</span>
              <span className="font-medium">{fmtPct(data.price.gdp_impact_per_10usd_bbl_pct, 2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Net Importer</span>
              <Badge variant="outline" className="text-xs">
                {data.price.net_importer ? "Yes" : "No"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {data.transition && (
        <Card>
          <CardContent className="p-4 space-y-2 text-sm">
            <h4 className="font-semibold text-xs text-muted-foreground">Energy Transition</h4>
            <div className="flex justify-between">
              <span className="text-muted-foreground">EV New Sales</span>
              <span className="font-medium">{fmtPct(data.transition.ev_share_new_sales_pct, 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">EV Fleet Share</span>
              <span className="font-medium">{fmtPct(data.transition.ev_share_fleet_pct)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Renewables</span>
              <span className="font-medium">{fmtPct(data.transition.renewable_electricity_pct, 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Oil Intensity</span>
              <span className="font-medium">{data.transition.oil_intensity_boe_per_1000usd_gdp} boe/$1k</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">5yr Trend</span>
              <Badge variant="outline" className="text-xs">{data.transition.oil_intensity_5yr_trend}</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {data.reserve ? (
        <Card>
          <CardContent className="p-4 space-y-3">
            <h4 className="font-semibold text-xs text-muted-foreground">Reserves</h4>
            <div className="space-y-2 text-sm">
              {[
                { label: "SPR", value: data.reserve.spr_million_barrels, max: 800 },
                { label: "Commercial", value: data.reserve.commercial_stocks_million_barrels, max: 1500 },
                { label: "Total", value: data.reserve.total_stocks_million_barrels, max: 2000 },
              ].map(({ label, value, max }) => (
                <div key={label}>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium">{fmtNumber(value, 0)}M bbl</span>
                  </div>
                  <div className="mt-0.5 h-2 rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min((value / max) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2 text-sm">
              <DaysCover label="Net Import Cover" days={data.reserve.days_of_net_import_cover} />
              <DaysCover label="Total Consumption" days={data.reserve.days_of_total_consumption_cover} />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-muted-foreground">IEA Member</span>
              <Badge variant={data.reserve.iea_member ? "default" : "outline"} className="text-xs">
                {data.reserve.iea_member ? "Yes" : "No"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">No reserve data.</p>
      )}
    </div>
  );
}
