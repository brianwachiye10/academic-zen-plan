import { useState, useEffect } from 'react';
import { X, Download, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePWA } from '@/hooks/usePWA';
import { cn } from '@/lib/utils';

export function InstallBanner() {
  const { isInstalled, canPromptInstall, promptInstall } = usePWA();
  const [dismissed, setDismissed] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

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

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem('install-banner-dismissed', Date.now().toString());
    setTimeout(() => setShowBanner(false), 300);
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
    <div
      className={cn(
        "fixed top-0 left-0 right-0 z-[60] transition-all duration-300 safe-area-top",
        dismissed ? "opacity-0 -translate-y-full" : "opacity-100 translate-y-0"
      )}
    >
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
              className="text-white/80 hover:text-white hover:bg-white/20 h-9 w-9"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
