import { QRCodeSVG } from "qrcode.react";
import { X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button.tsx";

type Props = { url: string; title: string; countdown: string; onClose: () => void };

// Venue display: large, high-contrast QR that updates live as the token rotates
export default function QrFullscreen({ url, title, countdown, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-[#242321] p-6 text-[#f9f8f5]">
      <Button
        size="icon"
        variant="ghost"
        onClick={onClose}
        aria-label="Close full screen"
        className="absolute top-4 right-4 cursor-pointer text-[#f9f8f5] hover:bg-white/10 hover:text-[#f9f8f5]"
      >
        <X size={22} />
      </Button>
      <p className="text-center font-serif text-[clamp(2.5rem,7vw,5rem)] leading-none tracking-[-0.05em] text-balance">{title}</p>
      <div className="bg-white p-5">
        <QRCodeSVG value={url} size={320} fgColor="#242321" className="h-auto w-[min(70vw,55vh)]" />
      </div>
      <p className="font-mono text-[26px]">Scan to join &middot; changes in <span className="tabular-nums">{countdown}</span></p>
    </div>
  );
}
