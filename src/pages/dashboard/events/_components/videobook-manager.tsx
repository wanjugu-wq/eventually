import { usePaginatedQuery } from "convex/react";
import { VideoCamera } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";

const PAGE = 12;

function formatDuration(seconds?: number) {
  if (seconds === undefined) return null;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VideobookManager({ eventId }: { eventId: Id<"events"> }) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.videoBook.listForHost,
    { eventId },
    { initialNumItems: PAGE },
  );

  if (status === "LoadingFirstPage") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-video" />)}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 border border-dashed border-border py-16 text-center">
        <VideoCamera size={32} weight="light" className="text-muted-foreground" />
        <p className="font-serif text-xl">No video messages yet</p>
        <p className="max-w-sm text-[14px] text-muted-foreground">
          Guests can record or upload short video tributes from your event page. They will show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((entry) => {
          const duration = formatDuration(entry.duration);
          return (
            <div key={entry._id} className="flex flex-col border border-border bg-card">
              {entry.url ? (
                <video
                  src={entry.url}
                  controls
                  preload="metadata"
                  playsInline
                  className="aspect-video w-full bg-black object-cover"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center bg-muted text-[13px] text-muted-foreground">
                  Video unavailable
                </div>
              )}
              <div className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{entry.guestName}</p>
                  {entry.status !== "ready" && <Badge variant="outline">{entry.status}</Badge>}
                </div>
                {entry.message && <p className="text-[14px] text-muted-foreground">{entry.message}</p>}
                <p className="text-[12px] uppercase tracking-[0.15em] text-muted-foreground">
                  {new Date(entry._creationTime).toLocaleDateString()}
                  {duration ? ` · ${duration}` : ""}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {(status === "CanLoadMore" || status === "LoadingMore") && (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            className="cursor-pointer rounded-full"
            disabled={status === "LoadingMore"}
            onClick={() => loadMore(PAGE)}
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}