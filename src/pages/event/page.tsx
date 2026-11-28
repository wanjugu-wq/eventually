import { useQuery } from "convex/react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useState } from "react";
import { CalendarBlank, ChatCircleText, Gift, Images, MapPin, QrCode, VideoCamera, Wallet } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import Logo from "@/components/logo.tsx";
import { formatEventDate } from "@/lib/format.ts";
import RsvpForm from "./_components/rsvp-form.tsx";
import Giftbook from "./_components/giftbook.tsx";
import GuestGallery from "./_components/guest-gallery.tsx";
import GuestMessageForm from "./_components/guest-message-form.tsx";
import VideoBook from "./_components/video-book.tsx";
import { useGuestPass } from "./_hooks/use-guest-pass.ts";
import { getGuestKey } from "@/lib/guest-identity.ts";

const ACTIONS: { icon: typeof Gift; label: string; target?: string }[] = [
  { icon: Images, label: "Share photos", target: "gallery" },
  { icon: ChatCircleText, label: "Leave a message", target: "messages" },
  { icon: Gift, label: "Giftbook", target: "giftbook" },
  { icon: Wallet, label: "Send a gift" },
  { icon: VideoCamera, label: "Video tribute", target: "video-book" },
];

export default function GuestEventPage() {
  const { slug = "" } = useParams();
  const { pass, redeeming, scanError } = useGuestPass(slug);
  const [guestKey] = useState(getGuestKey);
  const event = useQuery(api.events.getBySlug, redeeming ? "skip" : { slug, pass });

  if (event === undefined) {
    return <div className="mx-auto max-w-3xl space-y-4 p-6"><Skeleton className="h-72" /><Skeleton className="h-40" /></div>;
  }
  if (event === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <Logo />
        <p className="pt-8 font-serif text-[40px] tracking-[-0.04em]">Event not found</p>
        <p className="pt-2 text-muted-foreground">Check the link or QR code you received.</p>
      </div>
    );
  }
  if (event.locked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <Logo />
        <QrCode size={56} weight="light" className="mt-12" />
        <p className="pt-6 font-serif text-[40px] leading-none tracking-[-0.04em]">Private event</p>
        <p className="max-w-sm pt-4 font-mono text-[22px] leading-snug text-muted-foreground">
          {scanError ?? "Scan the live QR code from your hosts to open this event."}
        </p>
        <p className="max-w-sm pt-4 text-[13px] text-muted-foreground">
          The code changes regularly to keep the event private. Once scanned, this device stays in.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden bg-[#242321] text-[#f9f8f5]">
        {event.coverImageUrl && (
          <img src={event.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        )}
        <div className="relative mx-auto max-w-3xl px-6 pt-8 pb-20 text-center md:pb-28">
          <p className="font-serif text-[22px] tracking-[-0.05em] opacity-80">eventually.</p>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
            <p className="pt-16 text-[12px] uppercase tracking-[0.25em] opacity-80">{event.title}</p>
            <h1 className="pt-4 font-serif text-[clamp(3.2rem,10vw,7rem)] leading-[0.85] tracking-[-0.055em] text-balance">
              {event.hosts}
            </h1>
            <div className="flex flex-col items-center gap-2 pt-8 text-[14px] opacity-90 sm:flex-row sm:justify-center sm:gap-6">
              <span className="flex items-center gap-1.5"><CalendarBlank /> {formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</span>
              <span className="flex items-center gap-1.5"><MapPin /> {event.venue}</span>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-6 py-14">
        {event.welcomeMessage && (
          <p className="pb-12 text-center font-mono text-[26px] leading-snug text-muted-foreground">
            &ldquo;{event.welcomeMessage}&rdquo;
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 pb-14 sm:grid-cols-5">
          {ACTIONS.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => a.target ? document.getElementById(a.target)?.scrollIntoView({ behavior: "smooth" }) : toast("Coming soon!")}
              className="flex cursor-pointer flex-col items-center gap-2 border border-border bg-card px-3 py-5 text-center text-[13px] transition-colors last:col-span-2 hover:border-foreground sm:last:col-span-1"
            >
              <a.icon size={26} weight="light" /> {a.label}
            </button>
          ))}
        </div>

        <div className="border border-border bg-card p-6 md:p-10">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">RSVP</p>
          <h2 className="pt-2 pb-8 font-serif text-[clamp(2.2rem,5vw,3.2rem)] leading-none tracking-[-0.05em]">Will you be there?</h2>
          <RsvpForm eventId={event._id} hosts={event.hosts} pass={pass} />
        </div>

        <div id="gallery" className="scroll-mt-6 pt-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Guest Gallery</p>
          <h2 className="pt-2 pb-2 font-serif text-[clamp(2.2rem,5vw,3.2rem)] leading-none tracking-[-0.05em]">Share the moments</h2>
          <p className="pb-8 font-mono text-[21px] text-muted-foreground">Every photo and video you share lands in one shared album.</p>
          <GuestGallery eventId={event._id} pass={pass} guestKey={guestKey} />
        </div>

        <div id="video-book" className="scroll-mt-6 pt-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Video Book</p>
          <h2 className="pt-2 pb-2 font-serif text-[clamp(2.2rem,5vw,3.2rem)] leading-none tracking-[-0.05em]">Record a tribute</h2>
          <p className="pb-8 font-mono text-[21px] text-muted-foreground">Leave a personal video message for the hosts.</p>
          <VideoBook eventId={event._id} pass={pass} guestKey={guestKey} />
        </div>

        <div id="messages" className="scroll-mt-6 pt-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Messages</p>
          <h2 className="pt-2 pb-2 font-serif text-[clamp(2.2rem,5vw,3.2rem)] leading-none tracking-[-0.05em]">Write to {event.hosts}</h2>
          <p className="pb-8 font-mono text-[21px] text-muted-foreground">A few words they can keep forever.</p>
          <GuestMessageForm eventId={event._id} pass={pass} guestKey={guestKey} hosts={event.hosts} />
        </div>

        <div id="giftbook" className="scroll-mt-6 pt-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Digital Giftbook</p>
          <h2 className="pt-2 pb-2 font-serif text-[clamp(2.2rem,5vw,3.2rem)] leading-none tracking-[-0.05em]">Choose a gift</h2>
          <p className="pb-8 font-mono text-[21px] text-muted-foreground">Pledge a gift so no one else buys the same one.</p>
          <Giftbook eventId={event._id} hosts={event.hosts} pass={pass} />
        </div>
      </div>
      <p className="pb-10 text-center text-[12px] text-muted-foreground">Made with eventually.</p>
    </div>
  );
}