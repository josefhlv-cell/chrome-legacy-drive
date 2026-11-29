import { Component, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { claimModuleReload, isModuleLoadError } from "@/lib/moduleLoadRecovery";

export default class ModuleLoadBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    // Never automatically refresh an admin's unsaved work or an offline page.
    if (!isModuleLoadError(error) || !navigator.onLine || window.location.pathname.startsWith("/admin")) return;
    try {
      if (claimModuleReload(window.sessionStorage, Date.now())) window.location.reload();
    } catch {
      // Accessing sessionStorage itself can throw in restricted browsers.
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-6 py-24">
        <div role="alert" className="max-w-md text-center space-y-5">
          <h1 className="font-playfair text-2xl">Stránku se nepodařilo načíst</h1>
          <p className="text-muted-foreground">Zkontrolujte připojení k internetu a zkuste stránku načíst znovu.</p>
          <Button onClick={() => window.location.reload()}>
            <RefreshCw aria-hidden="true" /> Načíst znovu
          </Button>
        </div>
      </main>
    );
  }
}