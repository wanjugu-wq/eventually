import { useRef, useState } from "react";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { toast } from "sonner";
import { Trash, VideoCamera } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { getErrorMessage } from "@/lib/format.ts";

const PAGE = 12;

type Props = { eventId: Id<"events">; pass: string | undefined; guestKey: string };

// Reads the clip length in the browser so the host can see it without server-side processing
function readDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (value?: number) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => done(Number.isFinite(video.duration) ? Math.round(video.duration) : undefined);
    video.onerror = () => done(undefined);
    video.src = url;
  });
}

function formatDuration(seconds?: number) {
  if (seconds === undefined) return null;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function VideoBook({ eventId, pass, guestKey }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  const quota = useQuery(api.videoBook.myQuota, { eventId, pass, guestKey });
  const { results, status, loadMore } = usePaginatedQuery(
    api.videoBook.listPublic,
    { eventId, pass, guestKey },
    { initialNumItems: PAGE },
  );
  const generateUploadUrl = useMutation(api.videoBook.generateUploadUrl);
  const save = useMutation(api.videoBook.save);
  const removeMine = useMutation(api.videoBook.removeMine);

  const remaining = quota ? quota.limit - quota.used : undefined;
  const atLimit = remaining !== undefined && remaining <= 0;

  const handlePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (picked && !picked.type.startsWith("video/")) {
      toast.error("Please choose a video file");
      e.target.value = "";
      return;
    }
    setFile(picked);
  };

  const handleSubmit = async () => {
    if (!file) return toast.error("Record or choose a video first");
    if (!name.trim()) return toast.error("Please add your name");

    setUploading(true);
    try {
      const duration = await readDuration(file);
      const uploadUrl = await generateUploadUrl({ eventId, pass, guestKey });
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!res.ok) throw new Error("Upload failed. Please try again.");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };

      await save({
        eventId,
        pass,
        guestKey,
        guestName: name.trim(),
        message: message.trim() || undefined,
        duration,
        storageId,
      });

      toast.success("Your video tribute was added");
      setFile(null);
      setMessage("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not upload your video"));
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async (entryId: Id<"videoBookEntries">) => {
    try {
      await removeMine({ entryId, guestKey });
      toast.success("Video removed");
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not remove this video"));
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4 border border-border bg-card p-6">
        <Input
          placeholder="Your name"
          value={name}
          maxLength={60}
          disabled={uploading || atLimit}
          onChange={(e) => setName(e.target.value)}
        />
        <Textarea
          placeholder="Add a short note (optional)"
          value={message}
          maxLength={280}
          rows={2}
          disabled={uploading || atLimit}
          onChange={(e) => setMessage(e.target.value)}
        />
        <input
          ref={fileRef}
          type="file"
          accept="video/*"
          capture="user"
          className="hidden"
          onChange={handlePick}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="secondary"
            className="cursor-pointer"
            disabled={uploading || atLimit}
            onClick={() => fileRef.current?.click()}
          >
            <VideoCamera /> {file ? "Change video" : "Record or choose video"}
          </Button>
          {file && <span className="truncate text-[13px] text-muted-foreground">{file.name}</span>}
          <Button
            type="button"
            className="cursor-pointer sm:ml-auto"
            disabled={uploading || atLimit || !file}
            onClick={() => void handleSubmit()}
          >
            {uploading ? "Uploading…" : "Send tribute"}
          </Button>
        </div>
        {quota && (
          <p className="text-[12px] text-muted-foreground">
            {atLimit
              ? `You've used all ${quota.limit} video tributes for this event.`
              : `${quota.limit - quota.used} of ${quota.limit} video tributes left on this device.`}
          </p>
        )}
      </div>

      {status === "LoadingFirstPage" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => <Skeleton key={i} className="aspect-video" />)}
        </div>
      ) : results.length === 0 ? (
        <Empty className="border border-dashed border-border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon"><VideoCamera /></EmptyMedia>
            <EmptyTitle>No video tributes yet</EmptyTitle>
            <EmptyDescription>Be the first to leave a video message for the hosts.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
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
                  <div className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate font-medium">{entry.guestName}</p>
                      {entry.message && <p className="text-[14px] text-muted-foreground">{entry.message}</p>}
                      {duration && (
                        <p className="text-[12px] uppercase tracking-[0.15em] text-muted-foreground">{duration}</p>
                      )}
                    </div>
                    {entry.mine && (
                      <Button
                        size="icon"
                        variant="secondary"
                        className="size-8 shrink-0 cursor-pointer rounded-full"
                        aria-label="Remove my video"
                        onClick={() => void handleRemove(entry._id)}
                      >
                        <Trash size={14} />
                      </Button>
                    )}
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
        </>
      )}
    </div>
  );
}