import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { registerSW } from 'virtual:pwa-register';

// Register service worker with enhanced offline support
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    // Show a toast notification for update instead of confirm dialog
    const event = new CustomEvent('pwa-update-available', { 
      detail: { updateSW } 
    });
    window.dispatchEvent(event);
  },
  onOfflineReady() {
    const event = new CustomEvent('pwa-offline-ready');
    window.dispatchEvent(event);
  },
  onRegistered(registration) {
    // Check for updates periodically
    if (registration) {
      setInterval(() => {
        registration.update();
      }, 60 * 60 * 1000); // Check every hour
    }
  },
  onRegisterError(error) {
    console.error('Service worker registration failed:', error);
  },
});

// Expose update function globally for the app to use
(window as any).__pwaUpdateSW = updateSW;

createRoot(document.getElementById("root")!).render(<App />);
