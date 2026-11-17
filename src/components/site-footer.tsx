import Logo from "./logo.tsx";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-4 px-6 py-10 md:flex-row md:items-center md:justify-between md:px-10">
        <Logo />
        <p className="text-[13px] text-muted-foreground">
          One event. Every memory, gift and message. All in one place.
        </p>
        <p className="text-[12px] uppercase tracking-[0.2em] text-muted-foreground">
          &copy; {new Date().getFullYear()} eventually.
        </p>
      </div>
    </footer>
  );
}
