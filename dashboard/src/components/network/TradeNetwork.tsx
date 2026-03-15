import { useRef } from "react";
import { GraphCanvas, darkTheme, lightTheme, type GraphCanvasRef, type LayoutTypes, type GraphNode, type GraphEdge } from "reagraph";
import { useTheme } from "@/hooks/useTheme";

interface TradeNetworkProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  layoutType: LayoutTypes;
  onNodeClick?: (node: GraphNode) => void;
  activeNodeId?: string | null;
  showEdgeLabels?: boolean;
  compact?: boolean;
}

export function TradeNetwork({
  nodes,
  edges,
  layoutType,
  onNodeClick,
  activeNodeId,
  showEdgeLabels = false,
  compact = false,
}: TradeNetworkProps) {
  const graphRef = useRef<GraphCanvasRef | null>(null);
  const { isDark } = useTheme();

  return (
    <div className={`relative overflow-hidden ${compact ? "h-[300px] w-full" : "h-full w-full"}`}>
      <GraphCanvas
        ref={graphRef}
        nodes={nodes}
        edges={edges}
        layoutType={layoutType}
        labelType={showEdgeLabels ? "all" : "nodes"}
        edgeLabelPosition={showEdgeLabels ? "natural" : undefined}
        cameraMode="rotate"
        theme={isDark ? darkTheme : lightTheme}
        selections={activeNodeId ? [activeNodeId] : []}
        onNodeClick={(node) => {
          if (onNodeClick && node) {
            onNodeClick(node);
          }
        }}
      />
    </div>
  );
}
