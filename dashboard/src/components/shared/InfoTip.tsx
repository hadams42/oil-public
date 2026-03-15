import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { GLOSSARY } from "@/lib/glossary";

interface InfoTipProps {
  term: string;
  children?: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
}

export function InfoTip({ term, children, side = "top" }: InfoTipProps) {
  const text = GLOSSARY[term];
  if (!text) return <>{children}</>;

  return (
    <span className="inline-flex items-center gap-1">
      {children}
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex cursor-help">
            <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </span>
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-xs text-xs leading-relaxed">
          {text}
        </TooltipContent>
      </Tooltip>
    </span>
  );
}
