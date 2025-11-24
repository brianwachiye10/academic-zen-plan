import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Download, Smartphone, Check } from 'lucide-react';

const Install = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Listen for successful install
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setIsInstallable(false);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsInstallable(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full p-8">
        <div className="text-center space-y-6">
          <div className="flex justify-center">
            <div className="w-24 h-24 bg-primary rounded-2xl flex items-center justify-center">
              <Smartphone className="w-12 h-12 text-primary-foreground" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Install AcademicHub</h1>
            <p className="text-muted-foreground">
              Get the full app experience on your device
            </p>
          </div>

          {isInstalled ? (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 text-green-600">
                <Check className="w-6 h-6" />
                <span className="font-medium">App is already installed!</span>
              </div>
              <Button onClick={() => window.location.href = '/'} className="w-full">
                Open AcademicHub
              </Button>
            </div>
          ) : isInstallable ? (
            <div className="space-y-4">
              <Button onClick={handleInstallClick} size="lg" className="w-full">
                <Download className="w-5 h-5 mr-2" />
                Install Now
              </Button>
              <p className="text-sm text-muted-foreground">
                Installing the app gives you faster access and offline capabilities
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <h3 className="font-semibold mb-2">How to Install:</h3>
                <div className="text-left space-y-2 text-sm text-muted-foreground">
                  <p><strong>On iPhone/iPad:</strong></p>
                  <ol className="list-decimal list-inside space-y-1 ml-2">
                    <li>Tap the Share button in Safari</li>
                    <li>Scroll down and tap "Add to Home Screen"</li>
                    <li>Tap "Add" in the top right</li>
                  </ol>
                  
                  <p className="mt-3"><strong>On Android:</strong></p>
                  <ol className="list-decimal list-inside space-y-1 ml-2">
                    <li>Tap the menu (three dots) in your browser</li>
                    <li>Tap "Install App" or "Add to Home Screen"</li>
                    <li>Confirm the installation</li>
                  </ol>
                </div>
              </div>
              
              <Button onClick={() => window.location.href = '/'} variant="outline" className="w-full">
                Continue in Browser
              </Button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 pt-4 border-t">
            <div className="text-center">
              <div className="font-semibold">📱</div>
              <div className="text-xs text-muted-foreground mt-1">Works Offline</div>
            </div>
            <div className="text-center">
              <div className="font-semibold">⚡</div>
              <div className="text-xs text-muted-foreground mt-1">Fast Loading</div>
            </div>
            <div className="text-center">
              <div className="font-semibold">🔔</div>
              <div className="text-xs text-muted-foreground mt-1">Notifications</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Install;
