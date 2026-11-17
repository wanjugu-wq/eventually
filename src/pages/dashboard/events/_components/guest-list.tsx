import { useQuery, useMutation } from "convex/react";
import { toast } from "sonner";
import { Trash, UsersThree } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";

const ATTENDING_LABEL = { yes: "Attending", no: "Declined", maybe: "Maybe" } as const;

export default function GuestList({ eventId }: { eventId: Id<"events"> }) {
  const guests = useQuery(api.rsvps.listForHost, { eventId });
  const updateGuest = useMutation(api.rsvps.updateGuest);
  const remove = useMutation(api.rsvps.remove);

  if (guests === undefined) {
    return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>;
  }
  if (guests.length === 0) {
    return (
      <Empty className="border border-dashed border-border py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon"><UsersThree /></EmptyMedia>
          <EmptyTitle>No RSVPs yet</EmptyTitle>
          <EmptyDescription>Share your event link or QR code with guests.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="divide-y divide-border border border-border bg-card">
      {guests.map((g) => (
        <div key={g._id} className="grid gap-3 p-4 md:grid-cols-[1.4fr_1fr_120px_110px_40px] md:items-center">
          <div className="min-w-0">
            <p className="truncate font-medium">{g.name} {g.guestCount > 1 && <span className="text-muted-foreground">+{g.guestCount - 1}</span>}</p>
            <p className="truncate text-[13px] text-muted-foreground">
              {[g.email, g.phone].filter(Boolean).join(" · ") || "No contact details"}
            </p>
            {(g.dietaryNotes || g.message) && (
              <p className="truncate pt-1 font-mono text-[17px] text-muted-foreground">
                {g.dietaryNotes ? `Diet: ${g.dietaryNotes}. ` : ""}{g.message}
              </p>
            )}
          </div>
          <div><Badge variant={g.attending === "yes" ? "default" : "secondary"}>{ATTENDING_LABEL[g.attending]}</Badge></div>
          <Input
            defaultValue={g.table ?? ""}
            placeholder="Table"
            className="h-8"
            onBlur={(e) => {
              if (e.target.value !== (g.table ?? "")) void updateGuest({ rsvpId: g._id, table: e.target.value });
            }}
          />
          <label className="flex cursor-pointer items-center gap-2 text-[13px]">
            <Checkbox checked={g.checkedIn} onCheckedChange={(c) => void updateGuest({ rsvpId: g._id, checkedIn: c === true })} />
            Arrived
          </label>
          <Button
            variant="ghost"
            size="icon"
            className="cursor-pointer"
            aria-label="Remove guest"
            onClick={() => remove({ rsvpId: g._id }).then(() => toast.success("Guest removed"))}
          >
            <Trash />
          </Button>
        </div>
      ))}
    </div>
  );
}
