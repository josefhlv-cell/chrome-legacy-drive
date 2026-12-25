import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useFeatureFlag } from "@/hooks/useFeatureFlags";
import logoPardubice from "@/assets/logo-pardubice.webp";
import AnimatedBackground from "@/components/AnimatedBackground";
import homeLights from "@/assets/home-lights.mp4.asset.json";
import homeLightsOff from "@/assets/home-lights-off.webp.asset.json";
import { absoluteAssetUrl } from "@/lib/assetUrl";
import { useHomeCovered } from "@/lib/homeOverlay";

// The fallback is the unlit first frame, never the old illuminated photograph.
const heroImage = absoluteAssetUrl(homeLightsOff.url);

const HeroSection = () => {
  const [visible, setVisible] = useState(false);
  const covered = useHomeCovered();
  // Returns false while the setting is still loading, so the button never flashes
  // before we know whether the feature is on.
  const tourEnabled = useFeatureFlag("feature_pacifica_tour_enabled");

  useEffect(() => {
    // Trigger CSS animation after mount
    requestAnimationFrame(() => setVisible(true));
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0">
        <img src={heroImage} alt="Chrysler - Dodge Pardubice" className="w-full h-full object-cover" width={1920} height={1297} fetchPriority="high" decoding="async" loading="eager" />
        <AnimatedBackground active={!covered} src={absoluteAssetUrl(homeLights.url)} poster={heroImage} playbackRate={1.7} startTime={0.5} testId="home-background-video" />
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(135deg, hsl(218 50% 7% / 0.95) 0%, hsl(218 50% 7% / 0.75) 40%, hsl(218 50% 7% / 0.3) 100%)',
        }} />
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(to top, hsl(218 50% 7%) 0%, transparent 40%, hsl(218 50% 7% / 0.15) 100%)',
        }} />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 70% 30%, hsla(215, 55%, 48%, 0.08) 0%, transparent 60%)',
        }} />
        <div className="absolute bottom-0 left-0 right-0 h-[3px]" style={{
          background: 'linear-gradient(90deg, transparent 5%, hsla(210, 15%, 55%, 0.3) 30%, hsla(38, 45%, 55%, 0.2) 50%, hsla(210, 15%, 55%, 0.3) 70%, transparent 95%)',
        }} />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div
          className="max-w-2xl transition-all duration-700 ease-out"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(40px)',
          }}
        >
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-wide text-foreground leading-tight mb-6 italic font-serif" style={{
            textShadow: '0 2px 12px hsla(0, 0%, 0%, 0.5), 0 0 40px hsla(215, 55%, 48%, 0.1)',
          }}>
            „Nejsme jen prodejci,
            <br />
            jsme vaši <span className="text-primary" style={{ textShadow: '0 0 20px hsla(215, 55%, 48%, 0.3)' }}>partneři</span>
            <br />
            na každém kilometru vaší cesty."
          </h1>
          <blockquote className="border-l-2 border-primary/40 pl-4 mb-10 max-w-lg">
            <p className="text-sm md:text-base text-muted-foreground italic leading-relaxed font-montserrat">
              Vítejte na stránkách www.chrysler.cz. Představujeme Vám tímto firmu, která bezesporu patří mezi ty, jež se snaží být vždy firmou průhlednou, legitimní a ve svém přístupu ke klientům vždy korektní.
            </p>
          </blockquote>
          <img src={logoPardubice} alt="Chrysler - Dodge Pardubice" className="h-12 md:h-16 w-auto mb-8 drop-shadow-lg" width={179} height={200} fetchPriority="high" decoding="async" loading="eager" />
          <div className="flex flex-col items-start gap-4">
            <div className="flex flex-wrap gap-4">
              <Link to="/vozidla" className="chrome-button inline-block text-center">
                Zobrazit vozidla
              </Link>
              <Link to="/servis" className="outline-button inline-block text-center">
                Servis
              </Link>
            </div>
            {tourEnabled && (
              <Link
                to="/pacifica-prohlidka"
                className="outline-button inline-flex items-center justify-center gap-2 text-center w-full sm:w-auto"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
                Virtuální prohlídka Pacifica
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
