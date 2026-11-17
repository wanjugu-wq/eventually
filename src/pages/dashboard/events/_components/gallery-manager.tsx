import { useState } from "react";
import { useMutation, usePaginatedQuery } from "convex/react";
import { toast } from "sonner";
import { Images, Star, Trash } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import GalleryFilterBar, { type GalleryFilter } from "@/components/gallery-filter-bar.tsx";
import MediaTile, { type MediaItem } from "@/components/media-tile.tsx";
import MediaViewer from "@/components/media-viewer.tsx";
import { getErrorMessage } from "@/lib/format.ts";

const PAGE = 30;

export default function GalleryManager({ eventId }: { eventId: Id<"events"> }) {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [open, setOpen] = useState<MediaItem | null>(null);
  const [toDelete, setToDelete] = useState<Id<"media"> | null>(null);
  const { results, status, loadMore } = usePaginatedQuery(api.media.listForHost, { eventId, filter }, { initialNumItems: PAGE });
  const setFeatured = useMutation(api.media.setFeatured);
  const remove = useMutation(api.media.removeByHost);

  const toggleFeatured = async (mediaId: Id<"media">, featured: boolean) => {
    try {
      await setFeatured({ mediaId, featured });
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not update"));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove({ mediaId: toDelete });
      toast.success("Deleted from the gallery");
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not delete"));
    } finally {
      setToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <GalleryFilterBar value={filter} onChange={setFilter} />
        <p className="text-[13px] text-muted-foreground">Star your favourites. Guests can upload up to 15 each.</p>
      </div>

      {status === "LoadingFirstPage" ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="aspect-square" />)}
        </div>
      ) : status === "Exhausted" && results.length === 0 ? (
        <Empty className="border border-dashed border-border py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Images /></EmptyMedia>
            <EmptyTitle>{filter === "all" ? "No photos or videos yet" : "Nothing in this view"}</EmptyTitle>
            <EmptyDescription>Guests can share from your event page once they open your link or QR code.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {results.map((m, i) => (
              <MediaTile
                key={m._id}
                item={m}
                index={i}
                onOpen={() => setOpen(m)}
                actions={
                  <>
                    <Button
                      size="icon"
                      variant="secondary"
                      className="size-8 cursor-pointer rounded-full"
                      aria-label={m.featured ? "Remove from favourites" : "Add to favourites"}
                      onClick={() => void toggleFeatured(m._id, !m.featured)}
                    >
                      <Star size={14} weight={m.featured ? "fill" : "regular"} />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      className="size-8 cursor-pointer rounded-full"
                      aria-label="Delete"
                      onClick={() => setToDelete(m._id)}
                    >
                      <Trash size={14} />
                    </Button>
                  </>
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
      <AlertDialog open={toDelete !== null} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this upload?</AlertDialogTitle>
            <AlertDialogDescription>It will be removed from the gallery for everyone. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction className="cursor-pointer" onClick={() => void confirmDelete()}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
