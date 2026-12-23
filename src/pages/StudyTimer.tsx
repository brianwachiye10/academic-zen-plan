import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Play, Pause, RotateCcw, Coffee, Brain, BookOpen, Zap, Users, Lightbulb, BookMarked, Plus, Settings as SettingsIcon, TrendingUp, Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { getCourses, getTopics, getTimerSessions, saveTimerSessions, getTimerSettings, saveTimerSettings, getLocations } from '@/lib/storage';
import { useAuth } from '@/contexts/AuthContext';
import { DataService } from '@/services/dataService';
import { FocusMode, FocusModeType, TimerSession } from '@/types';
import { toast } from 'sonner';
import { parseTimerDeepLink } from '@/lib/studyDeepLinks';
import { format, startOfDay, isToday, subDays } from 'date-fns';

const FOCUS_MODES: FocusMode[] = [
  {
    id: 'deep_focus',
    name: 'Deep Focus',
    description: 'Intense concentration for complex tasks',
    focusDuration: 50,
    breakDuration: 10,
    longBreakDuration: 30,
    sessionsUntilLongBreak: 4,
    color: 'text-purple-500',
    icon: 'Brain',
  },
  {
    id: 'light_study',
    name: 'Light Study',
    description: 'Standard pomodoro for regular study',
    focusDuration: 25,
    breakDuration: 5,
    longBreakDuration: 15,
    sessionsUntilLongBreak: 4,
    color: 'text-blue-500',
    icon: 'BookOpen',
  },
  {
    id: 'quick_review',
    name: 'Quick Review',
    description: 'Short bursts for reviewing material',
    focusDuration: 15,
    breakDuration: 3,
    longBreakDuration: 10,
    sessionsUntilLongBreak: 6,
    color: 'text-green-500',
    icon: 'Zap',
  },
  {
    id: 'group_study',
    name: 'Group Study',
    description: 'Collaborative learning sessions',
    focusDuration: 40,
    breakDuration: 10,
    longBreakDuration: 20,
    sessionsUntilLongBreak: 3,
    color: 'text-orange-500',
    icon: 'Users',
  },
  {
    id: 'creative',
    name: 'Creative Work',
    description: 'Extended focus for creative projects',
    focusDuration: 90,
    breakDuration: 20,
    longBreakDuration: 30,
    sessionsUntilLongBreak: 2,
    color: 'text-pink-500',
    icon: 'Lightbulb',
  },
  {
    id: 'reading',
    name: 'Reading',
    description: 'Focused reading sessions',
    focusDuration: 30,
    breakDuration: 5,
    longBreakDuration: 15,
    sessionsUntilLongBreak: 4,
    color: 'text-amber-500',
    icon: 'BookMarked',
  },
];

const getIconComponent = (iconName: string) => {
  const icons: Record<string, any> = {
    Brain, BookOpen, Zap, Users, Lightbulb, BookMarked,
  };
  return icons[iconName] || Brain;
};

export default function StudyTimer() {
  const { user } = useAuth();
  // Deep link from an exam card: /study?course=<id>&focus=deep_focus&label=<exam title>
  // (/study-timer is kept as a redirect to this page.)
  const [searchParams] = useSearchParams();
  const deepLink = useMemo(() => parseTimerDeepLink(searchParams), [searchParams]);
  const deepLinkApplied = useRef(false);
  const [courses, setCourses] = useState<any[]>([]);
  const [topics] = useState(getTopics());
  const [locations] = useState(getLocations());
  const [sessions, setSessions] = useState<TimerSession[]>(getTimerSessions());
  const [settings, setSettings] = useState(getTimerSettings());
  const [loading, setLoading] = useState(true);
  
  const [selectedMode, setSelectedMode] = useState<FocusModeType>(deepLink.focus ?? settings.defaultMode);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  // Free-text "what are you revising" label (prefilled from exam links), saved on the session as a tag.
  const [sessionLabel, setSessionLabel] = useState<string>(deepLink.label ?? '');
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  
  const [minutes, setMinutes] = useState(FOCUS_MODES.find(m => m.id === selectedMode)?.focusDuration || 25);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  
  const [sessionNotes, setSessionNotes] = useState('');
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [completedSessionId, setCompletedSessionId] = useState<string | null>(null);

  const currentMode = FOCUS_MODES.find(m => m.id === selectedMode) || FOCUS_MODES[1];
  const IconComponent = getIconComponent(currentMode.icon);

  useEffect(() => {
    const loadCourses = async () => {
      setLoading(true);
      try {
        const coursesData = await DataService.getCourses();
        setCourses(coursesData);
      } catch (error) {
        console.error('Error loading courses:', error);
      } finally {
        setLoading(false);
      }
    };
    loadCourses();
  }, [user]);

  // Apply the course from the link once the course list is known (the mode and label are applied
  // up-front through initial state). Runs once; an unknown or missing course is simply ignored.
  useEffect(() => {
    if (deepLinkApplied.current || loading) return;
    deepLinkApplied.current = true;

    if (!deepLink.courseId && !deepLink.focus && !deepLink.label) return;

    if (deepLink.courseId) {
      if (courses.some(c => c.id === deepLink.courseId)) {
        setSelectedCourse(deepLink.courseId);
      } else {
        console.warn('Study timer link referenced an unknown course:', deepLink.courseId);
      }
    }

    const mode = FOCUS_MODES.find(m => m.id === (deepLink.focus ?? selectedMode));
    toast.success('Revision timer ready', {
      description: `${mode?.name ?? 'Focus'} · ${mode?.focusDuration ?? 25} min${deepLink.label ? ` for "${deepLink.label}"` : ''}. Press play when you're ready.`,
    });
  // Intentionally one-shot: later course/mode edits by the user must not be overridden.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, courses]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (isActive) {
      interval = setInterval(() => {
        if (seconds === 0) {
          if (minutes === 0) {
            handleTimerComplete();
          } else {
            setMinutes(minutes - 1);
            setSeconds(59);
          }
        } else {
          setSeconds(seconds - 1);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  // handleTimerComplete intentionally manages its own latest timer state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, minutes, seconds]);

  const handleTimerComplete = () => {
    setIsActive(false);
    
    if (isBreak) {
      toast.success('Break time is over! Ready to focus again?');
      if (settings.autoStartPomodoros) {
        startFocusSession();
      } else {
        resetTimer();
      }
    } else {
      // Complete the current session
      if (currentSessionId) {
        const sessionToComplete = sessions.find(s => s.id === currentSessionId);
        if (sessionToComplete) {
          const updatedSession: TimerSession = {
            ...sessionToComplete,
            endTime: new Date(),
            actualDuration: Math.floor((new Date().getTime() - sessionToComplete.startTime.getTime()) / 60000),
            completed: true,
          };
          
          const updatedSessions = sessions.map(s => s.id === currentSessionId ? updatedSession : s);
          setSessions(updatedSessions);
          saveTimerSessions(updatedSessions);
          
          setCompletedSessionId(currentSessionId);
          setShowCompleteDialog(true);
        }
      }
      
      setSessionCount(sessionCount + 1);
      toast.success('Great work! Time for a break!');
      
      // Determine break duration
      const isLongBreak = (sessionCount + 1) % currentMode.sessionsUntilLongBreak === 0;
      const breakDuration = isLongBreak ? currentMode.longBreakDuration : currentMode.breakDuration;
      
      if (settings.autoStartBreaks) {
        startBreak(breakDuration);
      } else {
        setIsBreak(true);
        setMinutes(breakDuration);
        setSeconds(0);
      }
    }
  };

  const startFocusSession = () => {
    const newSession: TimerSession = {
      id: crypto.randomUUID(),
      focusMode: selectedMode,
      courseId: selectedCourse || undefined,
      topicId: selectedTopic || undefined,
      locationId: selectedLocation || undefined,
      tags: sessionLabel.trim() ? [sessionLabel.trim()] : undefined,
      startTime: new Date(),
      plannedDuration: currentMode.focusDuration,
      actualDuration: 0,
      completed: false,
      interrupted: false,
    };
    
    const updatedSessions = [...sessions, newSession];
    setSessions(updatedSessions);
    saveTimerSessions(updatedSessions);
    
    setCurrentSessionId(newSession.id);
    setMinutes(currentMode.focusDuration);
    setSeconds(0);
    setIsBreak(false);
    setIsActive(true);
    setSessionNotes('');
  };

  const startBreak = (duration: number) => {
    setIsBreak(true);
    setMinutes(duration);
    setSeconds(0);
    setIsActive(true);
    setCurrentSessionId(null);
  };

  const toggleTimer = () => {
    if (!isActive && !currentSessionId && !isBreak) {
      startFocusSession();
    } else {
      setIsActive(!isActive);
    }
  };

  const resetTimer = () => {
    if (currentSessionId && isActive) {
      // Mark session as interrupted
      const updatedSession = sessions.find(s => s.id === currentSessionId);
      if (updatedSession) {
        const interruptedSession: TimerSession = {
          ...updatedSession,
          endTime: new Date(),
          actualDuration: Math.floor((new Date().getTime() - updatedSession.startTime.getTime()) / 60000),
          completed: false,
          interrupted: true,
        };
        
        const updatedSessions = sessions.map(s => s.id === currentSessionId ? interruptedSession : s);
        setSessions(updatedSessions);
        saveTimerSessions(updatedSessions);
      }
    }
    
    setIsActive(false);
    setCurrentSessionId(null);
    setMinutes(isBreak ? currentMode.breakDuration : currentMode.focusDuration);
    setSeconds(0);
    setIsBreak(false);
  };

  const handleModeChange = (mode: FocusModeType) => {
    if (!isActive) {
      setSelectedMode(mode);
      const newMode = FOCUS_MODES.find(m => m.id === mode);
      if (newMode) {
        setMinutes(newMode.focusDuration);
        setSeconds(0);
      }
    }
  };

  const saveSessionNotes = () => {
    if (completedSessionId) {
      const updatedSessions = sessions.map(s => 
        s.id === completedSessionId ? { ...s, notes: sessionNotes } : s
      );
      setSessions(updatedSessions);
      saveTimerSessions(updatedSessions);
      toast.success('Session notes saved!');
    }
    setShowCompleteDialog(false);
    setCompletedSessionId(null);
    setSessionNotes('');
  };

  // Analytics
  const todaySessions = sessions.filter(s => isToday(s.startTime) && s.completed);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.actualDuration, 0);
  const last7DaysSessions = sessions.filter(s => {
    const sessionDate = startOfDay(s.startTime);
    const sevenDaysAgo = startOfDay(subDays(new Date(), 7));
    return sessionDate >= sevenDaysAgo && s.completed;
  });
  const weeklyMinutes = last7DaysSessions.reduce((sum, s) => sum + s.actualDuration, 0);
  const completionRate = sessions.length > 0 
    ? Math.round((sessions.filter(s => s.completed).length / sessions.length) * 100)
    : 0;

  const totalDuration = isBreak 
    ? currentMode.breakDuration * 60 
    : currentMode.focusDuration * 60;
  const elapsed = (totalDuration - (minutes * 60 + seconds));
  const progress = (elapsed / totalDuration) * 100;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Study Timer</h1>
        <p className="text-muted-foreground">
          Choose your focus mode and start a productive study session
        </p>
      </div>

      <Tabs defaultValue="timer" className="space-y-6">
        <TabsList>
          <TabsTrigger value="timer">Timer</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="timer" className="space-y-6">
          {/* Focus Modes */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Select Focus Mode</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {FOCUS_MODES.map((mode) => {
                const Icon = getIconComponent(mode.icon);
                return (
                  <Card
                    key={mode.id}
                    className={`p-4 cursor-pointer transition-all hover:shadow-lg ${
                      selectedMode === mode.id 
                        ? 'ring-2 ring-primary shadow-lg' 
                        : ''
                    } ${isActive ? 'opacity-50 cursor-not-allowed' : ''}`}
                    onClick={() => !isActive && handleModeChange(mode.id)}
                  >
                    <div className="flex flex-col items-center text-center space-y-2">
                      <Icon className={`w-8 h-8 ${mode.color}`} />
                      <div className="font-semibold text-sm">{mode.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {mode.focusDuration} min
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Timer Card */}
            <Card className="lg:col-span-2 p-8">
              <div className="flex flex-col items-center">
                {/* Context Selection */}
                <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                  <div>
                    <Label className="text-sm mb-2">Course (Optional)</Label>
                    <Select 
                      value={selectedCourse} 
                      onValueChange={setSelectedCourse}
                      disabled={isActive}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select course" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {courses.map(course => (
                          <SelectItem key={course.id} value={course.id}>
                            {course.code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-sm mb-2">Topic (Optional)</Label>
                    <Select 
                      value={selectedTopic} 
                      onValueChange={setSelectedTopic}
                      disabled={isActive}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select topic" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {topics
                          .filter(t => !selectedCourse || t.courseId === selectedCourse)
                          .map(topic => (
                            <SelectItem key={topic.id} value={topic.id}>
                              {topic.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-sm mb-2">Location (Optional)</Label>
                    <Select 
                      value={selectedLocation} 
                      onValueChange={setSelectedLocation}
                      disabled={isActive}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {locations.map(location => (
                          <SelectItem key={location.id} value={location.id}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-3">
                    <Label htmlFor="session-label" className="text-sm mb-2">Revision focus (Optional)</Label>
                    <Input
                      id="session-label"
                      value={sessionLabel}
                      onChange={e => setSessionLabel(e.target.value)}
                      placeholder="e.g. CSC 314 Final Exam"
                      maxLength={120}
                      disabled={isActive}
                      className="h-11"
                    />
                  </div>
                </div>

                {/* Timer Display */}
                <div className="relative w-80 h-80 mb-8">
                  {/* Circular Progress */}
                  <svg className="transform -rotate-90 w-80 h-80">
                    <circle
                      cx="160"
                      cy="160"
                      r="140"
                      stroke="currentColor"
                      strokeWidth="12"
                      fill="none"
                      className="text-muted"
                    />
                    <circle
                      cx="160"
                      cy="160"
                      r="140"
                      stroke="currentColor"
                      strokeWidth="12"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 140}`}
                      strokeDashoffset={`${2 * Math.PI * 140 * (1 - progress / 100)}`}
                      className={isBreak ? 'text-success' : 'text-primary'}
                      strokeLinecap="round"
                      style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                    />
                  </svg>

                  {/* Time Display */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <IconComponent className={`w-12 h-12 mb-4 ${currentMode.color}`} />
                    <div className="text-7xl font-bold tabular-nums">
                      {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                    </div>
                    <div className="text-xl text-muted-foreground mt-2">
                      {isBreak ? 'Break Time' : currentMode.name}
                    </div>
                    {sessionCount > 0 && !isBreak && (
                      <div className="text-sm text-muted-foreground mt-1">
                        Session {sessionCount + 1}
                      </div>
                    )}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex gap-4">
                  <Button
                    size="lg"
                    onClick={toggleTimer}
                    className="w-32"
                  >
                    {isActive ? (
                      <>
                        <Pause className="mr-2" size={20} />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="mr-2" size={20} />
                        {currentSessionId && !isBreak ? 'Resume' : 'Start'}
                      </>
                    )}
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    onClick={resetTimer}
                  >
                    <RotateCcw className="mr-2" size={20} />
                    Reset
                  </Button>

                  {!isBreak && !isActive && (
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={() => startBreak(currentMode.breakDuration)}
                    >
                      <Coffee className="mr-2" size={20} />
                      Break
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            {/* Stats & Info */}
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-xl font-semibold mb-4">Today's Progress</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Daily Goal</span>
                      <span className="font-medium">
                        {todayMinutes} / {settings.dailyGoal} min
                      </span>
                    </div>
                    <Progress value={(todayMinutes / settings.dailyGoal) * 100} />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary">
                        {todaySessions.length}
                      </div>
                      <p className="text-xs text-muted-foreground">Sessions</p>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-accent">
                        {Math.round(todayMinutes / 60 * 10) / 10}h
                      </div>
                      <p className="text-xs text-muted-foreground">Focused</p>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-3">Mode Info</h3>
                <div className="space-y-3 text-sm">
                  <p className="text-muted-foreground">{currentMode.description}</p>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Focus:</span>
                      <span className="font-medium">{currentMode.focusDuration} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Short Break:</span>
                      <span className="font-medium">{currentMode.breakDuration} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Long Break:</span>
                      <span className="font-medium">{currentMode.longBreakDuration} min</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Recent Sessions</h2>
            {sessions.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No sessions yet. Start your first timer!
              </p>
            ) : (
              <div className="space-y-3">
                {sessions.slice().reverse().slice(0, 20).map(session => {
                  const mode = FOCUS_MODES.find(m => m.id === session.focusMode);
                  const course = courses.find(c => c.id === session.courseId);
                  const topic = topics.find(t => t.id === session.topicId);
                  
                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg bg-muted ${mode?.color}`}>
                          {React.createElement(getIconComponent(mode?.icon || 'Brain'), { size: 20 })}
                        </div>
                        <div>
                          <div className="font-medium">{mode?.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {format(session.startTime, 'MMM d, h:mm a')}
                            {course && ` • ${course.code}`}
                            {topic && ` • ${topic.name}`}
                          </div>
                          {session.tags?.[0] && (
                            <div className="text-sm font-medium mt-0.5">{session.tags[0]}</div>
                          )}
                          {session.notes && (
                            <p className="text-sm text-muted-foreground mt-1">{session.notes}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{session.actualDuration} min</div>
                        <Badge variant={session.completed ? 'default' : session.interrupted ? 'destructive' : 'secondary'}>
                          {session.completed ? 'Completed' : session.interrupted ? 'Interrupted' : 'Ongoing'}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">This Week</h3>
                <TrendingUp className="text-primary" size={20} />
              </div>
              <div className="text-3xl font-bold mb-1">
                {Math.round(weeklyMinutes / 60 * 10) / 10}h
              </div>
              <p className="text-sm text-muted-foreground">
                {last7DaysSessions.length} sessions completed
              </p>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Completion Rate</h3>
                <Brain className="text-accent" size={20} />
              </div>
              <div className="text-3xl font-bold mb-1">{completionRate}%</div>
              <p className="text-sm text-muted-foreground">
                {sessions.filter(s => s.completed).length} of {sessions.length} sessions
              </p>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Avg Session</h3>
                <Clock className="text-success" size={20} />
              </div>
              <div className="text-3xl font-bold mb-1">
                {sessions.length > 0 
                  ? Math.round(sessions.reduce((sum, s) => sum + s.actualDuration, 0) / sessions.length)
                  : 0} min
              </div>
              <p className="text-sm text-muted-foreground">
                Average focus duration
              </p>
            </Card>
          </div>

          <Card className="p-6">
            <h3 className="text-xl font-semibold mb-4">Focus Mode Distribution</h3>
            <div className="space-y-3">
              {FOCUS_MODES.map(mode => {
                const modeSessions = sessions.filter(s => s.focusMode === mode.id && s.completed);
                const modeMinutes = modeSessions.reduce((sum, s) => sum + s.actualDuration, 0);
                const percentage = sessions.length > 0 
                  ? (modeSessions.length / sessions.filter(s => s.completed).length) * 100 
                  : 0;
                
                return (
                  <div key={mode.id}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="flex items-center gap-2">
                        {React.createElement(getIconComponent(mode.icon), { 
                          size: 16, 
                          className: mode.color 
                        })}
                        {mode.name}
                      </span>
                      <span className="font-medium">
                        {modeSessions.length} sessions • {Math.round(modeMinutes / 60 * 10) / 10}h
                      </span>
                    </div>
                    <Progress value={percentage} />
                  </div>
                );
              })}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Session Complete Dialog */}
      <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Session Complete! 🎉</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-muted-foreground">
              Great work! Add some notes about this session (optional).
            </p>
            <div>
              <Label htmlFor="notes">Session Notes</Label>
              <Textarea
                id="notes"
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="What did you learn? Any insights?"
                className="mt-2"
                rows={4}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => {
                setShowCompleteDialog(false);
                setCompletedSessionId(null);
                setSessionNotes('');
              }}>
                Skip
              </Button>
              <Button onClick={saveSessionNotes}>
                Save Notes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
