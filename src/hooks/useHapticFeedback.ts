import { Capacitor } from '@capacitor/core';

type HapticImpactStyle = 'light' | 'medium' | 'heavy';

export function useHapticFeedback() {
  const isNative = Capacitor.isNativePlatform();

  const trigger = async (style: HapticImpactStyle = 'light') => {
    if (!isNative) {
      // Use web vibration API as fallback
      if ('vibrate' in navigator) {
        const duration = style === 'light' ? 10 : style === 'medium' ? 20 : 30;
        navigator.vibrate(duration);
      }
      return;
    }

    try {
      // Dynamic import to avoid issues on web
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
      const impactStyles = {
        light: ImpactStyle.Light,
        medium: ImpactStyle.Medium,
        heavy: ImpactStyle.Heavy,
      };
      await Haptics.impact({ style: impactStyles[style] });
    } catch (error) {
      // Fallback to vibration
      if ('vibrate' in navigator) {
        navigator.vibrate(10);
      }
    }
  };

  const selection = async () => {
    if (!isNative) {
      if ('vibrate' in navigator) {
        navigator.vibrate(5);
      }
      return;
    }

    try {
      const { Haptics } = await import('@capacitor/haptics');
      await Haptics.selectionStart();
    } catch (error) {
      // Silent fail
    }
  };

  const notification = async (type: 'success' | 'warning' | 'error' = 'success') => {
    if (!isNative) {
      if ('vibrate' in navigator) {
        const patterns = {
          success: [10, 50, 10],
          warning: [20, 30, 20],
          error: [30, 20, 30, 20, 30],
        };
        navigator.vibrate(patterns[type]);
      }
      return;
    }

    try {
      const { Haptics, NotificationType } = await import('@capacitor/haptics');
      const types = {
        success: NotificationType.Success,
        warning: NotificationType.Warning,
        error: NotificationType.Error,
      };
      await Haptics.notification({ type: types[type] });
    } catch (error) {
      // Silent fail
    }
  };

  return { trigger, selection, notification, isNative };
}
