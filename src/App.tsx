import { lazy, Suspense, useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LazyMotion, domAnimation } from "framer-motion";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { usePageTracking } from "@/hooks/usePageTracking";
import ScrollToTop from "./components/ScrollToTop.tsx";
import LiveChatWidget from "./components/LiveChatWidget.tsx";
import CompareBar from "./components/CompareBar.tsx";
import AppDownloadBar from "./components/AppDownloadBar.tsx";
import { CompareProvider } from "./contexts/CompareContext.tsx";

// Lazy load all routes — keeps the initial bundle minimal and lets each page stream its own chunk
const Index = lazy(() => import("./pages/Index.tsx"));
const Vehicles = lazy(() => import("./pages/Vehicles.tsx"));
const VehicleDetail = lazy(() => import("./pages/VehicleDetail.tsx"));
const ImportPage = lazy(() => import("./pages/Import.tsx"));
const TradeIn = lazy(() => import("./pages/TradeIn.tsx"));
const About = lazy(() => import("./pages/About.tsx"));
const Contact = lazy(() => import("./pages/Contact.tsx"));
const Service = lazy(() => import("./pages/Service.tsx"));
const SpareParts = lazy(() => import("./pages/SpareParts.tsx"));
const Admin = lazy(() => import("./pages/Admin.tsx"));
const AdminExports = lazy(() => import("./pages/AdminExports.tsx"));
const AdminTipCars = lazy(() => import("./pages/AdminTipCars.tsx"));
const SmartCapture = lazy(() => import("./pages/SmartCaptureEntry.tsx"));
const AdminModelGenerator = lazy(() => import("./pages/AdminModelGenerator.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const CompareVehicles = lazy(() => import("./pages/CompareVehicles.tsx"));
const PacificaTour = lazy(() => import("./pages/PacificaTour.tsx"));
// AppBanner moved into Index page only — used to mount globally on every route.

const queryClient = new QueryClient();

const PageFallback = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

// Tracker component inside BrowserRouter
const PageTracker = () => {
  usePageTracking();
  return null;
};

const BottomDock = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      document.documentElement.style.setProperty("--bottom-dock-height", `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="fixed bottom-0 inset-x-0 z-[90] flex flex-col pb-[env(safe-area-inset-bottom)] bg-background/95">
      <AppDownloadBar />
      <CompareBar />
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <LazyMotion features={domAnimation} strict={false}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <CompareProvider>
          <ScrollToTop />
          <PageTracker />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/vozidla" element={<Vehicles />} />
              <Route path="/vozidla/:id" element={<VehicleDetail />} />
              <Route path="/dovoz" element={<ImportPage />} />
              <Route path="/vykup" element={<TradeIn />} />
              <Route path="/servis" element={<Service />} />
              <Route path="/nahradni-dily" element={<SpareParts />} />
              <Route path="/o-nas" element={<About />} />
              <Route path="/kontakt" element={<Contact />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/exports" element={<AdminExports />} />
              <Route path="/admin/tipcars" element={<AdminTipCars />} />
              <Route path="/admin/smart-capture" element={<SmartCapture />} />
              <Route path="/admin/3d-generator" element={<AdminModelGenerator />} />
              <Route path="*" element={<NotFound />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/porovnani-vozidel" element={<CompareVehicles />} />
              <Route path="/pacifica-prohlidka" element={<PacificaTour />} />
            </Routes>
          </Suspense>
          <LiveChatWidget />
          <BottomDock />
          </CompareProvider>
        </BrowserRouter>
      </TooltipProvider>
      </LazyMotion>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
