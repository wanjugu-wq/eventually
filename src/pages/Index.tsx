import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { Authenticated, Unauthenticated } from "convex/react";
import {
  ArrowRight,
  Check,
  Envelope,
  Gift,
  Images,
  QrCode,
  Television,
  VideoCamera,
  Wallet,
} from "@phosphor-icons/react";
import Logo from "@/components/logo.tsx";
import Polaroid from "@/components/polaroid.tsx";
import SiteFooter from "@/components/site-footer.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Button } from "@/components/ui/button.tsx";

const PHOTOS = [
  { src: "https://images.unsplash.com/photo-1633104502699-b2ecf0fee294?w=600&q=80", caption: "the first look", rot: "rotate-[-6deg]" },
  { src: "https://images.unsplash.com/photo-1533294160622-d5fece3e080d?w=600&q=80", caption: "25 & thriving", rot: "rotate-[4deg]" },
  { src: "https://images.unsplash.com/photo-1699730164892-d7c433524ff3?w=600&q=80", caption: "a toast!", rot: "rotate-[-2deg]" },
];

const FEATURES = [
  { icon: Envelope, title: "Digital RSVP", text: "Guests confirm attendance in seconds. No account, no app." },
  { icon: VideoCamera, title: "Videobook", text: "Short video tributes, kept privately for the hosts." },
  { icon: Wallet, title: "Digital Wallet", text: "Send a gift to the hosts, no envelopes needed." },
  { icon: Gift, title: "Giftbook", text: "A live gift tracker that prevents double purchases." },
  { icon: Images, title: "Gallery", text: "Every point of view of the day, in one place." },
  { icon: Television, title: "Live Screen", text: "Photos, messages and QR codes on the venue screen." },
];

const STEPS = [
  { when: "Before", text: "Create your event, share the invitation QR, collect RSVPs and gifts." },
  { when: "During", text: "Guests scan QR codes around the venue. The Live Screen updates instantly." },
  { when: "After", text: "Photos, videos, tributes and the giftbook become your digital archive." },
];

const PACKAGES = [
  {
    name: "Keepsake",
    tag: "For intimate events",
    price: "From KES 4,500",
    pitch: "Everything your event needs to live beyond the day.",
    items: ["Digital event page", "RSVP", "Guest gallery", "Event QR", "Digital giftbook", "Guest messages", "Event archive"],
    featured: false,
  },
  {
    name: "Signature",
    tag: "The complete digital event experience",
    price: "From KES 9,500",
    pitch: "Turn your event into an experience guests can participate in.",
    items: ["Everything in Keepsake", "Digital Videobook", "Digital Wallet", "Live Event Screen", "Real-time updates", "Multiple QR experiences", "Post-event archive"],
    featured: true,
  },
  {
    name: "Business",
    tag: "For event professionals",
    price: "Custom pricing",
    pitch: "Your events. Your clients. Your digital experience.",
    items: ["Multiple events", "Client management", "Reusable templates", "Business branding", "Custom domains", "Analytics", "White-label options"],
    featured: false,
  },
];

const rise = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

function HostCta({ label = "Create your event" }: { label?: string }) {
  return (
    <>
      <Authenticated>
        <Button asChild size="lg" className="cursor-pointer rounded-full px-7">
          <Link to="/dashboard">
            Go to dashboard <ArrowRight />
          </Link>
        </Button>
      </Authenticated>
      <Unauthenticated>
        <SignInButton className="rounded-full px-7" size="lg" signInText={label} showIcon={false} />
      </Unauthenticated>
    </>
  );
}

export default function Index() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <header className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-6 md:px-10">
        <Logo />
        <nav className="hidden items-center gap-8 text-[14px] text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#how" className="hover:text-foreground">How it works</a>
          <a href="#packages" className="hover:text-foreground">Packages</a>
        </nav>
        <HostCta label="Sign in" />
      </header>

      <section className="mx-auto grid max-w-[1500px] items-center gap-14 px-6 pt-10 pb-20 md:px-10 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
        <motion.div
          initial="hidden"
          animate="show"
          transition={{ staggerChildren: 0.12 }}
        >
          <motion.p variants={rise} className="text-[12px] uppercase tracking-[0.25em] text-muted-foreground">
            The digital memory of your event
          </motion.p>
          <motion.h1
            variants={rise}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="pt-6 font-serif text-[clamp(3.2rem,7vw,7.5rem)] leading-[0.86] tracking-[-0.055em] text-balance"
          >
            One event. Every memory, gift <em>and</em> message.
          </motion.h1>
          <motion.p variants={rise} className="max-w-[520px] pt-8 text-[17px] leading-[1.7] text-muted-foreground">
            RSVPs, video tributes, gifts, photos and a live venue screen. Guests just scan a QR code. No accounts, no WhatsApp chaos.
          </motion.p>
          <motion.div variants={rise} className="flex flex-wrap items-center gap-4 pt-10">
            <HostCta />
            <a href="#packages" className="text-[14px] underline underline-offset-4 hover:opacity-60">
              See packages
            </a>
          </motion.div>
        </motion.div>

        <div className="relative mx-auto h-[380px] w-full max-w-[520px] md:h-[480px]">
          {PHOTOS.map((p, i) => (
            <motion.div
              key={p.caption}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.15, duration: 0.7, ease: "easeOut" }}
              className={[
                "absolute w-[46%] max-w-[240px]",
                i === 0 ? "top-[4%] left-[2%]" : i === 1 ? "top-[12%] right-[2%]" : "bottom-0 left-[28%]",
              ].join(" ")}
            >
              <Polaroid src={p.src} caption={p.caption} className={p.rot} />
            </motion.div>
          ))}
          <p className="absolute right-[4%] bottom-[2%] rotate-[-4deg] font-mono text-[22px] text-muted-foreground">
            scan, share, keep forever
          </p>
        </div>
      </section>

      <section id="features" className="border-y border-border bg-[#242321] text-[#f9f8f5]">
        <div className="mx-auto max-w-[1500px] px-6 py-20 md:px-10 md:py-28">
          <h2 className="max-w-[800px] font-serif text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.9] tracking-[-0.05em]">
            Not just an invitation. The interaction layer of your event.
          </h2>
          <div className="grid gap-px pt-14 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="border-t border-[#484641] py-8 pr-6">
                <f.icon size={28} weight="light" />
                <h3 className="pt-5 font-serif text-[30px] tracking-[-0.04em]">{f.title}</h3>
                <p className="pt-2 text-[15px] leading-[1.6] text-[#bbb6ae]">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-[1500px] px-6 py-20 md:px-10 md:py-28">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="font-serif text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.9] tracking-[-0.05em]">
            Before. During. After.
          </h2>
          <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
            <QrCode size={20} /> Powered by a private QR for every event
          </p>
        </div>
        <div className="grid gap-8 pt-14 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.when}>
              <p className="font-mono text-[26px] text-muted-foreground">0{i + 1}</p>
              <h3 className="border-b border-border pb-4 font-serif text-[38px] tracking-[-0.04em]">{s.when}</h3>
              <p className="pt-4 text-[15px] leading-[1.7] text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="packages" className="border-t border-border bg-secondary/50">
        <div className="mx-auto max-w-[1500px] px-6 py-20 md:px-10 md:py-28">
          <h2 className="font-serif text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.9] tracking-[-0.05em]">Packages</h2>
          <div className="grid gap-6 pt-14 lg:grid-cols-3">
            {PACKAGES.map((p) => (
              <div
                key={p.name}
                className={
                  p.featured
                    ? "flex flex-col bg-[#242321] p-8 text-[#f9f8f5] shadow-[0_20px_50px_rgba(0,0,0,0.12)] lg:-translate-y-4"
                    : "flex flex-col border border-border bg-card p-8"
                }
              >
                <p className="text-[11px] uppercase tracking-[0.22em] opacity-70">{p.tag}</p>
                <h3 className="pt-4 font-serif text-[48px] leading-none tracking-[-0.05em]">{p.name}</h3>
                <p className="pt-3 text-[15px] font-medium">{p.price}</p>
                <p className="pt-4 font-mono text-[21px] leading-tight opacity-80">{p.pitch}</p>
                <ul className="flex-1 space-y-2.5 pt-6 text-[14px]">
                  {p.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check size={16} className="mt-0.5 shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
                {p.featured && <p className="pt-6 text-[11px] uppercase tracking-[0.2em] opacity-60">Most popular</p>}
              </div>
            ))}
          </div>
          <div className="flex justify-center pt-14">
            <HostCta label="Start your event" />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
