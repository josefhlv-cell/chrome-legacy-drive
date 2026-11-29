import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import ModuleLoadBoundary from "./components/ModuleLoadBoundary";
import "./index.css";

// Hydrate immediately — no StrictMode wrapper for production perf
const root = document.getElementById("root");
if (root) createRoot(root).render(<ModuleLoadBoundary><App /></ModuleLoadBoundary>);
