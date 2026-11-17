import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { UploadSimple } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { getErrorMessage } from "@/lib/format.ts";
import { getGuestName, saveGuestName } from "@/lib/guest-identity.ts";

type Props = { eventId: Id<"events">; pass: string | undefined; guestKey: string };

export default function MediaUploader({ eventId, pass, guestKey }: Props) {
  const quota = useQuery(api.media.myQuota, { eventId, pass, guestKey });
  const generateUploadUrl = useMutation(api.media.generateUploadUrl);
  const save = useMutation(api.media.save);
  const [name, setName] = useState(getGuestName);
  const [caption, setCaption] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const remaining = quota ? quota.limit - quota.used : 0;

  const uploadOne = async (file: File) => {
    const url = await generateUploadUrl({ eventId, pass, guestKey });
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": file.type }, body: file });
    if (!res.ok) throw new Error("Upload failed");
    const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
    await save({ eventId, pass, guestKey, guestName: name, caption: caption || undefined, storageId });
  };

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    if (!name.trim()) {
      toast.error("Add your name first so the hosts know who shared it");
      return;
    }
    const files = Array.from(list).filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
    if (files.length < list.length) toast.error("Only photos and videos can be shared");
    const batch = files.slice(0, remaining);
    if (files.length > remaining) toast(`Only ${remaining} more upload${remaining === 1 ? "" : "s"} allowed. Sharing the first ${remaining}.`);
    if (batch.length === 0) return;

    saveGuestName(name);
    setProgress({ done: 0, total: batch.length });
    let ok = 0;
    for (const file of batch) {
      try {
        await uploadOne(file);
        ok++;
      } catch (e) {
        toast.error(getErrorMessage(e, `Could not upload ${file.name}`));
      }
      setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    setProgress(null);
    setCaption("");
    if (inputRef.current) inputRef.current.value = "";
    if (ok > 0) toast.success(`Shared ${ok} ${ok === 1 ? "memory" : "memories"}. Thank you!`);
  };

  const busy = progress !== null;

  return (
    <div className="border border-border bg-card p-5 md:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="m-name">Your name</Label>
          <Input id="m-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Maya Wanjiku" disabled={busy} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="m-caption">Caption (optional)</Label>
          <Input id="m-caption" value={caption} maxLength={140} onChange={(e) => setCaption(e.target.value)} placeholder="First dance!" disabled={busy} />
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
      <div className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          className="cursor-pointer rounded-full"
          disabled={busy || quota === undefined || remaining <= 0}
          onClick={() => inputRef.current?.click()}
        >
          <UploadSimple /> {busy ? `Uploading ${progress.done + 1} of ${progress.total}…` : "Choose photos or videos"}
        </Button>
        <p className="text-[13px] text-muted-foreground">
          {quota === undefined ? "\u00a0" : remaining > 0 ? `${remaining} of ${quota.limit} uploads left` : `You've used all ${quota.limit} uploads`}
        </p>
      </div>
      {busy && <Progress value={(progress.done / progress.total) * 100} className="mt-4 h-1" />}
    </div>
  );
}
