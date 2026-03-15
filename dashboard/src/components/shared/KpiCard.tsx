import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface KpiCardProps {
  title: ReactNode;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: string;
}

export function KpiCard({ title, value, subtitle, icon: Icon, color }: KpiCardProps) {
  return (
    <Card className="flex-1 min-w-[140px] sm:min-w-[160px]">
      <CardContent className="flex items-start gap-3 p-4">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: color ? `${color}20` : undefined, color }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-xl font-bold leading-tight">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
