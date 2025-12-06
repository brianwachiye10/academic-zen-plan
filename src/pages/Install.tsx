import { usePWA } from '@/hooks/usePWA';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Download, 
  Smartphone, 
  Check, 
  Wifi, 
  WifiOff,
  Zap,
  Bell,
  Shield,
  ArrowRight,
  Share,
  Plus,
  MoreVertical
} from 'lucide-react';

const Install = () => {
  const { 
    isInstalled, 
    isOnline, 
    canPromptInstall, 
    promptInstall 
  } = usePWA();

  const handleInstallClick = async () => {
    await promptInstall();
  };

  const features = [
    { icon: Zap, label: 'Lightning Fast', description: 'Instant load times' },
    { icon: WifiOff, label: 'Works Offline', description: 'No internet needed' },
    { icon: Bell, label: 'Notifications', description: 'Stay updated' },
    { icon: Shield, label: 'Secure', description: 'Your data is safe' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 flex items-center justify-center p-4 safe-area-top safe-area-bottom">
      <Card className="max-w-lg w-full p-6 md:p-8 shadow-2xl border-border/50">
        <div className="text-center space-y-6">
          {/* App Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 h-24 bg-gradient-to-br from-primary to-primary/80 rounded-[28px] flex items-center justify-center shadow-xl shadow-primary/25">
                <Smartphone className="w-12 h-12 text-primary-foreground" />
              </div>
              {isOnline ? (
                <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-green-500 rounded-full flex items-center justify-center border-4 border-background">
                  <Wifi className="w-3.5 h-3.5 text-white" />
                </div>
              ) : (
                <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-yellow-500 rounded-full flex items-center justify-center border-4 border-background">
                  <WifiOff className="w-3.5 h-3.5 text-white" />
                </div>
              )}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">
              Install AcademicHub
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Get the full native app experience on your device
            </p>
          </div>

          {/* Status & Actions */}
          {isInstalled ? (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-400 bg-green-500/10 py-3 px-4 rounded-xl">
                <Check className="w-5 h-5" />
                <span className="font-medium">Already installed!</span>
              </div>
              <Button 
                onClick={() => window.location.href = '/'} 
                className="w-full h-12 text-base"
              >
                Open AcademicHub
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          ) : canPromptInstall ? (
            <div className="space-y-4">
              <Button 
                onClick={handleInstallClick} 
                size="lg" 
                className="w-full h-14 text-base font-semibold shadow-lg shadow-primary/25"
              >
                <Download className="w-5 h-5 mr-2" />
                Install Now
              </Button>
              <p className="text-xs text-muted-foreground">
                One tap install • No app store needed
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* iOS Instructions */}
              <div className="p-4 bg-muted/50 rounded-xl border border-border/50 text-left">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                    </svg>
                  </div>
                  <h3 className="font-semibold text-sm">iPhone / iPad</h3>
                </div>
                <ol className="space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">1</span>
                    <span className="flex items-center gap-1.5">
                      Tap <Share className="w-4 h-4 text-primary" /> Share in Safari
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">2</span>
                    <span className="flex items-center gap-1.5">
                      Scroll down, tap <Plus className="w-4 h-4 text-primary" /> Add to Home Screen
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">3</span>
                    <span>Tap "Add" to confirm</span>
                  </li>
                </ol>
              </div>
              
              {/* Android Instructions */}
              <div className="p-4 bg-muted/50 rounded-xl border border-border/50 text-left">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.6 11.48l1.78-3.08a.37.37 0 00-.63-.42l-1.8 3.12a10.12 10.12 0 00-8.9 0L6.23 8a.37.37 0 10-.64.42l1.78 3.08a9.48 9.48 0 00-5.02 8.5h18.3a9.48 9.48 0 00-5.05-8.52zM7.5 16a1 1 0 110-2 1 1 0 010 2zm9 0a1 1 0 110-2 1 1 0 010 2z"/>
                    </svg>
                  </div>
                  <h3 className="font-semibold text-sm">Android</h3>
                </div>
                <ol className="space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">1</span>
                    <span className="flex items-center gap-1.5">
                      Tap <MoreVertical className="w-4 h-4 text-primary" /> menu in Chrome
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">2</span>
                    <span>Select "Install app" or "Add to Home screen"</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">3</span>
                    <span>Tap "Install" to confirm</span>
                  </li>
                </ol>
              </div>
              
              <Button 
                onClick={() => window.location.href = '/'} 
                variant="outline" 
                className="w-full h-11"
              >
                Continue in Browser
              </Button>
            </div>
          )}

          {/* Features Grid */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-border/50">
            {features.map(({ icon: Icon, label, description }) => (
              <div 
                key={label} 
                className="p-3 rounded-xl bg-muted/30 text-center space-y-1"
              >
                <Icon className="w-5 h-5 mx-auto text-primary" />
                <div className="text-xs font-medium text-foreground">{label}</div>
                <div className="text-[10px] text-muted-foreground">{description}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Install;
