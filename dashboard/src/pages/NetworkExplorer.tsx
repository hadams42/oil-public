import { useState, useMemo } from "react";
import type { GraphNode } from "reagraph";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { TradeNetwork } from "@/components/network/TradeNetwork";
import { NetworkConfigPanel } from "@/components/network/NetworkConfigPanel";
import { NodeDetailSheet } from "@/components/network/NodeDetailSheet";
import { useNetworkConfig } from "@/hooks/useNetworkConfig";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { buildGraphData } from "@/lib/graph";
import { getDisruptedEdges } from "@/lib/scenario-engine";
import {
  tradeMatrix,
  alignments,
  riskMetrics,
  consumers,
  producers,
  scenarios,
  chokepoints,
} from "@/data";

export default function NetworkExplorer() {
  const { config, layoutType, set, toggleAlignment, reset } = useNetworkConfig();
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const disruptedEdges = useMemo(() => {
    if (!config.activeScenario) return new Set<string>();
    return getDisruptedEdges(
      config.activeScenario,
      scenarios,
      chokepoints.routes,
      tradeMatrix,
    );
  }, [config.activeScenario]);

  const { nodes, edges } = useMemo(
    () =>
      buildGraphData({
        tradeMatrix,
        alignments,
        riskMetrics,
        consumers,
        producers,
        colorMode: config.colorMode,
        activeScenario: config.activeScenario,
        disruptedEdges,
        flowThreshold: config.flowThreshold,
        alignmentFilter: config.alignmentFilter,
      }),
    [config.colorMode, config.activeScenario, config.flowThreshold, config.alignmentFilter, disruptedEdges],
  );

  const configProps = { config, set, toggleAlignment, reset };

  return (
    <div className="flex h-[calc(100vh-7rem)] gap-0 -m-4 lg:-m-6">
      <div className="flex-1 min-w-0">
        <TradeNetwork
          nodes={nodes}
          edges={edges}
          layoutType={layoutType}
          showEdgeLabels={config.showEdgeLabels}
          onNodeClick={(node) => setSelectedNode(node)}
          activeNodeId={selectedNode?.id ?? null}
        />
      </div>

      {isDesktop && <NetworkConfigPanel {...configProps} />}

      {!isDesktop && (
        <>
          <Button
            size="icon"
            variant="secondary"
            className="absolute bottom-4 right-4 z-10 h-11 w-11 rounded-full shadow-lg"
            onClick={() => setConfigOpen(true)}
          >
            <SlidersHorizontal className="h-5 w-5" />
          </Button>
          <Sheet open={configOpen} onOpenChange={setConfigOpen}>
            <SheetContent side="bottom" className="h-[70vh] overflow-y-auto">
              <SheetTitle className="sr-only">Network Controls</SheetTitle>
              <NetworkConfigPanel
                {...configProps}
                className="flex flex-col gap-4 p-4"
              />
            </SheetContent>
          </Sheet>
        </>
      )}

      <NodeDetailSheet
        node={selectedNode}
        open={!!selectedNode}
        onOpenChange={(open) => !open && setSelectedNode(null)}
      />
    </div>
  );
}
