import { useState, useEffect, useRef } from 'react';
import { X, Download, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePWA } from '@/hooks/usePWA';
import { cn } from '@/lib/utils';

export function InstallBanner() {
  const { isInstalled, canPromptInstall, promptInstall } = usePWA();
  // showBanner = mounted in the DOM; expanded = open (drives the height animation).
  const [showBanner, setShowBanner] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const collapseTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    // Check if banner was previously dismissed
    const wasDismissed = localStorage.getItem('install-banner-dismissed');
    const dismissedTime = wasDismissed ? parseInt(wasDismissed, 10) : 0;
    const daysSinceDismissed = (Date.now() - dismissedTime) / (1000 * 60 * 60 * 24);
    
    // Show banner after 2 seconds if not installed and not dismissed recently (7 days)
    if (!isInstalled && daysSinceDismissed > 7) {
      const timer = setTimeout(() => setShowBanner(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [isInstalled]);

  // Mount collapsed, then expand on the next tick so the banner eases in
  // instead of snapping the page content down.
  useEffect(() => {
    if (!showBanner) return;
    const id = setTimeout(() => setExpanded(true), 30);
    return () => clearTimeout(id);
  }, [showBanner]);

  useEffect(() => () => clearTimeout(collapseTimer.current), []);

  const handleDismiss = () => {
    localStorage.setItem('install-banner-dismissed', Date.now().toString());
    setExpanded(false); // animate height to 0 first...
    collapseTimer.current = setTimeout(() => setShowBanner(false), 300); // ...then unmount
  };

  const handleInstall = async () => {
    if (canPromptInstall) {
      await promptInstall();
    } else {
      window.location.href = '/install';
    }
  };

  if (!showBanner || isInstalled) return null;

  return (
    // In-flow (not fixed): it lives inside <main>, so it sits beside the desktop sidebar,
    // below the mobile header, and pushes the page content down instead of covering it.
    // The grid-rows trick animates height 0 <-> auto without measuring.
    <div
      role="region"
      aria-label="Install AcademicHub"
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
        expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="min-h-0 overflow-hidden">
      <div className="bg-gradient-to-r from-primary to-accent p-3 md:p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="hidden sm:flex w-10 h-10 bg-white/20 rounded-xl items-center justify-center flex-shrink-0">
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm md:text-base truncate">
                Install AcademicHub
              </p>
              <p className="text-white/80 text-xs md:text-sm truncate">
                Add to home screen for the best experience
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              onClick={handleInstall}
              size="sm"
              className="bg-white text-primary hover:bg-white/90 font-semibold h-9 px-4"
            >
              <Download className="w-4 h-4 mr-1.5" />
              <span className="hidden sm:inline">Install</span>
              <span className="sm:hidden">Get</span>
            </Button>
            <Button
              onClick={handleDismiss}
              size="icon"
              variant="ghost"
              aria-label="Dismiss install banner"
              className="text-white/80 hover:text-white hover:bg-white/20 h-9 w-9"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
