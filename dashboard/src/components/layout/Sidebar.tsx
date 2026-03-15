import { NavLink } from "react-router";
import {
  LayoutDashboard,
  Network,
  Globe,
  Zap,
  BarChart3,
  Anchor,
  TrendingUp,
} from "lucide-react";
import { ALIGNMENT_COLORS } from "@/lib/colors";
import type { AlignmentCategory } from "@/types";
import { cn } from "@/lib/utils";
import { tradeMatrix, signals } from "@/data";
import { InfoTip } from "@/components/shared/InfoTip";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/network", label: "Network", icon: Network },
  { to: "/map", label: "Map", icon: Globe },
  { to: "/scenarios", label: "Scenarios", icon: Zap },
  { to: "/supply-risk", label: "Supply & Risk", icon: BarChart3 },
  { to: "/chokepoints", label: "Chokepoints", icon: Anchor },
  { to: "/resilience", label: "Resilience", icon: TrendingUp },
] as const;

const ALIGNMENT_LEGEND = Object.entries(ALIGNMENT_COLORS) as [
  AlignmentCategory,
  string,
][];

export function Sidebar({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-all",
        collapsed ? "w-16" : "w-56",
      )}
    >
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        <Network className="h-5 w-5 shrink-0 text-primary" />
        {!collapsed && (
          <span className="text-sm font-semibold tracking-tight">
            Oil Risk Intel
          </span>
        )}
      </div>

      <nav className="flex-1 space-y-1 px-2 py-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {!collapsed && (
        <div className="border-t border-border px-4 py-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Alignment Legend
          </p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            {ALIGNMENT_LEGEND.map(([name, color]) => (
              <div key={name} className="flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                <span className="text-[10px] text-muted-foreground">
                  {name}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-start gap-1">
            <div>
              <p className="text-[10px] text-muted-foreground/60">
                {tradeMatrix.metadata.year} base data
              </p>
              <p className="text-[10px] text-muted-foreground/60">
                GDELT updated{" "}
                {new Date(signals.metadata.fetchedAt).toLocaleString(undefined, {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </p>
            </div>
            <InfoTip term="datasetScope" side="right" />
          </div>
        </div>
      )}
    </aside>
  );
}
