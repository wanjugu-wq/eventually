import { cn } from "@/lib/utils.ts";

export type GalleryFilter = "all" | "photo" | "video" | "featured";

const OPTIONS: { value: GalleryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "photo", label: "Photos" },
  { value: "video", label: "Videos" },
  { value: "featured", label: "Favourites" },
];

type Props = { value: GalleryFilter; onChange: (v: GalleryFilter) => void };

export default function GalleryFilterBar({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "cursor-pointer rounded-full border px-4 py-1.5 text-[13px] transition-colors",
            value === o.value ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
