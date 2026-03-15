import { Badge } from "@/components/ui/badge";
import { HHI_TIER_COLORS, STABILITY_TIER_COLORS, LIKELIHOOD_COLORS } from "@/lib/colors";

interface TierBadgeProps {
  tier: string;
  variant?: "hhi" | "stability" | "likelihood";
}

const COLOR_MAPS: Record<string, Record<string, string>> = {
  hhi: HHI_TIER_COLORS,
  stability: STABILITY_TIER_COLORS,
  likelihood: LIKELIHOOD_COLORS,
};

export function TierBadge({ tier, variant = "hhi" }: TierBadgeProps) {
  const color = COLOR_MAPS[variant]?.[tier] ?? "#6b7280";
  return (
    <Badge
      variant="outline"
      className="border-current text-xs"
      style={{ color }}
    >
      {tier}
    </Badge>
  );
}
