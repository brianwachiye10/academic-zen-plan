import { usePWA } from '@/hooks/usePWA';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator = () => {
  const { isOnline } = usePWA();

  if (isOnline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-yellow-500/90 text-yellow-950 py-1.5 px-4 flex items-center justify-center gap-2 text-sm font-medium backdrop-blur-sm safe-area-top">
      <WifiOff className="w-4 h-4" />
      <span>You're offline - Some features may be limited</span>
    </div>
  );
};
