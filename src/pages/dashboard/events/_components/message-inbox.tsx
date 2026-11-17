import { useMutation, usePaginatedQuery } from "convex/react";
import { toast } from "sonner";
import { ChatCircleText, Trash } from "@phosphor-icons/react";
import { format } from "date-fns";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { getErrorMessage } from "@/lib/format.ts";

const PAGE = 30;

export default function MessageInbox({ eventId }: { eventId: Id<"events"> }) {
  const { results, status, loadMore } = usePaginatedQuery(api.messages.listForHost, { eventId }, { initialNumItems: PAGE });
  const remove = useMutation(api.messages.removeByHost);

  const handleRemove = async (messageId: Id<"messages">) => {
    try {
      await remove({ messageId });
      toast.success("Message deleted");
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not delete"));
    }
  };

  if (status === "LoadingFirstPage") {
    return <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36" />)}</div>;
  }
  if (status === "Exhausted" && results.length === 0) {
    return (
      <Empty className="border border-dashed border-border py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon"><ChatCircleText /></EmptyMedia>
          <EmptyTitle>No messages yet</EmptyTitle>
          <EmptyDescription>Guests can write to you from your event page. Only you can read them.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {results.map((m) => (
          <article key={m._id} className="group relative flex flex-col justify-between gap-4 border border-border bg-card p-6">
            <p className="whitespace-pre-wrap break-words font-mono text-[22px] leading-snug">{m.body}</p>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-serif text-[20px] tracking-[-0.03em]">{m.guestName}</p>
                <p className="text-[12px] text-muted-foreground">{format(m._creationTime, "d MMM yyyy, HH:mm")}</p>
              </div>
              <Button variant="ghost" size="icon" className="cursor-pointer" aria-label="Delete message" onClick={() => void handleRemove(m._id)}>
                <Trash />
              </Button>
            </div>
          </article>
        ))}
      </div>
      {(status === "CanLoadMore" || status === "LoadingMore") && (
        <div className="flex justify-center">
          <Button variant="secondary" className="cursor-pointer rounded-full" disabled={status === "LoadingMore"} onClick={() => loadMore(PAGE)}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
