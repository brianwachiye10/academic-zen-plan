import { useCallback, useEffect, useRef, useState } from 'react';
import { useMood } from '@/contexts/MoodContext';
import type { MoodState } from '@/contexts/MoodContext';

// Ambient sound frequencies for Web Audio API synthesis
const moodSoundConfigs: Record<MoodState, { 
  frequencies: number[]; 
  oscillatorType: OscillatorType;
  filterFreq: number;
  gainLevel: number;
}> = {
  calm: {
    frequencies: [174, 285, 396], // Solfeggio healing frequencies
    oscillatorType: 'sine',
    filterFreq: 400,
    gainLevel: 0.08,
  },
  focused: {
    frequencies: [40, 80, 120], // Binaural-like focus frequencies
    oscillatorType: 'sine',
    filterFreq: 600,
    gainLevel: 0.05,
  },
  stressed: {
    frequencies: [432, 528, 639], // Calming solfeggio frequencies
    oscillatorType: 'sine',
    filterFreq: 300,
    gainLevel: 0.06,
  },
  energized: {
    frequencies: [256, 384, 512], // Harmonic series
    oscillatorType: 'triangle',
    filterFreq: 800,
    gainLevel: 0.04,
  },
};

export function AmbientSoundPlayer() {
  const { mood, isAmbientSoundEnabled, ambientVolume } = useMood();
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);
  const gainNodeRef = useRef<GainNode | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);
  const ambientVolumeRef = useRef(ambientVolume);
  const [isPlaying, setIsPlaying] = useState(false);
  ambientVolumeRef.current = ambientVolume;

  // Initialize audio context
  const initAudio = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  // Create ambient sound based on mood
  const createAmbientSound = useCallback((ctx: AudioContext, config: typeof moodSoundConfigs[MoodState], volume: number) => {
    // Stop existing oscillators
    oscillatorsRef.current.forEach(osc => {
      try { osc.stop(); } catch {
        // The oscillator may already have stopped.
      }
    });
    oscillatorsRef.current = [];

    // Create master gain
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(config.gainLevel * volume, ctx.currentTime + 2);
    gainNodeRef.current = masterGain;

    // Create low-pass filter for warmth
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(config.filterFreq, ctx.currentTime);
    filter.Q.setValueAtTime(1, ctx.currentTime);
    filterNodeRef.current = filter;

    // Create oscillators for each frequency
    config.frequencies.forEach((freq, index) => {
      const oscillator = ctx.createOscillator();
      oscillator.type = config.oscillatorType;
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime);

      // Add subtle LFO modulation for organic feel
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.1 + index * 0.05, ctx.currentTime);
      lfoGain.gain.setValueAtTime(freq * 0.02, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(oscillator.frequency);
      lfo.start();

      // Individual gain for layering
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(1 / config.frequencies.length, ctx.currentTime);

      oscillator.connect(oscGain);
      oscGain.connect(filter);
      oscillator.start();
      oscillatorsRef.current.push(oscillator);
    });

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
  }, []);

  // Start/stop ambient sound
  useEffect(() => {
    if (isAmbientSoundEnabled && !isPlaying) {
      const ctx = initAudio();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      createAmbientSound(ctx, moodSoundConfigs[mood], ambientVolumeRef.current);
      setIsPlaying(true);
    } else if (!isAmbientSoundEnabled && isPlaying) {
      // Fade out
      if (gainNodeRef.current && audioContextRef.current) {
        gainNodeRef.current.gain.linearRampToValueAtTime(
          0,
          audioContextRef.current.currentTime + 1
        );
        setTimeout(() => {
          oscillatorsRef.current.forEach(osc => {
            try { osc.stop(); } catch {
              // The oscillator may already have stopped.
            }
          });
          oscillatorsRef.current = [];
          setIsPlaying(false);
        }, 1000);
      }
    }
  }, [createAmbientSound, initAudio, isAmbientSoundEnabled, isPlaying, mood]);

  // Update sound when mood changes
  useEffect(() => {
    if (isPlaying && audioContextRef.current) {
      const ctx = audioContextRef.current;
      const config = moodSoundConfigs[mood];

      // Crossfade to new frequencies
      if (gainNodeRef.current) {
        gainNodeRef.current.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
      }

      setTimeout(() => {
        createAmbientSound(ctx, config, ambientVolumeRef.current);
      }, 1000);
    }
  }, [createAmbientSound, isPlaying, mood]);

  // Update volume
  useEffect(() => {
    if (gainNodeRef.current && audioContextRef.current && isPlaying) {
      const config = moodSoundConfigs[mood];
      gainNodeRef.current.gain.linearRampToValueAtTime(
        config.gainLevel * ambientVolume,
        audioContextRef.current.currentTime + 0.5
      );
    }
  }, [ambientVolume, isPlaying, mood]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      oscillatorsRef.current.forEach(osc => {
        try { osc.stop(); } catch {
          // The oscillator may already have stopped.
        }
      });
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  return null; // This component only handles audio
}
