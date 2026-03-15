import { Badge } from "@/components/ui/badge";
import { ALIGNMENT_COLORS } from "@/lib/colors";
import type { AlignmentCategory } from "@/types";

export function AlignmentBadge({ alignment }: { alignment: AlignmentCategory }) {
  const color = ALIGNMENT_COLORS[alignment] ?? "#6b7280";
  return (
    <Badge variant="outline" className="border-current text-xs" style={{ color }}>
      <span
        className="mr-1.5 inline-block h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      {alignment}
    </Badge>
  );
}
