import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import type { MediaItem } from "./media-tile.tsx";

type Props = { item: MediaItem | null; onClose: () => void };

export default function MediaViewer({ item, onClose }: Props) {
  return (
    <Dialog open={item !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl gap-3 p-3 sm:max-w-3xl">
        <DialogTitle className="sr-only">{item?.kind === "video" ? "Video" : "Photo"} from {item?.guestName}</DialogTitle>
        {item?.url &&
          (item.kind === "photo" ? (
            <img src={item.url} alt={item.caption ?? ""} className="max-h-[75vh] w-full object-contain" />
          ) : (
            <video src={item.url} controls autoPlay playsInline className="max-h-[75vh] w-full bg-black" />
          ))}
        <DialogDescription className="px-1 pb-1 font-mono text-[20px] text-foreground">
          {item?.caption ? `${item.caption} — ${item.guestName}` : `Shared by ${item?.guestName}`}
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
