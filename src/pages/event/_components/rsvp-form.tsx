import { useState } from "react";
import { useMutation } from "convex/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { cn } from "@/lib/utils.ts";
import { getErrorMessage } from "@/lib/format.ts";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.union([z.literal(""), z.string().email("Enter a valid email")]).optional(),
  phone: z.string().max(30).optional(),
  attending: z.enum(["yes", "no", "maybe"]),
  guestCount: z.coerce.number().int().min(1).max(10),
  dietaryNotes: z.string().max(200).optional(),
  message: z.string().max(500).optional(),
});
type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;

const OPTIONS = [
  { value: "yes", label: "Joyfully attending" },
  { value: "maybe", label: "Not sure yet" },
  { value: "no", label: "Regretfully declining" },
] as const;

type Props = { eventId: Id<"events">; hosts: string; pass: string | undefined };

export default function RsvpForm({ eventId, hosts, pass }: Props) {
  const submit = useMutation(api.rsvps.submit);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, watch, setValue, formState } = useForm<Values, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { attending: "yes", guestCount: 1 },
  });
  const attending = watch("attending");

  const onSubmit = async (v: Output) => {
    try {
      await submit({
        eventId,
        pass,
        ...v,
        email: v.email || undefined,
        phone: v.phone || undefined,
        dietaryNotes: v.dietaryNotes || undefined,
        message: v.message || undefined,
        guestCount: v.attending === "yes" ? v.guestCount : 1,
      });
      setDone(true);
    } catch (e) {
      toast.error(getErrorMessage(e, "Could not send RSVP"));
    }
  };

  if (done) {
    return (
      <div className="py-10 text-center">
        <CheckCircle size={44} weight="light" className="mx-auto" />
        <p className="pt-4 font-serif text-[40px] leading-none tracking-[-0.04em]">Thank you</p>
        <p className="pt-3 font-mono text-[22px] text-muted-foreground">{hosts} have received your RSVP.</p>
      </div>
    );
  }

  const err = formState.errors;
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid gap-2 sm:grid-cols-3">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => setValue("attending", o.value)}
            className={cn(
              "cursor-pointer border px-3 py-3 text-[14px] transition-colors",
              attending === o.value ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">Your name</Label>
        <Input id="name" placeholder="Maya Wanjiku" {...register("name")} />
        {err.name && <p className="text-[13px] text-destructive">{err.name.message}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">Email (optional)</Label>
          <Input id="email" type="email" placeholder="maya@gmail.com" {...register("email")} />
          {err.email && <p className="text-[13px] text-destructive">{err.email.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input id="phone" type="tel" placeholder="+254 712 345 678" {...register("phone")} />
        </div>
      </div>
      {attending === "yes" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="guestCount">Number of guests (incl. you)</Label>
            <Input id="guestCount" type="number" min={1} max={10} {...register("guestCount")} />
            {err.guestCount && <p className="text-[13px] text-destructive">Between 1 and 10</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="dietaryNotes">Dietary needs (optional)</Label>
            <Input id="dietaryNotes" placeholder="Vegetarian" {...register("dietaryNotes")} />
          </div>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="message">A note for {hosts} (optional)</Label>
        <Textarea id="message" rows={3} placeholder="Can't wait to celebrate!" {...register("message")} />
      </div>
      <Button type="submit" size="lg" disabled={formState.isSubmitting} className="w-full cursor-pointer rounded-full">
        {formState.isSubmitting && <Spinner />} Send RSVP
      </Button>
    </form>
  );
}
