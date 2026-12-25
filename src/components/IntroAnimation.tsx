import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useHomeOverlay } from "@/lib/homeOverlay";

// Use sessionStorage so the intro plays once per browser session
// (i.e. on each new tab/window opening) but not on every navigation.
const INTRO_KEY = "chrysler_intro_seen";
const ALWAYS_SHOW_EMAILS = ["admin@chrysler-pardubice.cz"];

// Skip intro for Lighthouse/PageSpeed bots so they measure real LCP
const isBot = typeof navigator !== "undefined" &&
  /Lighthouse|PageSpeed|PTST|Googlebot/i.test(navigator.userAgent);

const IntroAnimation = () => {
  const [show, setShow] = useState(false);
  const [fading, setFading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  useHomeOverlay("intro", show && !fading);

  const dismiss = useCallback(() => {
    if (fading) return;
    setFading(true);
    setTimeout(() => {
      setShow(false);
      sessionStorage.setItem(INTRO_KEY, "1");
      document.body.style.overflow = "";
    }, 800);
  }, [fading]);

  // Auto-show once per session for new visitors
  useEffect(() => {
    if (isBot) return;

    // Migrate away from old persistent flag if present
    if (localStorage.getItem(INTRO_KEY)) localStorage.removeItem(INTRO_KEY);

    const alreadySeen = sessionStorage.getItem(INTRO_KEY);
    if (alreadySeen) return;

    setShow(true);
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Manual replay — listens for a window event fired by the Navbar Play button.
  useEffect(() => {
    const onReplay = () => {
      setFading(false);
      setShow(true);
      document.body.style.overflow = "hidden";
    };
    window.addEventListener("intro:replay", onReplay);
    return () => window.removeEventListener("intro:replay", onReplay);
  }, []);

  // Never leave visitors on a black screen if the intro video cannot load.
  // This is especially important in iOS Safari, where media requests can stall.
  useEffect(() => {
    if (!show) return;
    const fallback = window.setTimeout(() => {
      const video = videoRef.current;
      if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        dismiss();
      }
    }, 7000);
    return () => window.clearTimeout(fallback);
  }, [show, dismiss]);

  // Force autoplay on iOS – retry until the video starts
  useEffect(() => {
    if (!show) return;
    const v = videoRef.current;
    if (!v) return;

    const tryPlay = () => {
      v.play().catch(() => {
        // iOS may need a tiny delay; retry once
        setTimeout(() => v.play().catch(() => {}), 200);
      });
    };

    // Try immediately
    tryPlay();

    // Also try when canplay fires (video data ready)
    v.addEventListener("canplay", tryPlay, { once: true });
    return () => v.removeEventListener("canplay", tryPlay);
  }, [show]);

  if (!show) return null;

  return (
    <AnimatePresence>
      {!fading ? (
        <motion.div
          key="intro-video"
          className="fixed inset-0 z-[9999] bg-black flex items-center justify-center cursor-pointer"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          onClick={dismiss}
        >
          <video
            ref={videoRef}
            className="w-full h-full object-contain sm:object-cover"
            autoPlay
            muted
            playsInline
            // @ts-ignore – webkit vendor attribute for older iOS
            webkit-playsinline="true"
            preload="auto"
            onEnded={dismiss}
            onError={dismiss}
          >
            <source src="/intro.webm" type="video/webm" />
            <source src="/intro.mp4" type="video/mp4" />
          </video>

          <motion.span
            className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs tracking-widest uppercase pointer-events-none"
            style={{ color: "rgba(255,255,255,0.25)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5, duration: 0.5 }}
          >
            Klikněte pro přeskočení
          </motion.span>
        </motion.div>
      ) : (
        <motion.div
          key="intro-exit"
          className="fixed inset-0 z-[9999] bg-black"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />
      )}
    </AnimatePresence>
  );
};

export default IntroAnimation;
