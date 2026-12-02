import type { MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import { cn } from "@/lib/utils.ts";


type Props = {
  /** Where the button goes. Always works, even when the page was opened directly from a link. */
  to: string;
  /** Text next to the arrow, e.g. "All events" */
  label?: string;
  /** Go back in browser history when there is any, and use `to` only as the fallback */
  preferHistory?: boolean;
  /** "light" for pages with a dark background (venue screens) */
  tone?: "default" | "light";
  className?: string;
};

// Shared back navigation. Matches the dashboard's existing "All events" link style.
export default function BackButton({ to, label = "Back", preferHistory = false, tone = "default", className }: Props) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // location.key is "default" when this is the first page in the session, so there is nothing to go back to
    if (preferHistory && location.key !== "default") {
      e.preventDefault();
      navigate(-1);
    }
  };

  return (
    <Link
      to={to}
      onClick={handleClick}
      aria-label={label === "Back" ? "Go back" : `Back to ${label}`}
      className={cn(
        "group inline-flex w-fit items-center gap-1.5 text-[13px] transition-colors",
        tone === "light"
          ? "text-[#f9f8f5]/70 hover:text-[#f9f8f5]"
          : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-0.5" />
      {label}
    </Link>
  );
}