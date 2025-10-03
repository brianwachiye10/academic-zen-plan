import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Coffee } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getCourses } from '@/lib/storage';
import { toast } from 'sonner';

export default function StudyTimer() {
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);

  useEffect(() => {
    setCourses(getCourses());
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive) {
      interval = setInterval(() => {
        if (seconds === 0) {
          if (minutes === 0) {
            // Timer completed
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
  }, [isActive, minutes, seconds]);

  const handleTimerComplete = () => {
    setIsActive(false);
    
    if (isBreak) {
      toast.success('Break time is over! Ready to focus?');
      setMinutes(25);
      setSeconds(0);
      setIsBreak(false);
    } else {
      setCompletedPomodoros(completedPomodoros + 1);
      toast.success('Great work! Time for a break!');
      setMinutes(5);
      setSeconds(0);
      setIsBreak(true);
    }
  };

  const toggleTimer = () => {
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setMinutes(isBreak ? 5 : 25);
    setSeconds(0);
  };

  const startBreak = () => {
    setIsActive(false);
    setIsBreak(true);
    setMinutes(5);
    setSeconds(0);
  };

  const progress = isBreak 
    ? ((5 * 60 - (minutes * 60 + seconds)) / (5 * 60)) * 100
    : ((25 * 60 - (minutes * 60 + seconds)) / (25 * 60)) * 100;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Study Timer</h1>
        <p className="text-muted-foreground">
          Use the Pomodoro technique to stay focused and productive
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timer Card */}
        <Card className="lg:col-span-2 p-8">
          <div className="flex flex-col items-center">
            {/* Course Selection */}
            <div className="w-full max-w-md mb-8">
              <label className="text-sm font-medium mb-2 block">
                Studying for:
              </label>
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a course" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map(course => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.code} - {course.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                <div className="text-7xl font-bold tabular-nums">
                  {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                </div>
                <div className="text-xl text-muted-foreground mt-2">
                  {isBreak ? 'Break Time' : 'Focus Time'}
                </div>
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
                    <Pause size={20} className="mr-2" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play size={20} className="mr-2" />
                    Start
                  </>
                )}
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={resetTimer}
              >
                <RotateCcw size={20} className="mr-2" />
                Reset
              </Button>

              {!isBreak && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={startBreak}
                >
                  <Coffee size={20} className="mr-2" />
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
              <div className="text-center">
                <div className="text-4xl font-bold text-primary mb-2">
                  {completedPomodoros}
                </div>
                <p className="text-muted-foreground">Pomodoros Completed</p>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-accent mb-2">
                  {completedPomodoros * 25}
                </div>
                <p className="text-muted-foreground">Minutes Focused</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-3">How it works</h3>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="flex gap-2">
                <span className="text-primary">1.</span>
                <p>Focus for 25 minutes on a single task</p>
              </div>
              <div className="flex gap-2">
                <span className="text-primary">2.</span>
                <p>Take a 5-minute break</p>
              </div>
              <div className="flex gap-2">
                <span className="text-primary">3.</span>
                <p>After 4 pomodoros, take a longer 15-30 minute break</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
