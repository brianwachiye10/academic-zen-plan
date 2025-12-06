import { useEffect, useState } from 'react';
import { usePWA } from '@/hooks/usePWA';
import { Button } from '@/components/ui/button';
import { Download, RefreshCw, Wifi, WifiOff, X, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export const PWAPrompts = () => {
  const { 
    isOnline, 
    isUpdateAvailable, 
    isOfflineReady,
    canPromptInstall,
    promptInstall, 
    updateApp 
  } = usePWA();
  
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [dismissedInstall, setDismissedInstall] = useState(false);

  // Show install banner after a delay if installable
  useEffect(() => {
    if (canPromptInstall && !dismissedInstall) {
      const timer = setTimeout(() => {
        setShowInstallBanner(true);
      }, 30000); // Show after 30 seconds
      return () => clearTimeout(timer);
    }
  }, [canPromptInstall, dismissedInstall]);

  // Show offline ready toast
  useEffect(() => {
    if (isOfflineReady) {
      toast.success('App ready to work offline', {
        description: 'You can now use AcademicHub without internet',
        duration: 4000,
        icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
      });
    }
  }, [isOfflineReady]);

  // Show update available toast
  useEffect(() => {
    if (isUpdateAvailable) {
      toast('Update available', {
        description: 'A new version of AcademicHub is ready',
        duration: 0,
        action: {
          label: 'Update',
          onClick: updateApp,
        },
        icon: <RefreshCw className="w-5 h-5 text-primary" />,
      });
    }
  }, [isUpdateAvailable, updateApp]);

  // Show offline/online status changes
  useEffect(() => {
    const handleOnline = () => {
      toast.success('Back online', {
        description: 'Your connection has been restored',
        duration: 3000,
        icon: <Wifi className="w-5 h-5 text-green-500" />,
      });
    };

    const handleOffline = () => {
      toast.warning('You are offline', {
        description: 'Some features may be limited',
        duration: 5000,
        icon: <WifiOff className="w-5 h-5 text-yellow-500" />,
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleInstall = async () => {
    const success = await promptInstall();
    if (success) {
      setShowInstallBanner(false);
      toast.success('App installed successfully!', {
        description: 'Find AcademicHub on your home screen',
      });
    }
  };

  const dismissBanner = () => {
    setShowInstallBanner(false);
    setDismissedInstall(true);
  };

  if (!showInstallBanner) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-50 animate-slide-up">
      <div className="glass rounded-2xl p-4 shadow-xl border border-border/50">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Download className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-foreground text-sm">Install AcademicHub</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Get quick access and offline support
            </p>
            <div className="flex gap-2 mt-3">
              <Button 
                size="sm" 
                onClick={handleInstall}
                className="h-8 text-xs"
              >
                Install
              </Button>
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={dismissBanner}
                className="h-8 text-xs"
              >
                Not now
              </Button>
            </div>
          </div>
          <button 
            onClick={dismissBanner}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
