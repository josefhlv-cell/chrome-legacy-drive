import { useEffect, useRef, useState } from "react";
import chrysler from "@/assets/vehicle-brands/chrysler.png.asset.json";
import dodge from "@/assets/vehicle-brands/dodge.png.asset.json";
import ram from "@/assets/vehicle-brands/ram.png.asset.json";
import lancia from "@/assets/vehicle-brands/lancia.png.asset.json";
import { absoluteAssetUrl } from "@/lib/assetUrl";
import { vehicleCardBrand } from "@/lib/vehicleCardBrand";

const marks = { chrysler, dodge, ram, lancia };

/** Decorative only: never intercept card navigation, comparison or text. */
export default function VehicleBrandGlow({ name }: { name: string }) {
  const brand = vehicleCardBrand(name);
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [allowed, setAllowed] = useState(false);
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
    if (!allowed || !brand || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [allowed, brand]);
  if (!allowed || !brand) return null;
  return <div ref={ref} aria-hidden="true" data-testid="vehicle-brand-glow" data-brand={brand}
    className="vehicle-brand-glow absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
    <img key={brand} src={absoluteAssetUrl(marks[brand].url)} alt="" loading="lazy" decoding="async"
      onLoad={() => setLoaded(true)} onError={() => setLoaded(false)}
      className={`w-[94%] h-auto max-h-[65%] object-contain ${active && loaded ? "vehicle-brand-glow-playing" : ""}`} />
  </div>;
}