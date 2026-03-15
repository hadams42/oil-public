import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { LIKELIHOOD_COLORS } from "@/lib/colors";
import type { LikelihoodTier } from "@/types";
import { cn } from "@/lib/utils";

interface LikelihoodBadgeProps {
  tier: LikelihoodTier;
  rationale?: string;
  updatedAt?: string;
  size?: "xs" | "sm";
  className?: string;
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function LikelihoodBadge({
  tier,
  rationale,
  updatedAt,
  size = "xs",
  className,
}: LikelihoodBadgeProps) {
  const color = LIKELIHOOD_COLORS[tier] ?? "#6b7280";
  const isActive = tier === "Active";
  const textSize = size === "xs" ? "text-[10px]" : "text-xs";

  const badge = (
    <Badge
      variant="outline"
      className={cn(
        textSize,
        "border-current",
        isActive && "animate-pulse",
        className,
      )}
      style={{ color }}
    >
      {tier}
    </Badge>
  );

  if (!rationale && !updatedAt) return badge;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{badge}</TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs text-xs space-y-1">
        {rationale && <p>{rationale}</p>}
        {updatedAt && (
          <p className="text-muted-foreground">Updated {relativeTime(updatedAt)}</p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
