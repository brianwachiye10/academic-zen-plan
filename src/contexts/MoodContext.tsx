import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useMoodDetection } from '@/hooks/useMoodDetection';

export type MoodState = 'calm' | 'focused' | 'stressed' | 'energized';

interface MoodContextType {
  mood: MoodState;
  stressLevel: number;
  isAutoMode: boolean;
  isAmbientSoundEnabled: boolean;
  currentTheme: MoodTheme;
  setManualMood: (mood: MoodState | null) => void;
  toggleAutoMode: () => void;
  toggleAmbientSound: () => void;
  setAmbientVolume: (volume: number) => void;
  ambientVolume: number;
}

interface MoodTheme {
  name: string;
  primaryHue: number;
  accentHue: number;
  saturation: number;
  animationSpeed: number; // 0.5 = slower, 1 = normal, 1.5 = faster
  glowIntensity: number; // 0-1
}

const moodThemes: Record<MoodState, MoodTheme> = {
  calm: {
    name: 'Calm',
    primaryHue: 200, // Soft blue
    accentHue: 170, // Teal
    saturation: 50,
    animationSpeed: 0.6,
    glowIntensity: 0.3,
  },
  focused: {
    name: 'Focused',
    primaryHue: 252, // Original purple
    accentHue: 172, // Original teal
    saturation: 70,
    animationSpeed: 1,
    glowIntensity: 0.5,
  },
  stressed: {
    name: 'Soothing',
    primaryHue: 220, // Calming blue
    accentHue: 150, // Soft green
    saturation: 40,
    animationSpeed: 0.4,
    glowIntensity: 0.2,
  },
  energized: {
    name: 'Energized',
    primaryHue: 280, // Vibrant purple
    accentHue: 320, // Pink
    saturation: 80,
    animationSpeed: 1.2,
    glowIntensity: 0.7,
  },
};

const MoodContext = createContext<MoodContextType | undefined>(undefined);

export function MoodProvider({ children }: { children: React.ReactNode }) {
  const { mood: detectedMood, stressLevel } = useMoodDetection();
  const [manualMood, setManualMood] = useState<MoodState | null>(null);
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [isAmbientSoundEnabled, setIsAmbientSoundEnabled] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(0.3);

  const mood = isAutoMode ? detectedMood : (manualMood || 'focused');
  const currentTheme = moodThemes[mood];

  // Apply CSS variables based on mood
  useEffect(() => {
    const root = document.documentElement;
    const theme = moodThemes[mood];

    // Transition duration for smooth changes
    root.style.setProperty('--mood-transition', '1s');

    // Apply mood-based colors
    root.style.setProperty('--mood-primary-hue', theme.primaryHue.toString());
    root.style.setProperty('--mood-accent-hue', theme.accentHue.toString());
    root.style.setProperty('--mood-saturation', `${theme.saturation}%`);
    root.style.setProperty('--mood-animation-speed', theme.animationSpeed.toString());
    root.style.setProperty('--mood-glow-intensity', theme.glowIntensity.toString());

    // Apply mood class for CSS targeting
    root.classList.remove('mood-calm', 'mood-focused', 'mood-stressed', 'mood-energized');
    root.classList.add(`mood-${mood}`);

    // Update primary color dynamically
    const isDark = root.classList.contains('dark');
    const lightness = isDark ? '68%' : '58%';
    root.style.setProperty('--primary', `${theme.primaryHue} ${theme.saturation}% ${lightness}`);
    root.style.setProperty('--accent', `${theme.accentHue} ${Math.min(theme.saturation + 10, 100)}% ${isDark ? '55%' : '50%'}`);
    root.style.setProperty('--ring', `${theme.primaryHue} ${theme.saturation}% ${lightness}`);

    // Update gradients
    root.style.setProperty(
      '--gradient-primary',
      `linear-gradient(135deg, hsl(${theme.primaryHue} ${theme.saturation}% ${lightness}), hsl(${theme.accentHue} ${theme.saturation}% ${isDark ? '55%' : '50%'}))`
    );

    // Update glow
    root.style.setProperty(
      '--shadow-glow',
      `0 0 ${60 * theme.glowIntensity}px hsl(${theme.primaryHue} ${theme.saturation}% ${lightness} / ${0.2 * theme.glowIntensity})`
    );
  }, [mood]);

  const toggleAutoMode = useCallback(() => {
    setIsAutoMode(prev => !prev);
  }, []);

  const toggleAmbientSound = useCallback(() => {
    setIsAmbientSoundEnabled(prev => !prev);
  }, []);

  const handleSetManualMood = useCallback((newMood: MoodState | null) => {
    setManualMood(newMood);
    if (newMood) {
      setIsAutoMode(false);
    }
  }, []);

  return (
    <MoodContext.Provider
      value={{
        mood,
        stressLevel,
        isAutoMode,
        isAmbientSoundEnabled,
        currentTheme,
        setManualMood: handleSetManualMood,
        toggleAutoMode,
        toggleAmbientSound,
        setAmbientVolume,
        ambientVolume,
      }}
    >
      {children}
    </MoodContext.Provider>
  );
}

export function useMood() {
  const context = useContext(MoodContext);
  if (context === undefined) {
    throw new Error('useMood must be used within a MoodProvider');
  }
  return context;
}
