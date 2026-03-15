import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HHIBarChart } from "@/components/charts/HHIBarChart";
import { AlignmentStackedBar } from "@/components/charts/AlignmentStackedBar";
import { AlignmentRadar } from "@/components/charts/AlignmentRadar";
import { LeverageHeatmap } from "@/components/charts/LeverageHeatmap";
import { InfoTip } from "@/components/shared/InfoTip";

export default function SupplyRiskAnalysis() {
  return (
    <Tabs defaultValue="hhi" className="space-y-4">
      <div className="overflow-x-auto">
        <TabsList className="inline-flex w-max min-w-full md:w-fit md:min-w-0">
          <TabsTrigger value="hhi">
            <InfoTip term="hhi">HHI Concentration</InfoTip>
          </TabsTrigger>
          <TabsTrigger value="alignment">
            <InfoTip term="alignmentRisk">Alignment Risk</InfoTip>
          </TabsTrigger>
          <TabsTrigger value="leverage">
            <InfoTip term="leverageRatio">Bilateral Leverage</InfoTip>
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="hhi">
        <HHIBarChart />
      </TabsContent>

      <TabsContent value="alignment" className="space-y-6">
        <section>
          <h3 className="mb-2 text-sm font-semibold">
            <InfoTip term="alignmentRisk">Supply Alignment by Consumer</InfoTip>
          </h3>
          <AlignmentStackedBar />
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold">Multi-Consumer Radar Comparison</h3>
          <AlignmentRadar />
        </section>
      </TabsContent>

      <TabsContent value="leverage">
        <LeverageHeatmap />
      </TabsContent>
    </Tabs>
  );
}
