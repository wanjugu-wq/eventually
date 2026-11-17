import { Link } from "react-router-dom";
import { cn } from "@/lib/utils.ts";

export default function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("font-serif text-[28px] tracking-[-0.05em] leading-none", className)}>
      eventually.
    </Link>
  );
}
