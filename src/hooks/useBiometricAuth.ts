import { useState, useEffect, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';

// Types for the native biometric plugin
interface BiometricResult {
  isAvailable: boolean;
  biometryType?: number;
}

interface Credentials {
  username: string;
  password: string;
}

// Dynamic import to avoid errors on web
let NativeBiometric: any = null;

const loadBiometricPlugin = async () => {
  if (Capacitor.isNativePlatform() && !NativeBiometric) {
    try {
      const module = await import('capacitor-native-biometric');
      NativeBiometric = module.NativeBiometric;
    } catch (error) {
      console.log('Biometric plugin not available:', error);
    }
  }
  return NativeBiometric;
};

const SERVER_IDENTIFIER = 'app.lovable.academichub';

export interface BiometricAuthState {
  isAvailable: boolean;
  isNative: boolean;
  biometryType: 'face' | 'fingerprint' | 'none';
  hasStoredCredentials: boolean;
  loading: boolean;
}

export function useBiometricAuth() {
  const [state, setState] = useState<BiometricAuthState>({
    isAvailable: false,
    isNative: Capacitor.isNativePlatform(),
    biometryType: 'none',
    hasStoredCredentials: false,
    loading: true
  });

  // Check biometric availability
  const checkAvailability = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    try {
      const plugin = await loadBiometricPlugin();
      if (!plugin) {
        setState(prev => ({ ...prev, loading: false }));
        return;
      }

      const result: BiometricResult = await plugin.isAvailable();
      
      // BiometryType: 1 = TOUCH_ID/FINGERPRINT, 2 = FACE_ID
      const biometryType = result.biometryType === 2 ? 'face' : 
                          result.biometryType === 1 ? 'fingerprint' : 'none';

      // Check if credentials are stored
      let hasStoredCredentials = false;
      try {
        const creds = await plugin.getCredentials({ server: SERVER_IDENTIFIER });
        hasStoredCredentials = !!(creds?.username && creds?.password);
      } catch {
        hasStoredCredentials = false;
      }

      setState({
        isAvailable: result.isAvailable,
        isNative: true,
        biometryType,
        hasStoredCredentials,
        loading: false
      });
    } catch (error) {
      console.error('Error checking biometric availability:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    checkAvailability();
  }, [checkAvailability]);

  // Verify identity using biometrics
  const verifyIdentity = useCallback(async (reason?: string): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) return false;

    try {
      const plugin = await loadBiometricPlugin();
      if (!plugin) return false;

      await plugin.verifyIdentity({
        reason: reason || 'Please authenticate to continue',
        title: 'Authentication Required',
        subtitle: 'Use biometrics to sign in',
        description: 'Touch the fingerprint sensor or look at the camera'
      });
      return true;
    } catch (error) {
      console.log('Biometric verification failed:', error);
      return false;
    }
  }, []);

  // Store credentials securely
  const storeCredentials = useCallback(async (email: string, password: string): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) return false;

    try {
      const plugin = await loadBiometricPlugin();
      if (!plugin) return false;

      await plugin.setCredentials({
        username: email,
        password: password,
        server: SERVER_IDENTIFIER
      });

      setState(prev => ({ ...prev, hasStoredCredentials: true }));
      return true;
    } catch (error) {
      console.error('Error storing credentials:', error);
      return false;
    }
  }, []);

  // Get stored credentials after biometric verification
  const getStoredCredentials = useCallback(async (): Promise<Credentials | null> => {
    if (!Capacitor.isNativePlatform()) return null;

    try {
      const plugin = await loadBiometricPlugin();
      if (!plugin) return null;

      // First verify identity
      const verified = await verifyIdentity('Authenticate to retrieve your login credentials');
      if (!verified) return null;

      const credentials = await plugin.getCredentials({
        server: SERVER_IDENTIFIER
      });

      return credentials;
    } catch (error) {
      console.error('Error getting credentials:', error);
      return null;
    }
  }, [verifyIdentity]);

  // Delete stored credentials
  const deleteCredentials = useCallback(async (): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) return false;

    try {
      const plugin = await loadBiometricPlugin();
      if (!plugin) return false;

      await plugin.deleteCredentials({
        server: SERVER_IDENTIFIER
      });

      setState(prev => ({ ...prev, hasStoredCredentials: false }));
      return true;
    } catch (error) {
      console.error('Error deleting credentials:', error);
      return false;
    }
  }, []);

  return {
    ...state,
    verifyIdentity,
    storeCredentials,
    getStoredCredentials,
    deleteCredentials,
    refresh: checkAvailability
  };
}
