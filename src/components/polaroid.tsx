import { cn } from "@/lib/utils.ts";

type PolaroidProps = {
  src: string;
  caption?: string;
  className?: string;
};

export default function Polaroid({ src, caption, className }: PolaroidProps) {
  return (
    <figure
      className={cn(
        "bg-white p-3 pb-4 shadow-[0_18px_45px_rgba(0,0,0,0.12)] transition-all duration-300 hover:z-30 hover:rotate-0 hover:scale-[1.04]",
        className,
      )}
    >
      <img src={src} alt={caption ?? ""} className="aspect-[4/5] w-full object-cover" />
      {caption && (
        <figcaption className="pt-3 text-center font-mono text-[20px] text-[#4f4b45]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
