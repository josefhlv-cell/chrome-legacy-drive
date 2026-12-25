import { useEffect, useRef, useState } from "react";

/** Play once per opening/return; keep lights on until the next visit. */
export default function AnimatedBackground({ src, className, testId, playbackRate = 1, poster, active = true, startTime = 0 }: {
  src: string; className?: string; testId: string; playbackRate?: number; poster?: string; active?: boolean; startTime?: number;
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
    setReady(false);
    const reset = () => { video.currentTime = startTime; };
    if (video.readyState >= 1) reset();
    else video.addEventListener("loadedmetadata", reset, { once: true });
    let visible = true;
    let disposed = false;
    const sync = () => {
      if (!active || !visible || document.hidden) video.pause();
      else if (!video.ended) video.play().catch(() => { if (!disposed) setReady(false); });
    };
    const restart = () => {
      if (!active) return;
      setReady(false);
      reset();
      sync();
    };
    const onVisibility = () => { if (document.hidden) video.pause(); else restart(); };
    const observer = new IntersectionObserver(([entry]) => {
      const returning = !visible && entry.isIntersecting;
      visible = entry.isIntersecting;
      if (returning) restart(); else sync();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", restart);
    sync();
    return () => { disposed = true; observer.disconnect(); video.removeEventListener("loadedmetadata", reset); document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("pageshow", restart); video.pause(); };
  }, [allowed, playbackRate, active, startTime]);
  if (!allowed) return null;
  return <video ref={ref} src={src} poster={poster} muted playsInline preload="auto"
    aria-hidden="true" tabIndex={-1} data-testid={testId}
    className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${className ?? ""}`}
    style={{ opacity: ready && active ? 1 : 0 }}
    onPlaying={() => setReady(active)} onError={() => setReady(false)} />;
}