import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";

export const EVENT_TYPES = ["Wedding", "Ruracio", "Birthday", "Graduation", "Anniversary", "Corporate", "Other"];

const schema = z.object({
  hosts: z.string().trim().min(1, "Who is this event for?").max(80),
  title: z.string().trim().min(1, "Add a title").max(100),
  eventType: z.string().min(1),
  date: z.string().min(1, "Pick a date"),
  time: z.string().optional(),
  venue: z.string().trim().min(1, "Add a venue").max(120),
  welcomeMessage: z.string().max(600).optional(),
  coverImageUrl: z.union([z.literal(""), z.string().url("Enter a valid image link")]).optional(),
});

export type EventFormValues = z.infer<typeof schema>;

type Props = {
  defaultValues?: Partial<EventFormValues>;
  submitLabel: string;
  onSubmit: (values: EventFormValues) => Promise<void>;
};

export default function EventForm({ defaultValues, submitLabel, onSubmit }: Props) {
  const { register, handleSubmit, formState } = useForm<EventFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { eventType: "Wedding", ...defaultValues },
  });
  const { errors, isSubmitting } = formState;

  const field = (name: keyof EventFormValues, label: string, el: React.ReactNode) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {el}
      {errors[name] && <p className="text-[13px] text-destructive">{errors[name]?.message}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5 sm:grid-cols-2">
      {field("hosts", "Hosts", <Input id="hosts" placeholder="Amara & Joel" {...register("hosts")} />)}
      {field("title", "Event title", <Input id="title" placeholder="Our Wedding" {...register("title")} />)}
      {field(
        "eventType",
        "Type",
        <select
          id="eventType"
          className="h-9 w-full cursor-pointer rounded-md border border-input bg-transparent px-3 text-sm"
          {...register("eventType")}
        >
          {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>,
      )}
      {field("venue", "Venue", <Input id="venue" placeholder="The Forest, Karen" {...register("venue")} />)}
      {field("date", "Date", <Input id="date" type="date" {...register("date")} />)}
      {field("time", "Time (optional)", <Input id="time" type="time" {...register("time")} />)}
      <div className="sm:col-span-2">
        {field(
          "coverImageUrl",
          "Cover photo link (optional)",
          <Input id="coverImageUrl" placeholder="https://..." {...register("coverImageUrl")} />,
        )}
      </div>
      <div className="sm:col-span-2">
        {field(
          "welcomeMessage",
          "Welcome message (optional)",
          <Textarea id="welcomeMessage" rows={4} placeholder="We can't wait to celebrate with you." {...register("welcomeMessage")} />,
        )}
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={isSubmitting} className="w-full cursor-pointer rounded-full sm:w-auto">
          {isSubmitting && <Spinner />} {submitLabel}
        </Button>
      </div>
    </form>
  );
}
