import { RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PullToRefreshIndicatorProps {
  pullDistance: number;
  isRefreshing: boolean;
  threshold?: number;
}

export function PullToRefreshIndicator({
  pullDistance,
  isRefreshing,
  threshold = 80,
}: PullToRefreshIndicatorProps) {
  const progress = Math.min(pullDistance / threshold, 1);
  const shouldShow = pullDistance > 10 || isRefreshing;

  if (!shouldShow) return null;

  return (
    <div
      className="absolute left-0 right-0 flex items-center justify-center z-50 pointer-events-none"
      style={{
        top: 0,
        height: `${Math.max(pullDistance, isRefreshing ? 60 : 0)}px`,
        transition: isRefreshing ? 'height 0.2s ease-out' : 'none',
      }}
    >
      <div
        className={cn(
          "flex items-center justify-center w-11 h-11 rounded-full glass border shadow-lg",
          isRefreshing && "animate-pulse-soft"
        )}
        style={{
          opacity: Math.min(progress * 2, 1),
          transform: `scale(${0.5 + progress * 0.5})`,
        }}
      >
        <RefreshCw
          className={cn(
            "w-5 h-5 text-primary transition-transform duration-200",
            isRefreshing && "animate-spin"
          )}
          style={{
            transform: isRefreshing ? undefined : `rotate(${progress * 360}deg)`,
          }}
        />
      </div>
    </div>
  );
}
