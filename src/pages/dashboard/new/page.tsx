import { useState } from "react";
import { useMutation } from "convex/react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import BackButton from "@/components/back-button.tsx";
import { Label } from "@/components/ui/label.tsx";
import { getErrorMessage } from "@/lib/format.ts";
import { useBusiness } from "@/hooks/use-business.ts";
import EventForm, { type EventFormValues } from "../_components/event-form.tsx";

export default function NewEventPage() {
  const create = useMutation(api.events.create);
  const navigate = useNavigate();
  const { account } = useBusiness();
  const [owner, setOwner] = useState<string>("me");
  const teams = account?.teams ?? [];

  const handleSubmit = async (v: EventFormValues) => {
    try {
      const id = await create({
        ...v,
        time: v.time || undefined,
        welcomeMessage: v.welcomeMessage || undefined,
        coverImageUrl: v.coverImageUrl || undefined,
        forOwnerId: owner === "me" ? undefined : teams.find((t) => t.ownerId === owner)?.ownerId,
      });
      toast.success("Event created");
      navigate(`/dashboard/events/${id}`);
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not create event"));
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <BackButton to="/dashboard" label="Back home" />
      <h1 className="pt-4 pb-8 font-serif text-[clamp(2.5rem,5vw,4rem)] leading-none tracking-[-0.05em]">New event</h1>
      {teams.length > 0 && (
        <div className="space-y-2 pb-6">
          <Label htmlFor="owner">Create for</Label>
          <select
            id="owner"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            className="h-9 w-full cursor-pointer rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="me">My own account</option>
            {teams.map((t) => <option key={t.ownerId} value={t.ownerId}>{t.businessName}</option>)}
          </select>
        </div>
      )}
      <EventForm submitLabel="Create event" onSubmit={handleSubmit} />
    </div>
  );
}