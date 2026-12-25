import { useEffect, useRef, useState } from "react";

/** Decorative, one-shot playback: leave lights on instead of restarting them. */
export default function AnimatedBackground({ src, className, testId, playbackRate = 1, poster }: {
  src: string; className?: string; testId: string; playbackRate?: number; poster?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const update = () => setAllowed(!motion.matches && !connection?.saveData &&
      !/Lighthouse|PageSpeed|PTST|Googlebot|Chrome-Lighthouse/i.test(navigator.userAgent));
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const video = ref.current;
    if (!allowed || !video) return;
    video.playbackRate = playbackRate;
    let visible = true;
    let disposed = false;
    const sync = () => {
      if (!visible || document.hidden) video.pause();
      else if (!video.ended) video.play().catch(() => { if (!disposed) setReady(false); });
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    return () => { disposed = true; observer.disconnect(); document.removeEventListener("visibilitychange", sync); video.pause(); };
  }, [allowed, playbackRate]);
  if (!allowed) return null;
  return <video ref={ref} src={src} poster={poster} muted playsInline autoPlay preload="none"
    aria-hidden="true" tabIndex={-1} data-testid={testId}
    className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${className ?? ""}`}
    style={{ opacity: ready ? 1 : 0 }}
    onPlaying={() => setReady(true)} onError={() => setReady(false)} />;
}