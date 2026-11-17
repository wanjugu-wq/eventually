import { useState } from "react";
import { useMutation, usePaginatedQuery } from "convex/react";
import { toast } from "sonner";
import { Images, Trash } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import GalleryFilterBar, { type GalleryFilter } from "@/components/gallery-filter-bar.tsx";
import MediaTile, { type MediaItem } from "@/components/media-tile.tsx";
import MediaViewer from "@/components/media-viewer.tsx";
import { getErrorMessage } from "@/lib/format.ts";
import MediaUploader from "./media-uploader.tsx";

const PAGE = 24;

type Props = { eventId: Id<"events">; pass: string | undefined; guestKey: string };

export default function GuestGallery({ eventId, pass, guestKey }: Props) {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [open, setOpen] = useState<MediaItem | null>(null);
  const { results, status, loadMore } = usePaginatedQuery(
    api.media.listPublic,
    { eventId, pass, guestKey, filter },
    { initialNumItems: PAGE },
  );
  const removeMine = useMutation(api.media.removeMine);

  const handleRemove = async (mediaId: Id<"media">) => {
    try {
      await removeMine({ mediaId, guestKey });
      toast.success("Removed from the gallery");
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not remove this"));
    }
  };

  return (
    <div className="space-y-8">
      <MediaUploader eventId={eventId} pass={pass} guestKey={guestKey} />
      <GalleryFilterBar value={filter} onChange={setFilter} />

      {status === "LoadingFirstPage" ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square" />)}
        </div>
      ) : status === "Exhausted" && results.length === 0 ? (
        <Empty className="border border-dashed border-border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Images /></EmptyMedia>
            <EmptyTitle>{filter === "all" ? "No memories yet" : "Nothing here yet"}</EmptyTitle>
            <EmptyDescription>Be the first to share a photo or video from the day.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
            {results.map((m, i) => (
              <MediaTile
                key={m._id}
                item={m}
                index={i}
                onOpen={() => setOpen(m)}
                actions={
                  m.mine ? (
                    <Button
                      size="icon"
                      variant="secondary"
                      className="size-8 cursor-pointer rounded-full opacity-90"
                      aria-label="Remove my upload"
                      onClick={() => void handleRemove(m._id)}
                    >
                      <Trash size={14} />
                    </Button>
                  ) : undefined
                }
              />
            ))}
          </div>
          {(status === "CanLoadMore" || status === "LoadingMore") && (
            <div className="flex justify-center">
              <Button variant="secondary" className="cursor-pointer rounded-full" disabled={status === "LoadingMore"} onClick={() => loadMore(PAGE)}>
                Load more
              </Button>
            </div>
          )}
        </>
      )}
      <MediaViewer item={open} onClose={() => setOpen(null)} />
    </div>
  );
}
