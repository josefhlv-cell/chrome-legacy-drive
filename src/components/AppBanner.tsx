import { useState, useEffect, useRef } from "react";
import { X, Car, Wrench, BookOpen, ShieldCheck, Download, Smartphone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useHomeOverlay } from "@/lib/homeOverlay";
import appPreview from "@/assets/chdp-garaz-screen.webp.asset.json";
import { absoluteAssetUrl } from "@/lib/assetUrl";

const SHOWN_KEY = "app-modal-shown";
const AUTO_CLOSE_MS = 20000;

const AppBanner = () => {
  const [open, setOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_CLOSE_MS / 1000);
  const [keepOpen, setKeepOpen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  useHomeOverlay("app", open);

  const clearTimers = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const close = () => {
    setOpen(false);
    clearTimers();
  };

  const openModal = () => {
    setOpen(true);
    setKeepOpen(false);
    setSecondsLeft(AUTO_CLOSE_MS / 1000);
    clearTimers();
    timerRef.current = window.setTimeout(() => setOpen(false), AUTO_CLOSE_MS);
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
  };

  const handleKeepOpen = () => {
    clearTimers();
    setKeepOpen(true);
  };

  // Auto-open for new visitors (once per session)
  useEffect(() => {
    const shown = sessionStorage.getItem(SHOWN_KEY);
    if (!shown) {
      sessionStorage.setItem(SHOWN_KEY, "1");
      openModal();
    }
  }, []);

  // Intercept ANY click on a link to the app domain
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const anchor = target.closest("a") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      // Stažení instalačního souboru aplikace (.apk) se nikdy neblokuje.
      if (href.endsWith(".apk")) return;
      if (
        href.includes("chryslerpardubice.site") &&
        !href.includes("chdp.chryslerpardubice.site")
      ) {
        e.preventDefault();
        e.stopPropagation();
        openModal();
      }
    };
    document.addEventListener("click", handler, true);
    return () => document.removeEventListener("click", handler, true);
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label="CHDP Garáž"
        >
          <motion.div
            initial={{ y: 30, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3 }}
            className="relative w-full max-w-4xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border border-primary/40 bg-background shadow-2xl font-montserrat"
            onClick={(e) => e.stopPropagation()}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(ellipse_at_85%_35%,hsl(var(--primary)/0.24),transparent_65%)]" />
            <div className="relative p-5 md:p-10">
              <div className="mb-5 flex items-center justify-between gap-3 md:mb-8">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/40 bg-primary/15 text-foreground"><Car className="h-6 w-6" aria-hidden="true" /></span>
                  <span className="text-sm font-semibold tracking-wide text-foreground">CHDP Garáž</span>
                </div>
                <button onClick={close} className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label="Zavřít">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid items-center gap-x-10 gap-y-4 md:grid-cols-[minmax(0,1fr)_220px] md:gap-y-6">
                <div className="md:col-start-1 md:row-start-1">
                  <h2 className="font-serif text-3xl font-bold leading-tight text-foreground md:text-5xl">Vaše garáž.<br />Vždy po ruce.</h2>
                  <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground md:mt-5 md:text-base">Servis, historie a péče o vůz v jedné aplikaci.</p>
                </div>
                <div className="grid grid-cols-3 gap-2 md:col-start-1 md:row-start-2 md:gap-3">
                  {[
                    { Icon: Wrench, label: "Objednání servisu" },
                    { Icon: BookOpen, label: "Servisní knížka" },
                    { Icon: ShieldCheck, label: "Péče o vůz" },
                  ].map(({ Icon, label }) => (
                    <div key={label} className="flex flex-col items-center justify-center gap-2 rounded-xl border border-primary/30 bg-secondary/40 px-2 py-3 text-center md:gap-3 md:py-5">
                      <Icon className="h-6 w-6 text-primary md:h-8 md:w-8" strokeWidth={1.5} aria-hidden="true" />
                      <span className="text-[11px] font-medium leading-snug text-foreground md:text-xs">{label}</span>
                    </div>
                  ))}
                </div>

                <div className="mx-auto w-[106px] rounded-[20px] border border-primary/50 bg-secondary p-1 shadow-xl md:col-start-2 md:row-span-3 md:row-start-1 md:w-[210px] md:rounded-[30px] md:p-2">
                  <img src={absoluteAssetUrl(appPreview.url)} alt="Skutečná obrazovka aplikace CHDP Garáž – Virtuální garáž" className="block h-auto w-full rounded-[15px] md:rounded-[23px]" width={768} height={1511} loading="eager" decoding="async" />
                </div>

                <div className="md:col-start-1 md:row-start-3">
                  <div className="grid gap-2 sm:grid-cols-2 md:gap-3">
                    <a href="https://chryslerpardubice.site/__l5e/assets-v1/77ce6d1c-f5bd-416f-9bb9-788e36b96ff6/chdp-garaz-android.apk" download className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-3 py-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
                      <Download className="h-4 w-4 shrink-0" aria-hidden="true" />Stáhnout pro Android
                    </a>
                    <a href="https://apps.apple.com/app/id6807151165" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary/60 bg-background/50 px-3 py-3 text-xs font-semibold text-foreground transition-colors hover:bg-primary/10">
                      <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />Stáhnout pro iOS
                    </a>
                  </div>
                  <button onClick={close} className="mx-auto mt-2 block min-h-11 text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground">Pokračovat na web</button>
                </div>
              </div>

              <div className="mt-3 flex min-h-8 items-center justify-between gap-3 border-t border-primary/15 pt-3 text-[10px] text-muted-foreground md:mt-6 md:text-xs">
                <span>{keepOpen ? "Prozkoumejte aplikaci v klidu." : <>Zavře se za <span className="tabular-nums">{secondsLeft} s</span></>}</span>
                {!keepOpen && <button onClick={handleKeepOpen} className="min-h-8 rounded-lg px-2 text-foreground transition-colors hover:bg-primary/10">Nezavírat okno</button>}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AppBanner;
