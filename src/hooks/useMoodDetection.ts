import { useState, useEffect, useCallback, useRef } from 'react';

// MoodState type is defined and exported from MoodContext
type MoodState = 'calm' | 'focused' | 'stressed' | 'energized';

interface InteractionMetrics {
  clicksPerMinute: number;
  scrollSpeed: number;
  typingSpeed: number;
  errorRate: number;
  idleTime: number;
  rapidActions: number;
}

interface MoodDetectionResult {
  mood: MoodState;
  stressLevel: number; // 0-100
  metrics: InteractionMetrics;
  confidence: number; // 0-1
}

const ANALYSIS_INTERVAL = 5000; // Analyze every 5 seconds
const METRIC_WINDOW = 60000; // 1 minute window for metrics

export function useMoodDetection(): MoodDetectionResult {
  const [mood, setMood] = useState<MoodState>('focused');
  const [stressLevel, setStressLevel] = useState(30);
  const [confidence, setConfidence] = useState(0.5);
  const [metrics, setMetrics] = useState<InteractionMetrics>({
    clicksPerMinute: 0,
    scrollSpeed: 0,
    typingSpeed: 0,
    errorRate: 0,
    idleTime: 0,
    rapidActions: 0,
  });

  // Track events
  const clickTimestamps = useRef<number[]>([]);
  const scrollEvents = useRef<{ timestamp: number; delta: number }[]>([]);
  const keyTimestamps = useRef<number[]>([]);
  const errorEvents = useRef<number[]>([]);
  const lastActivityTime = useRef<number>(Date.now());
  const rapidActionTimestamps = useRef<number[]>([]);

  // Track click events
  const handleClick = useCallback(() => {
    const now = Date.now();
    clickTimestamps.current.push(now);
    lastActivityTime.current = now;

    // Check for rapid clicking (potential stress indicator)
    const recentClicks = clickTimestamps.current.filter(t => now - t < 2000);
    if (recentClicks.length > 5) {
      rapidActionTimestamps.current.push(now);
    }
  }, []);

  // Track scroll events
  const handleScroll = useCallback((e: Event) => {
    const now = Date.now();
    const target = e.target as HTMLElement;
    const scrollTop = target?.scrollTop || window.scrollY;
    
    scrollEvents.current.push({ timestamp: now, delta: Math.abs(scrollTop) });
    lastActivityTime.current = now;
  }, []);

  // Track keypress events
  const handleKeyPress = useCallback(() => {
    const now = Date.now();
    keyTimestamps.current.push(now);
    lastActivityTime.current = now;
  }, []);

  // Track errors (form validation failures, etc.)
  const handleError = useCallback(() => {
    errorEvents.current.push(Date.now());
  }, []);

  // Expose error tracking globally for forms to use
  useEffect(() => {
    (window as any).__trackMoodError = handleError;
    return () => {
      delete (window as any).__trackMoodError;
    };
  }, [handleError]);

  // Set up event listeners
  useEffect(() => {
    document.addEventListener('click', handleClick);
    document.addEventListener('scroll', handleScroll, true);
    document.addEventListener('keydown', handleKeyPress);

    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [handleClick, handleScroll, handleKeyPress]);

  // Cleanup old events
  const cleanupOldEvents = useCallback(() => {
    const cutoff = Date.now() - METRIC_WINDOW;
    clickTimestamps.current = clickTimestamps.current.filter(t => t > cutoff);
    scrollEvents.current = scrollEvents.current.filter(e => e.timestamp > cutoff);
    keyTimestamps.current = keyTimestamps.current.filter(t => t > cutoff);
    errorEvents.current = errorEvents.current.filter(t => t > cutoff);
    rapidActionTimestamps.current = rapidActionTimestamps.current.filter(t => t > cutoff);
  }, []);

  // Analyze patterns and detect mood
  const analyzeMood = useCallback(() => {
    cleanupOldEvents();
    const now = Date.now();

    // Calculate metrics
    const clicksPerMinute = clickTimestamps.current.length;
    const avgScrollSpeed = scrollEvents.current.length > 0
      ? scrollEvents.current.reduce((sum, e) => sum + e.delta, 0) / scrollEvents.current.length
      : 0;
    
    // Calculate typing speed (keystrokes per minute)
    const typingSpeed = keyTimestamps.current.length;
    
    // Calculate error rate
    const errorRate = errorEvents.current.length;
    
    // Calculate idle time
    const idleTime = now - lastActivityTime.current;
    
    // Rapid actions count
    const rapidActions = rapidActionTimestamps.current.length;

    const newMetrics: InteractionMetrics = {
      clicksPerMinute,
      scrollSpeed: avgScrollSpeed,
      typingSpeed,
      errorRate,
      idleTime,
      rapidActions,
    };
    setMetrics(newMetrics);

    // Calculate stress level based on patterns
    let calculatedStress = 30; // Base level

    // High click rate indicates stress
    if (clicksPerMinute > 30) calculatedStress += 15;
    else if (clicksPerMinute > 20) calculatedStress += 8;

    // Rapid scrolling indicates stress
    if (avgScrollSpeed > 500) calculatedStress += 15;
    else if (avgScrollSpeed > 200) calculatedStress += 8;

    // Very fast typing can indicate stress or focus
    if (typingSpeed > 200) calculatedStress += 10;
    else if (typingSpeed > 100) calculatedStress += 5;

    // Errors increase stress
    calculatedStress += errorRate * 5;

    // Long idle time indicates calm
    if (idleTime > 30000) calculatedStress -= 20;
    else if (idleTime > 10000) calculatedStress -= 10;

    // Rapid repeated actions indicate frustration
    calculatedStress += rapidActions * 8;

    // Clamp stress level
    calculatedStress = Math.max(0, Math.min(100, calculatedStress));
    
    // Smooth transition
    setStressLevel(prev => prev + (calculatedStress - prev) * 0.3);

    // Determine mood based on stress and activity
    let newMood: MoodState;
    const hasActivity = clicksPerMinute > 5 || typingSpeed > 10;

    if (calculatedStress < 25) {
      newMood = hasActivity ? 'focused' : 'calm';
    } else if (calculatedStress < 50) {
      newMood = 'focused';
    } else if (calculatedStress < 75) {
      newMood = 'energized';
    } else {
      newMood = 'stressed';
    }

    setMood(newMood);

    // Calculate confidence based on data availability
    const dataPoints = clicksPerMinute + scrollEvents.current.length + typingSpeed;
    const newConfidence = Math.min(1, dataPoints / 50);
    setConfidence(newConfidence);
  }, [cleanupOldEvents]);

  // Run analysis at regular intervals
  useEffect(() => {
    const interval = setInterval(analyzeMood, ANALYSIS_INTERVAL);
    return () => clearInterval(interval);
  }, [analyzeMood]);

  return { mood, stressLevel, metrics, confidence };
}
