import { Link } from "react-router";
import { cn } from "@/lib/utils";

interface EntityLinkProps {
  entity: string;
  className?: string;
  children?: React.ReactNode;
}

export function EntityLink({ entity, className, children }: EntityLinkProps) {
  return (
    <Link
      to={`/country/${encodeURIComponent(entity)}`}
      className={cn(
        "text-primary underline-offset-2 hover:underline",
        className,
      )}
    >
      {children ?? entity}
    </Link>
  );
}
