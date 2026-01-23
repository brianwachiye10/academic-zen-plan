import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun, 
  Moon, 
  CloudRain, 
  Zap, 
  Volume2, 
  VolumeX,
  Sparkles,
  Brain,
  Heart,
  Coffee
} from 'lucide-react';
import { useMood } from '@/contexts/MoodContext';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import type { MoodState } from '@/contexts/MoodContext';

const moodIcons: Record<MoodState, React.ElementType> = {
  calm: Heart,
  focused: Brain,
  stressed: CloudRain,
  energized: Zap,
};

const moodLabels: Record<MoodState, string> = {
  calm: 'Calm & Relaxed',
  focused: 'Deep Focus',
  stressed: 'Soothing Mode',
  energized: 'High Energy',
};

const moodColors: Record<MoodState, string> = {
  calm: 'from-blue-400 to-teal-400',
  focused: 'from-purple-500 to-cyan-400',
  stressed: 'from-blue-500 to-green-400',
  energized: 'from-purple-600 to-pink-500',
};

export function MoodIndicator() {
  const { 
    mood, 
    stressLevel, 
    isAutoMode, 
    isAmbientSoundEnabled,
    ambientVolume,
    currentTheme,
    setManualMood, 
    toggleAutoMode,
    toggleAmbientSound,
    setAmbientVolume,
  } = useMood();
  const haptic = useHapticFeedback();

  const Icon = moodIcons[mood];

  const handleMoodSelect = (newMood: MoodState) => {
    haptic.selection();
    setManualMood(newMood);
  };

  const handleToggleAuto = () => {
    haptic.trigger('light');
    toggleAutoMode();
  };

  const handleToggleSound = () => {
    haptic.trigger('light');
    toggleAmbientSound();
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon"
          className="relative h-10 w-10 rounded-full overflow-hidden group"
        >
          {/* Animated background */}
          <motion.div
            className={cn(
              "absolute inset-0 bg-gradient-to-br opacity-20 group-hover:opacity-40 transition-opacity",
              moodColors[mood]
            )}
            animate={{
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 3 / currentTheme.animationSpeed,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
          
          {/* Icon */}
          <motion.div
            key={mood}
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <Icon className="h-5 w-5 relative z-10" />
          </motion.div>

          {/* Stress level indicator ring */}
          <svg className="absolute inset-0 w-full h-full -rotate-90">
            <circle
              cx="20"
              cy="20"
              r="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray={`${(stressLevel / 100) * 113} 113`}
              className="opacity-30"
            />
          </svg>

          {/* Ambient sound indicator */}
          {isAmbientSoundEnabled && (
            <motion.div
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-accent rounded-full border-2 border-background"
              animate={{
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-72 p-4" align="end">
        <div className="space-y-4">
          {/* Current Mood Display */}
          <div className="text-center pb-3 border-b">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Icon className="h-5 w-5" />
              <span className="font-semibold">{moodLabels[mood]}</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {isAutoMode ? 'Auto-detected' : 'Manual mode'}
            </div>
            
            {/* Stress meter */}
            <div className="mt-3">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Relaxed</span>
                <span>Stressed</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className={cn(
                    "h-full bg-gradient-to-r",
                    stressLevel < 30 ? "from-green-400 to-green-500" :
                    stressLevel < 60 ? "from-yellow-400 to-orange-400" :
                    "from-orange-400 to-red-400"
                  )}
                  initial={{ width: 0 }}
                  animate={{ width: `${stressLevel}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              </div>
            </div>
          </div>

          {/* Auto Mode Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Auto-adapt</span>
            </div>
            <Button
              variant={isAutoMode ? "default" : "outline"}
              size="sm"
              onClick={handleToggleAuto}
            >
              {isAutoMode ? 'On' : 'Off'}
            </Button>
          </div>

          {/* Manual Mood Selection */}
          <AnimatePresence>
            {!isAutoMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                <p className="text-xs text-muted-foreground">Select mood:</p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(moodIcons) as MoodState[]).map((moodOption) => {
                    const MoodIcon = moodIcons[moodOption];
                    return (
                      <Button
                        key={moodOption}
                        variant={mood === moodOption ? "default" : "outline"}
                        size="sm"
                        className="justify-start gap-2"
                        onClick={() => handleMoodSelect(moodOption)}
                      >
                        <MoodIcon className="h-4 w-4" />
                        <span className="capitalize">{moodOption}</span>
                      </Button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Ambient Sound Controls */}
          <div className="pt-3 border-t space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isAmbientSoundEnabled ? (
                  <Volume2 className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <VolumeX className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="text-sm">Ambient sounds</span>
              </div>
              <Button
                variant={isAmbientSoundEnabled ? "default" : "outline"}
                size="sm"
                onClick={handleToggleSound}
              >
                {isAmbientSoundEnabled ? 'On' : 'Off'}
              </Button>
            </div>

            {isAmbientSoundEnabled && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="px-1"
              >
                <Slider
                  value={[ambientVolume * 100]}
                  onValueChange={([value]) => setAmbientVolume(value / 100)}
                  max={100}
                  step={5}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Quiet</span>
                  <span>Loud</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Theme Info */}
          <div className="pt-3 border-t">
            <p className="text-xs text-muted-foreground text-center">
              Theme: <span className="font-medium text-foreground">{currentTheme.name}</span>
              <br />
              Animation speed: {Math.round(currentTheme.animationSpeed * 100)}%
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
