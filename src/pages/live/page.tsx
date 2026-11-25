import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, ArrowsIn, ArrowsOut, CaretLeft, CaretRight, Pause, Play } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { formatCountdown, useRotatingToken } from "@/pages/dashboard/events/_hooks/use-rotating-token.ts";

// Query-string name the guest page reads the rotating QR token from.
// Must match what share-card.tsx puts in the QR link.
const TOKEN_PARAM = "t";

type Photo = { _id: string; url: string; guestName: string; caption?: string; featured: boolean };
type Message = { _id: string; guestName: string; body: string };
type Slide =
  | { kind: "photo"; key: string; photo: Photo }
  | { kind: "message"; key: string; message: Message }
  | { kind: "qr"; key: string };

// Photos lead; a guest message follows every 3 photos and a QR slide every 8
function buildSlides(photos: Photo[], messages: Message[]): Slide[] {
  const slides: Slide[] = [];
  let m = 0;
  photos.forEach((photo, n) => {
    slides.push({ kind: "photo", key: `p-${photo._id}`, photo });
    if ((n + 1) % 3 === 0 && messages.length > 0) {
      const message = messages[m % messages.length];
      slides.push({ kind: "message", key: `m-${message._id}-${m}`, message });
      m++;
    }
    if ((n + 1) % 8 === 0) slides.push({ kind: "qr", key: `qr-${n}` });
  });
  // Few photos so far: still show the messages
  if (m === 0) {
    messages.slice(0, 5).forEach((message) => slides.push({ kind: "message", key: `m-${message._id}`, message }));
  }
  if (slides[slides.length - 1]?.kind !== "qr") slides.push({ kind: "qr", key: "qr-end" });
  return slides;
}

function durationFor(slide: Slide): number {
  if (slide.kind === "photo") return 8000;
  if (slide.kind === "message") return Math.min(20000, 6000 + slide.message.body.length * 70);
  return 12000;
}

function messageSize(length: number): string {
  if (length < 80) return "text-[clamp(2.5rem,7vmin,6rem)]";
  if (length < 200) return "text-[clamp(2rem,5.4vmin,4.5rem)]";
  if (length < 500) return "text-[clamp(1.5rem,4vmin,3.2rem)]";
  return "text-[clamp(1.2rem,3vmin,2.2rem)]";
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex h-screen items-center justify-center bg-[#242321] p-6 text-center text-[#f9f8f5]">{children}</div>;
}

export default function LiveScreenPage() {
  const { eventId } = useParams();
  const id = eventId as Id<"events">;
  const { isLoading, isAuthenticated } = useConvexAuth();
  const data = useQuery(api.liveScreen.get, isAuthenticated ? { eventId: id } : "skip");

  const slides = useMemo(() => buildSlides(data?.photos ?? [], data?.messages ?? []), [data?.photos, data?.messages]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const safeIndex = slides.length ? index % slides.length : 0;
  const current: Slide | undefined = slides[safeIndex];

  const ev = data?.event;
  const rotating = ev?.qrMode === "rotating";
  const { token, secondsLeft } = useRotatingToken(rotating ? ev?.qrSecret : undefined, ev?.qrIntervalMinutes ?? 5);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const joinUrl = ev
    ? rotating
      ? token
        ? `${origin}/e/${ev.slug}?${TOKEN_PARAM}=${token}`
        : null
      : `${origin}/e/${ev.slug}`
    : null;

  const next = useCallback(() => setIndex((i) => i + 1), []);
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // Auto-advance
  useEffect(() => {
    if (paused || !current) return;
    const t = setTimeout(next, durationFor(current));
    return () => clearTimeout(t);
  }, [paused, current, next]);

  // A freshly uploaded photo jumps the queue so guests see their photo within seconds
  const latestId = data?.photos[0]?._id;
  const prevLatest = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (prevLatest.current && latestId && latestId !== prevLatest.current) {
      const at = slides.findIndex((s) => s.kind === "photo" && s.photo._id === latestId);
      if (at >= 0) setIndex(at);
    }
    prevLatest.current = latestId;
  }, [latestId, slides]);

  // Preload the next photo so slides never flash empty
  useEffect(() => {
    const upcoming = slides[(safeIndex + 1) % Math.max(slides.length, 1)];
    if (upcoming?.kind === "photo") new Image().src = upcoming.photo.url;
  }, [slides, safeIndex]);

  // Hide controls and the cursor after a few idle seconds
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      setActive(true);
      clearTimeout(timer);
      timer = setTimeout(() => setActive(false), 3000);
    };
    wake();
    window.addEventListener("mousemove", wake);
    window.addEventListener("keydown", wake);
    window.addEventListener("touchstart", wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("touchstart", wake);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === "f") toggleFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, toggleFullscreen]);

  if (isLoading || (isAuthenticated && data === undefined)) {
    return <Centered><p className="font-mono text-[28px]">Loading live screen…</p></Centered>;
  }
  if (!isAuthenticated) {
    return (
      <Centered>
        <div className="space-y-4">
          <p className="font-serif text-[40px] tracking-[-0.04em]">Sign in to open the Live Screen</p>
          <p className="text-[#b9b3a9]">Sign in on the dashboard in this browser, then reload this page.</p>
          <Link to="/dashboard" className="inline-block border border-[#f9f8f5]/40 px-5 py-2.5 hover:bg-white/10">Go to dashboard</Link>
        </div>
      </Centered>
    );
  }
  if (data === null || !ev || !current) {
    return (
      <Centered>
        <div className="space-y-4">
          <p className="font-serif text-[40px] tracking-[-0.04em]">You don't have access to this event</p>
          <Link to="/dashboard" className="inline-block border border-[#f9f8f5]/40 px-5 py-2.5 hover:bg-white/10">Back to dashboard</Link>
        </div>
      </Centered>
    );
  }

  const controlsClass = `transition-opacity duration-500 ${active ? "opacity-100" : "pointer-events-none opacity-0"}`;
  const iconBtn = "flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-[#f9f8f5] backdrop-blur hover:bg-white/20";

  return (
    <div className={`relative h-screen w-screen overflow-hidden bg-[#242321] text-[#f9f8f5] ${active ? "" : "cursor-none"}`}>
      {/* Slide */}
      <div key={`${current.key}-${safeIndex}`} className="animate-in fade-in absolute inset-0 duration-1000">
        {current.kind === "photo" && (
          <div className="relative flex h-full w-full items-center justify-center">
            <img src={current.photo.url} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-3xl" />
            <figure className="relative -rotate-[1.2deg] bg-white p-[1.4vmin] pb-[2.6vmin] shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
              <img
                src={current.photo.url}
                alt={current.photo.caption ?? `Photo from ${current.photo.guestName}`}
                className="block max-h-[68vh] max-w-[80vw] object-contain"
              />
              <figcaption className="max-w-[80vw] truncate pt-[1.4vmin] text-center font-mono text-[clamp(1.5rem,3.6vmin,3rem)] leading-tight text-[#4f4b45]">
                {current.photo.caption ? `${current.photo.caption} · ${current.photo.guestName}` : current.photo.guestName}
              </figcaption>
            </figure>
          </div>
        )}

        {current.kind === "message" && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-[4vmin] px-[8vw] text-center">
            <p className={`max-w-[85vw] whitespace-pre-wrap break-words font-mono leading-[1.15] ${messageSize(current.message.body.length)}`}>
              {current.message.body}
            </p>
            <p className="font-serif text-[clamp(1.5rem,4vmin,3rem)] uppercase tracking-[-0.03em] text-[#b8a582]">
              {current.message.guestName}
            </p>
          </div>
        )}

        {current.kind === "qr" && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-[4vmin] p-6 text-center">
            <p className="font-serif text-[clamp(2.5rem,8vmin,6rem)] uppercase leading-none tracking-[-0.05em] text-balance">{ev.hosts}</p>
            {joinUrl ? (
              <div className="bg-white p-[2vmin]">
                <QRCodeSVG value={joinUrl} size={400} fgColor="#242321" className="h-auto w-[40vmin]" />
              </div>
            ) : (
              <div className="size-[44vmin] bg-white/10" />
            )}
            <p className="font-mono text-[clamp(1.6rem,4vmin,3rem)]">
              Scan to share your photos{ev.showMessages ? " & messages" : ""}
              {rotating && <span className="text-[#b9b3a9]"> · changes in <span className="tabular-nums">{formatCountdown(secondsLeft)}</span></span>}
            </p>
          </div>
        )}
      </div>

      {/* Persistent corner QR */}
      {current.kind !== "qr" && joinUrl && (
        <div className="absolute right-[2.5vmin] bottom-[2.5vmin] flex flex-col items-center gap-[0.8vmin] bg-white p-[1.2vmin] text-[#242321]">
          <QRCodeSVG value={joinUrl} size={160} fgColor="#242321" className="h-auto w-[13vmin]" />
          <p className="font-mono text-[clamp(1rem,2.2vmin,1.6rem)] leading-none">Scan to share</p>
        </div>
      )}

      {/* Host names, bottom left */}
      <p className="absolute bottom-[3vmin] left-[3vmin] font-serif text-[clamp(1.2rem,3vmin,2.2rem)] uppercase tracking-[-0.03em] text-[#f9f8f5]/70">
        {ev.hosts}
      </p>

      {/* Controls */}
      <div className={`absolute top-4 right-4 left-4 flex items-center justify-between ${controlsClass}`}>
        <Link to={`/dashboard/events/${id}`} className={iconBtn} aria-label="Back to dashboard"><ArrowLeft size={20} /></Link>
        <div className="flex items-center gap-2">
          <button type="button" className={iconBtn} onClick={prev} aria-label="Previous"><CaretLeft size={20} /></button>
          <button type="button" className={iconBtn} onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"}>
            {paused ? <Play size={20} weight="fill" /> : <Pause size={20} weight="fill" />}
          </button>
          <button type="button" className={iconBtn} onClick={next} aria-label="Next"><CaretRight size={20} /></button>
          <button type="button" className={iconBtn} onClick={toggleFullscreen} aria-label="Toggle full screen">
            {isFullscreen ? <ArrowsIn size={20} /> : <ArrowsOut size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}