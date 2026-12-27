import { Link } from "react-router-dom";
import { Phone, Mail, MapPin } from "lucide-react";
import logoPardubice from "@/assets/logo-pardubice.webp";
import MobileViewToggle from "@/components/MobileViewToggle";

const Footer = () => (
  <footer className="border-t border-border" style={{
    background: 'linear-gradient(180deg, hsl(218 45% 8%), hsl(218 50% 6%))',
    paddingBottom: 'var(--bottom-dock-height, 52px)',
  }}>
    <div className="container mx-auto px-4 py-16">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <img src={logoPardubice} alt="Chrysler - Dodge Pardubice" className="h-16 w-auto mb-4 drop-shadow-lg" />
          <p className="text-sm text-muted-foreground leading-relaxed font-montserrat">
            U nás prodejem cesta teprve začíná. Vítejte v rodině Chrysler - Dodge.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4 font-serif">Navigace</h4>
          <div className="flex flex-col gap-2">
            {[
              { label: "Skladové vozy", path: "/vozidla" },
              { label: "Dovoz na zakázku", path: "/dovoz" },
              { label: "Výkup vozidel", path: "/vykup" },
              { label: "Servis", path: "/servis" },
              { label: "O nás", path: "/o-nas" },
            ].map((item) => (
              <Link key={item.path} to={item.path} className="text-sm text-muted-foreground hover:text-primary transition-colors font-montserrat">
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4 font-serif">Kontakt</h4>
          <div className="flex flex-col gap-3 text-sm text-muted-foreground font-montserrat">
            <p className="font-semibold text-foreground text-xs uppercase tracking-wider mb-1">Prodej a výkup vozidel</p>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary" /> +420 603 559 767</div>
            <p className="font-semibold text-foreground text-xs uppercase tracking-wider mb-1 mt-2">Prodej nových autodílů</p>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary" /> +420 737 842 460</div>
            <p className="font-semibold text-foreground text-xs uppercase tracking-wider mb-1 mt-2">Prodej použitých autodílů</p>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary" /> +420 603 372 911</div>
            <p className="font-semibold text-foreground text-xs uppercase tracking-wider mb-1 mt-2">Autoservis</p>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary" /> +420 603 559 767</div>
            <p className="font-semibold text-foreground text-xs uppercase tracking-wider mb-1 mt-2">Pevná linka</p>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary" /> 466 931 611</div>
            <div className="flex items-center gap-2 mt-2"><Mail className="w-4 h-4 text-primary" /> obchod@chrysler.cz</div>
            <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" /> Lukovna 11, Pardubice</div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-foreground mb-4 font-serif">Otevírací doba</h4>
          <div className="flex flex-col gap-1 text-sm text-muted-foreground font-montserrat">
            <p>Po–Pá: 8:00 – 11:30 a 12:30 – 17:00</p>
            <p>So–Ne: Zavřeno</p>
          </div>
        </div>
      </div>

      <div className="metallic-divider mt-12 mb-6" />
      <div className="text-center text-xs text-muted-foreground font-montserrat">
        © {new Date().getFullYear()} Chrysler - Dodge Pardubice — CHDP s.r.o. IČO: 27527638 — Všechna práva vyhrazena.
      </div>
    </div>
    <MobileViewToggle />
  </footer>
);

export default Footer;
