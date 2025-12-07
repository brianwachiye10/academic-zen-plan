import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';

interface NativeAppState {
  isNative: boolean;
  platform: string;
  isKeyboardVisible: boolean;
  keyboardHeight: number;
}

export function useNativeApp() {
  const [state, setState] = useState<NativeAppState>({
    isNative: Capacitor.isNativePlatform(),
    platform: Capacitor.getPlatform(),
    isKeyboardVisible: false,
    keyboardHeight: 0
  });

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const initializeNativeApp = async () => {
      try {
        // Configure status bar
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: '#0f172a' });
        
        // Hide splash screen after app is ready
        await SplashScreen.hide();
      } catch (error) {
        console.log('Native initialization error:', error);
      }
    };

    initializeNativeApp();

    // Keyboard listeners
    const showListener = Keyboard.addListener('keyboardWillShow', (info) => {
      setState(prev => ({
        ...prev,
        isKeyboardVisible: true,
        keyboardHeight: info.keyboardHeight
      }));
    });

    const hideListener = Keyboard.addListener('keyboardWillHide', () => {
      setState(prev => ({
        ...prev,
        isKeyboardVisible: false,
        keyboardHeight: 0
      }));
    });

    return () => {
      showListener.then(l => l.remove());
      hideListener.then(l => l.remove());
    };
  }, []);

  return state;
}
