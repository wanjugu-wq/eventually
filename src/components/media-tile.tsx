import type { ReactNode } from "react";
import { Play, Star } from "@phosphor-icons/react";
import { cn } from "@/lib/utils.ts";

export type MediaItem = {
  _id: string;
  kind: "photo" | "video";
  url: string | null;
  guestName: string;
  caption?: string;
  featured: boolean;
};

type Props = {
  item: MediaItem;
  index: number;
  onOpen: () => void;
  actions?: ReactNode;
};

// Slight alternating tilt gives the gallery its polaroid-wall feel
const TILTS = ["-rotate-[1.5deg]", "rotate-[1deg]", "-rotate-[0.5deg]", "rotate-[1.8deg]"];

export default function MediaTile({ item, index, onOpen, actions }: Props) {
  return (
    <figure
      className={cn(
        "group relative bg-white p-2 pb-3 shadow-[0_12px_32px_rgba(0,0,0,0.10)] transition-transform duration-300 hover:z-10 hover:rotate-0 hover:scale-[1.02]",
        TILTS[index % TILTS.length],
      )}
    >
      <button type="button" onClick={onOpen} className="relative block w-full cursor-pointer" aria-label={`Open ${item.kind} from ${item.guestName}`}>
        {item.url === null ? (
          <div className="aspect-square w-full bg-[#efece6]" />
        ) : item.kind === "photo" ? (
          <img src={item.url} alt={item.caption ?? `Photo from ${item.guestName}`} loading="lazy" className="aspect-square w-full object-cover" />
        ) : (
          <>
            <video src={`${item.url}#t=0.1`} preload="metadata" muted playsInline className="aspect-square w-full bg-black object-cover" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-black/55 text-white"><Play weight="fill" size={18} /></span>
            </span>
          </>
        )}
        {item.featured && (
          <span className="absolute top-2 left-2 flex size-7 items-center justify-center rounded-full bg-white/90 text-[#242321]">
            <Star weight="fill" size={14} />
          </span>
        )}
      </button>
      <figcaption className="truncate px-1 pt-2 font-mono text-[18px] leading-tight text-[#4f4b45]">
        {item.caption || item.guestName}
      </figcaption>
      {actions && <div className="absolute top-3 right-3 flex gap-1">{actions}</div>}
    </figure>
  );
}
