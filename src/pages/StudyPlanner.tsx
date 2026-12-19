import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { getTopics, saveTopics, getStudyPlans, getStudySessionLogs, saveStudySessionLogs } from '@/lib/storage';
import { Topic, StudyPlan, StudySessionLog, DailyStudyBlock } from '@/types';
import { Brain, Plus, Play, Pause, Check, Calendar, Clock, Target, TrendingUp, Lightbulb, BookOpen, Timer, Star, AlertCircle, RefreshCw } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { DataService } from '@/services/dataService';
import { getExams } from '@/services/examService';
import { Exam, suggestRevisionSlot, toDateInput, toDateTimeLocalInput } from '@/lib/examUtils';
import { parsePlannerDeepLink } from '@/lib/studyDeepLinks';
import {
  buildAutoFitStudySessions,
  buildMissedSessionReschedules,
  createPlannedStudySessions,
  getPlannedStudySessions,
  getStudySchedulerContext,
  isPlannedStudySessionsUnavailable,
  PlannedStudySession,
  updatePlannedStudySession,
} from '@/services/studyPlannerService';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '@/components/PullToRefresh';

function showPlannedSessionError(title: string, error: unknown) {
  if (isPlannedStudySessionsUnavailable(error)) {
    console.warn(`${title}: planned study sessions table is unavailable`, error);
    toast({
      title: 'Study session scheduling will be available once the database migration finishes applying.',
    });
    return;
  }

  console.error(title, error);
  toast({
    title,
    description: error instanceof Error ? error.message : 'Please try again.',
    variant: 'destructive',
  });
}

export default function StudyPlanner() {
  // Deep link from an exam card: /study-planner?exam=<id>&course=<id>
  const [searchParams] = useSearchParams();
  const deepLink = useMemo(() => parsePlannerDeepLink(searchParams), [searchParams]);
  const prefillApplied = useRef(false);
  const manualFormRef = useRef<HTMLDivElement>(null);
  const [prefillSource, setPrefillSource] = useState<string | null>(null);
  const [courses, setCourses] = useState<Awaited<ReturnType<typeof DataService.getCourses>>>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);
  const [studySessions, setStudySessions] = useState<StudySessionLog[]>([]);
  const [plannedSessions, setPlannedSessions] = useState<PlannedStudySession[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [scheduling, setScheduling] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [savingManualSession, setSavingManualSession] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedTechnique, setSelectedTechnique] = useState('active_learning');
  const [activeTab, setActiveTab] = useState('topics');
  const [manualSession, setManualSession] = useState({
    title: '',
    courseId: '',
    startTime: '',
    durationMinutes: 45,
  });

  // Topic form state
  const [newTopic, setNewTopic] = useState({
    name: '',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
    notes: '',
    resources: ''
  });

  // Study session state
  const [activeSession, setActiveSession] = useState<{
    topicId: string;
    startTime: Date;
    technique: string;
    location: string;
  } | null>(null);
  const [sessionTimer, setSessionTimer] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Study plan generator state
  const [planGenerator, setPlanGenerator] = useState({
    courseId: '',
    examDate: '',
    availableHoursPerDay: 2,
    preferredTimes: 'morning'
  });

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (activeSession && !isPaused) {
      interval = setInterval(() => {
        setSessionTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeSession, isPaused]);

  const loadData = useCallback(async () => {
    try {
      const [courseRows, plans, sessions] = await Promise.all([
        DataService.getCourses(),
        DataService.getStudyPlans(),
        getPlannedStudySessions(),
      ]);
      let cloudPlans = plans;
      const legacyPlans = getStudyPlans();
      const migratedPlanIds = new Set<string>();
      try {
        for (const legacyPlan of legacyPlans) {
          const alreadySynced = cloudPlans.some((plan) =>
            plan.name === legacyPlan.name &&
            plan.courseId === legacyPlan.courseId &&
            new Date(plan.endDate).getTime() === new Date(legacyPlan.endDate).getTime(),
          );
          if (alreadySynced) {
            migratedPlanIds.add(legacyPlan.id);
            continue;
          }

          const migratedPlan = {
            ...legacyPlan,
            id: crypto.randomUUID(),
          };
          await DataService.saveStudyPlan(migratedPlan);
          cloudPlans = [...cloudPlans, migratedPlan];
          migratedPlanIds.add(legacyPlan.id);
        }

        if (legacyPlans.length > 0 && migratedPlanIds.size === legacyPlans.length) {
          localStorage.removeItem('academic_study_plans');
          cloudPlans = await DataService.getStudyPlans();
        }
      } catch (error) {
        console.error('Error migrating locally saved study plans:', error);
        toast({
          title: 'Some saved study plans could not be synced',
          description: 'Your local plans are still available for another sync attempt.',
          variant: 'destructive',
        });
      }

      setCourses(courseRows);
      setTopics(getTopics());
      setStudyPlans(cloudPlans);
      setStudySessions(getStudySessionLogs());
      setPlannedSessions(sessions);
    } catch (error) {
      console.error('Error loading study planner data:', error);
      toast({
        title: 'Unable to load study planner data',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Pre-fill a revision session (and the exam-prep generator) from the linked exam.
  // One-shot and non-destructive: it only prepares the form, the user still confirms.
  useEffect(() => {
    if (loadingData || prefillApplied.current) return;
    prefillApplied.current = true;
    if (!deepLink.examId && !deepLink.courseId) return;

    const applyPrefill = async () => {
      let exam: Exam | undefined;
      if (deepLink.examId) {
        try {
          exam = (await getExams()).find(e => e.id === deepLink.examId);
        } catch (error) {
          console.warn('Could not load the exam to pre-fill the planner:', error);
        }
      }

      const linkedCourseId =
        [exam?.courseId, deepLink.courseId].find(id => !!id && courses.some(c => c.id === id)) ?? '';
      const course = courses.find(c => c.id === linkedCourseId);
      const label = exam?.title ?? course?.name;

      if (!label) {
        toast({
          title: "Couldn't find that exam",
          description: 'Open the planner from an exam card to pre-fill a revision session.',
        });
        return;
      }

      setManualSession({
        title: `Revise: ${label}`.slice(0, 120),
        courseId: linkedCourseId,
        startTime: exam ? toDateTimeLocalInput(suggestRevisionSlot(exam.startDate, new Date())) : '',
        durationMinutes: 90,
      });
      if (linkedCourseId) {
        setPlanGenerator(prev => ({
          ...prev,
          courseId: linkedCourseId,
          examDate: exam && exam.startDate.getTime() > Date.now() ? toDateInput(exam.startDate) : prev.examDate,
        }));
      }
      setPrefillSource(label);
      setActiveTab('planner');
      toast({
        title: 'Revision session pre-filled',
        description: exam
          ? 'Check the suggested time and add it to your plan.'
          : 'Choose a start time and add it to your plan.',
      });
    };

    void applyPrefill();
  }, [loadingData, courses, deepLink]);

  // Bring the pre-filled form into view once its tab has rendered.
  useEffect(() => {
    if (!prefillSource || activeTab !== 'planner') return;
    const id = window.setTimeout(() => manualFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    return () => window.clearTimeout(id);
  }, [prefillSource, activeTab]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const pullToRefresh = usePullToRefresh({
    onRefresh: loadData,
    disabled: loadingData || scheduling || rescheduling,
  });

  const addTopic = () => {
    if (!newTopic.name || !selectedCourse) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }

    const topic: Topic = {
      id: Date.now().toString(),
      courseId: selectedCourse,
      name: newTopic.name,
      masteryLevel: 0,
      reviewCount: 0,
      timeSpent: 0,
      notes: newTopic.notes,
      resources: newTopic.resources.split('\n').filter(r => r.trim()),
      difficulty: newTopic.difficulty,
      nextReviewDate: new Date(Date.now() + 24 * 60 * 60 * 1000) // Tomorrow
    };

    const updated = [...topics, topic];
    setTopics(updated);
    saveTopics(updated);
    setNewTopic({ name: '', difficulty: 'medium', notes: '', resources: '' });
    toast({ title: 'Success', description: 'Topic added successfully' });
  };

  const updateTopicMastery = (topicId: string, newMastery: number) => {
    const updated = topics.map(t => 
      t.id === topicId 
        ? { ...t, masteryLevel: newMastery, lastReviewed: new Date() }
        : t
    );
    setTopics(updated);
    saveTopics(updated);
  };

  const startStudySession = (topicId: string, technique: string, location: string) => {
    setActiveSession({
      topicId,
      startTime: new Date(),
      technique,
      location
    });
    setSessionTimer(0);
    setIsPaused(false);
    toast({ title: 'Session Started', description: 'Focus and learn well!' });
  };

  const endStudySession = (focusQuality: number, understandingRating: number, notes: string) => {
    if (!activeSession) return;

    const session: StudySessionLog = {
      id: Date.now().toString(),
      topicId: activeSession.topicId,
      startTime: activeSession.startTime,
      endTime: new Date(),
      duration: Math.floor(sessionTimer / 60),
      technique: activeSession.technique,
      location: activeSession.location,
      focusQuality,
      understandingRating,
      notes,
      distractions: []
    };

    const updatedSessions = [...studySessions, session];
    setStudySessions(updatedSessions);
    saveStudySessionLogs(updatedSessions);

    // Update topic time spent and mastery
    const topic = topics.find(t => t.id === activeSession.topicId);
    if (topic) {
      const masteryIncrease = understandingRating * 5; // 5-25% increase based on understanding
      const newMastery = Math.min(100, topic.masteryLevel + masteryIncrease);
      updateTopicMastery(activeSession.topicId, newMastery);

      const updated = topics.map(t =>
        t.id === activeSession.topicId
          ? { ...t, timeSpent: t.timeSpent + Math.floor(sessionTimer / 60), reviewCount: t.reviewCount + 1 }
          : t
      );
      setTopics(updated);
      saveTopics(updated);
    }

    setActiveSession(null);
    setSessionTimer(0);
    toast({ title: 'Session Completed', description: 'Great work! Keep it up.' });
  };

  const generateStudyPlan = async () => {
    if (!planGenerator.courseId || !planGenerator.examDate) {
      toast({ title: 'Error', description: 'Please select course and exam date', variant: 'destructive' });
      return;
    }

    const courseTopics = topics.filter(t => t.courseId === planGenerator.courseId && t.masteryLevel < 80);
    const examDate = new Date(planGenerator.examDate);
    const daysUntilExam = Math.ceil((examDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExam < 1) {
      toast({ title: 'Error', description: 'Exam date must be in the future', variant: 'destructive' });
      return;
    }

    const totalMinutesNeeded = courseTopics.reduce((sum, t) => {
      const difficultyMultiplier = t.difficulty === 'easy' ? 30 : t.difficulty === 'medium' ? 60 : 90;
      return sum + difficultyMultiplier * (1 - t.masteryLevel / 100);
    }, 0);

    const dailyMinutesAvailable = planGenerator.availableHoursPerDay * 60;
    const dailySchedule: DailyStudyBlock[] = [];

    let currentDate = new Date();
    let topicIndex = 0;

    while (currentDate < examDate && topicIndex < courseTopics.length) {
      const topic = courseTopics[topicIndex];
      const difficultyMinutes = topic.difficulty === 'easy' ? 30 : topic.difficulty === 'medium' ? 60 : 90;
      
      dailySchedule.push({
        date: new Date(currentDate),
        topicId: topic.id,
        duration: Math.min(dailyMinutesAvailable, difficultyMinutes),
        technique: 'active_learning',
        completed: false
      });

      topicIndex++;
      currentDate = new Date(currentDate.getTime() + 24 * 60 * 60 * 1000);
    }

    const plan: StudyPlan = {
      id: Date.now().toString(),
      name: `Exam Prep: ${courses.find(c => c.id === planGenerator.courseId)?.name}`,
      type: 'exam_prep',
      courseId: planGenerator.courseId,
      startDate: new Date(),
      endDate: examDate,
      goalDescription: `Prepare for exam on ${examDate.toLocaleDateString()}`,
      dailySchedule,
      totalEstimatedHours: Math.ceil(totalMinutesNeeded / 60),
      status: 'active'
    };

    const previousPlans = studyPlans;
    const updated = [...studyPlans, plan];
    setStudyPlans(updated);
    try {
     await DataService.saveStudyPlan(plan);
     toast({
       title: 'Study Plan Generated!',
       description: `${dailySchedule.length} study sessions scheduled over ${daysUntilExam} days`,
     });
    } catch (error) {
     console.error('Error saving study plan:', error);
     setStudyPlans(previousPlans);
     toast({
       title: 'Unable to save study plan',
       description: error instanceof Error ? error.message : 'Please try again.',
       variant: 'destructive',
     });
    }
  };

  const addManualSession = async () => {
    const start = new Date(manualSession.startTime);
    if (!manualSession.title.trim() || !manualSession.startTime || !Number.isFinite(start.getTime())) {
     toast({ title: 'Add a title and start time', variant: 'destructive' });
     return;
    }
    if (manualSession.durationMinutes < 15 || manualSession.durationMinutes > 180) {
     toast({ title: 'Session length must be between 15 and 180 minutes', variant: 'destructive' });
     return;
    }
    if (start <= new Date()) {
     toast({ title: 'Choose a future start time', variant: 'destructive' });
     return;
    }

    const end = new Date(start.getTime() + manualSession.durationMinutes * 60_000);
    const optimisticSession: PlannedStudySession = {
     id: crypto.randomUUID(),
     user_id: '',
     title: manualSession.title.trim(),
     course_id: manualSession.courseId || null,
     assignment_id: null,
     start_time: start.toISOString(),
     end_time: end.toISOString(),
     duration_minutes: manualSession.durationMinutes,
     status: 'pending',
     source: 'manual',
     created_at: new Date().toISOString(),
    };
    const previousSessions = plannedSessions;
    setPlannedSessions((current) =>
     [...current, optimisticSession].sort((a, b) => a.start_time.localeCompare(b.start_time)),
    );
    setSavingManualSession(true);
    try {
     const [saved] = await createPlannedStudySessions([optimisticSession]);
     setPlannedSessions((current) =>
       current.map((session) => session.id === optimisticSession.id ? saved : session),
     );
     setManualSession({ title: '', courseId: '', startTime: '', durationMinutes: 45 });
     setPrefillSource(null);
     toast({ title: 'Study session added' });
    } catch (error) {
     setPlannedSessions(previousSessions);
     showPlannedSessionError('Unable to add study session', error);
    } finally {
     setSavingManualSession(false);
    }
  };

  const autoFitStudySessions = async () => {
    setScheduling(true);
    try {
     const [context, existingSessions] = await Promise.all([
       getStudySchedulerContext(),
       getPlannedStudySessions(),
     ]);
     const recommendations = buildAutoFitStudySessions(context, existingSessions);
     if (recommendations.length === 0) {
       setPlannedSessions(existingSessions);
       toast({
         title: 'No study slots found',
         description: 'There are no upcoming assignments with an available study slot this week.',
       });
       return;
     }

     const previousSessions = plannedSessions;
     const optimisticSessions = recommendations.map((session) => ({
       ...session,
       user_id: '',
       created_at: new Date().toISOString(),
     })) as PlannedStudySession[];
     setPlannedSessions([...existingSessions, ...optimisticSessions].sort(
       (a, b) => a.start_time.localeCompare(b.start_time),
     ));

     try {
       const saved = await createPlannedStudySessions(recommendations);
       setPlannedSessions([...existingSessions, ...saved].sort(
         (a, b) => a.start_time.localeCompare(b.start_time),
       ));
       toast({
         title: 'Study sessions auto-fitted',
         description: `${saved.length} study session${saved.length === 1 ? '' : 's'} scheduled around your classes and quiet hours.`,
       });
     } catch (error) {
       setPlannedSessions(previousSessions);
       throw error;
     }
    } catch (error) {
     showPlannedSessionError('Unable to auto-fit study sessions', error);
    } finally {
     setScheduling(false);
    }
  };

  const updateSessionStatus = async (
    session: PlannedStudySession,
    status: 'completed' | 'missed',
  ) => {
    const previousSessions = plannedSessions;
    setPlannedSessions((current) =>
     current.map((item) => item.id === session.id ? { ...item, status } : item),
    );
    try {
     await updatePlannedStudySession(session.id, { status });
     toast({
       title: status === 'completed' ? 'Study session completed' : 'Session marked missed',
     });
    } catch (error) {
     setPlannedSessions(previousSessions);
     showPlannedSessionError('Unable to update study session', error);
    }
  };

  const rescheduleMissedSessions = async () => {
    setRescheduling(true);
    const previousSessions = plannedSessions;
    try {
     const [context, sessions] = await Promise.all([
       getStudySchedulerContext(),
       getPlannedStudySessions(),
     ]);
     const reschedules = buildMissedSessionReschedules(context, sessions);
     if (reschedules.length === 0) {
       toast({
         title: 'No available reschedule slots',
         description: 'There are no open study gaps before the related assignment deadlines.',
       });
       return;
     }

     const reschedulesById = new Map(reschedules.map((item) => [item.sessionId, item]));
     setPlannedSessions(sessions.map((session): PlannedStudySession => {
       const replacement = reschedulesById.get(session.id);
       return replacement
         ? {
             ...session,
             start_time: replacement.start_time,
             end_time: replacement.end_time,
             status: 'pending',
           }
         : session;
     }).sort((a, b) => a.start_time.localeCompare(b.start_time)));

     try {
       for (const replacement of reschedules) {
         await updatePlannedStudySession(replacement.sessionId, {
           start_time: replacement.start_time,
           end_time: replacement.end_time,
           status: 'pending',
         });
       }
     } catch (error) {
       setPlannedSessions(previousSessions);
       await loadData();
       throw error;
     }
     toast({
       title: 'Missed sessions rescheduled',
       description: `${reschedules.length} session${reschedules.length === 1 ? '' : 's'} moved to the next available gap.`,
     });
    } catch (error) {
     showPlannedSessionError('Unable to reschedule missed sessions', error);
    } finally {
     setRescheduling(false);
    }
  };

  const getMasteryColor = (level: number) => {
    if (level < 25) return 'text-red-500';
    if (level < 50) return 'text-orange-500';
    if (level < 75) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getMasteryLabel = (level: number) => {
    if (level < 25) return 'Beginner';
    if (level < 50) return 'Learning';
    if (level < 75) return 'Good';
    return 'Mastered';
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getTopicsNeedingReview = () => {
    const today = new Date();
    return topics.filter(t => t.nextReviewDate && new Date(t.nextReviewDate) <= today);
  };

  const filteredTopics = selectedCourse 
    ? topics.filter(t => t.courseId === selectedCourse)
    : topics;

  const courseProgress = selectedCourse ? {
    totalTopics: topics.filter(t => t.courseId === selectedCourse).length,
    masteredTopics: topics.filter(t => t.courseId === selectedCourse && t.masteryLevel >= 75).length,
    averageMastery: topics.filter(t => t.courseId === selectedCourse).reduce((sum, t) => sum + t.masteryLevel, 0) / 
                    (topics.filter(t => t.courseId === selectedCourse).length || 1)
  } : null;

  return (
    <div
      ref={pullToRefresh.containerRef}
      className="relative space-y-6"
      onTouchStart={pullToRefresh.handleTouchStart}
      onTouchMove={pullToRefresh.handleTouchMove}
      onTouchEnd={pullToRefresh.handleTouchEnd}
    >
      <PullToRefreshIndicator
        pullDistance={pullToRefresh.pullDistance}
        isRefreshing={pullToRefresh.isRefreshing}
      />
      <div>
        <h1 className="text-3xl font-bold mb-2">Study Planner</h1>
        <p className="text-muted-foreground">Master your topics with intelligent study planning and spaced repetition</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Topics</p>
                <p className="text-2xl font-bold">{topics.length}</p>
              </div>
              <Brain className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Mastered</p>
                <p className="text-2xl font-bold text-green-500">
                  {topics.filter(t => t.masteryLevel >= 75).length}
                </p>
              </div>
              <Star className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Need Review</p>
                <p className="text-2xl font-bold text-orange-500">
                  {getTopicsNeedingReview().length}
                </p>
              </div>
              <AlertCircle className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Study Hours</p>
                <p className="text-2xl font-bold">
                  {Math.floor(topics.reduce((sum, t) => sum + t.timeSpent, 0) / 60)}h
                </p>
              </div>
              <Clock className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Study Session */}
      {activeSession && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="h-5 w-5 animate-pulse" />
              Active Study Session
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-4xl font-bold font-mono">{formatTime(sessionTimer)}</p>
                <p className="text-muted-foreground mt-2">
                  Studying: {topics.find(t => t.id === activeSession.topicId)?.name}
                </p>
              </div>
              
              <div className="flex gap-2 justify-center">
                <Button
                  variant="outline"
                  onClick={() => setIsPaused(!isPaused)}
                >
                  {isPaused ? <Play className="h-4 w-4 mr-2" /> : <Pause className="h-4 w-4 mr-2" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </Button>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button>
                      <Check className="h-4 w-4 mr-2" />
                      End Session
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Complete Study Session</DialogTitle>
                      <DialogDescription>How was your session?</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Focus Quality (1-5)</Label>
                        <Input
                          type="number"
                          min="1"
                          max="5"
                          id="focusQuality"
                          placeholder="5 = Fully focused"
                        />
                      </div>
                      <div>
                        <Label>Understanding Rating (1-5)</Label>
                        <Input
                          type="number"
                          min="1"
                          max="5"
                          id="understandingRating"
                          placeholder="5 = Completely understood"
                        />
                      </div>
                      <div>
                        <Label>Session Notes</Label>
                        <Textarea id="sessionNotes" placeholder="What did you learn? Any questions?" />
                      </div>
                      <Button
                        onClick={() => {
                          const focus = parseInt((document.getElementById('focusQuality') as HTMLInputElement)?.value || '3');
                          const understanding = parseInt((document.getElementById('understandingRating') as HTMLInputElement)?.value || '3');
                          const notes = (document.getElementById('sessionNotes') as HTMLTextAreaElement)?.value || '';
                          endStudySession(focus, understanding, notes);
                        }}
                        className="w-full"
                      >
                        Complete Session
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="topics">Topics & Mastery</TabsTrigger>
          <TabsTrigger value="planner">Study Plans</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Topics Tab */}
        <TabsContent value="topics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Add New Topic</CardTitle>
              <CardDescription>Break down your courses into manageable topics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <Label>Course</Label>
                    <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select course" />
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

                  <div>
                    <Label>Topic Name</Label>
                    <Input
                      value={newTopic.name}
                      onChange={(e) => setNewTopic({ ...newTopic, name: e.target.value })}
                      placeholder="e.g., Linear Equations"
                    />
                  </div>

                  <div>
                    <Label>Difficulty</Label>
                    <Select 
                      value={newTopic.difficulty} 
                      onValueChange={(value: 'easy' | 'medium' | 'hard') => setNewTopic({ ...newTopic, difficulty: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label>Notes</Label>
                    <Textarea
                      value={newTopic.notes}
                      onChange={(e) => setNewTopic({ ...newTopic, notes: e.target.value })}
                      placeholder="Key concepts, what you need to focus on..."
                    />
                  </div>

                  <div>
                    <Label>Resources (one per line)</Label>
                    <Textarea
                      value={newTopic.resources}
                      onChange={(e) => setNewTopic({ ...newTopic, resources: e.target.value })}
                      placeholder="Textbook Chapter 3&#10;Khan Academy video&#10;Practice problems..."
                    />
                  </div>
                </div>
              </div>

              <Button onClick={addTopic} className="mt-4">
                <Plus className="h-4 w-4 mr-2" />
                Add Topic
              </Button>
            </CardContent>
          </Card>

          {/* Course Progress Overview */}
          {selectedCourse && courseProgress && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {courses.find(c => c.id === selectedCourse)?.name} Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm">Overall Mastery</span>
                      <span className="text-sm font-medium">{Math.round(courseProgress.averageMastery)}%</span>
                    </div>
                    <Progress value={courseProgress.averageMastery} />
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold">{courseProgress.totalTopics}</p>
                      <p className="text-sm text-muted-foreground">Total Topics</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-500">{courseProgress.masteredTopics}</p>
                      <p className="text-sm text-muted-foreground">Mastered</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Topics List */}
          <div className="grid grid-cols-1 gap-4">
            {filteredTopics.map(topic => {
              const course = courses.find(c => c.id === topic.courseId);
              const needsReview = topic.nextReviewDate && new Date(topic.nextReviewDate) <= new Date();

              return (
                <Card key={topic.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold">{topic.name}</h3>
                          <Badge variant={topic.difficulty === 'easy' ? 'secondary' : topic.difficulty === 'hard' ? 'destructive' : 'default'}>
                            {topic.difficulty}
                          </Badge>
                          {needsReview && (
                            <Badge variant="outline" className="text-orange-500">
                              Review Due
                            </Badge>
                          )}
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-3">{course?.name}</p>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm">Mastery Level</span>
                            <span className={`text-sm font-medium ${getMasteryColor(topic.masteryLevel)}`}>
                              {topic.masteryLevel}% - {getMasteryLabel(topic.masteryLevel)}
                            </span>
                          </div>
                          <Progress value={topic.masteryLevel} className="h-2" />
                        </div>

                        <div className="flex gap-4 mt-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {Math.floor(topic.timeSpent / 60)}h {topic.timeSpent % 60}m
                          </span>
                          <span className="flex items-center gap-1">
                            <TrendingUp className="h-4 w-4" />
                            {topic.reviewCount} reviews
                          </span>
                        </div>

                        {topic.notes && (
                          <p className="text-sm mt-3 p-3 bg-muted rounded-md">{topic.notes}</p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 ml-4">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" disabled={!!activeSession}>
                              <Play className="h-4 w-4 mr-1" />
                              Study
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Start Study Session</DialogTitle>
                              <DialogDescription>for {topic.name}</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label>Study Technique</Label>
                                <Select value={selectedTechnique} onValueChange={setSelectedTechnique}>
                                  <SelectTrigger id="technique">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="active_learning">Active Learning</SelectItem>
                                    <SelectItem value="practice_problems">Practice Problems</SelectItem>
                                    <SelectItem value="flashcards">Flashcards</SelectItem>
                                    <SelectItem value="reading">Reading</SelectItem>
                                    <SelectItem value="video_lecture">Video Lecture</SelectItem>
                                    <SelectItem value="group_study">Group Study</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label>Location</Label>
                                <Input id="location" placeholder="Library, Home, Café..." />
                              </div>
                              <Button
                                onClick={() => {
                                  const location = (document.getElementById('location') as HTMLInputElement)?.value || 'Not specified';
                                  startStudySession(topic.id, selectedTechnique, location);
                                }}
                                className="w-full"
                              >
                                Start Session
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Input
                          type="range"
                          min="0"
                          max="100"
                          value={topic.masteryLevel}
                          onChange={(e) => updateTopicMastery(topic.id, parseInt(e.target.value))}
                          className="w-24"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {filteredTopics.length === 0 && (
              <Card>
                <CardContent className="p-12 text-center text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No topics yet. Add your first topic to start tracking your progress!</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Study Plans Tab */}
        <TabsContent value="planner" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Generate Study Plan</CardTitle>
              <CardDescription>Auto-generate an optimized study schedule for your exam</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Course</Label>
                  <Select 
                    value={planGenerator.courseId} 
                    onValueChange={(value) => setPlanGenerator({ ...planGenerator, courseId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select course" />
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

                <div>
                  <Label>Exam Date</Label>
                  <Input
                    type="date"
                    value={planGenerator.examDate}
                    onChange={(e) => setPlanGenerator({ ...planGenerator, examDate: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div>
                  <Label>Available Hours Per Day</Label>
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    value={planGenerator.availableHoursPerDay}
                    onChange={(e) => setPlanGenerator({ ...planGenerator, availableHoursPerDay: parseInt(e.target.value) })}
                  />
                </div>

                <div>
                  <Label>Preferred Study Time</Label>
                  <Select 
                    value={planGenerator.preferredTimes}
                    onValueChange={(value) => setPlanGenerator({ ...planGenerator, preferredTimes: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">Morning (6am-12pm)</SelectItem>
                      <SelectItem value="afternoon">Afternoon (12pm-6pm)</SelectItem>
                      <SelectItem value="evening">Evening (6pm-10pm)</SelectItem>
                      <SelectItem value="night">Night (10pm-2am)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={generateStudyPlan} className="mt-4">
                <Lightbulb className="h-4 w-4 mr-2" />
                Generate Study Plan
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-strong" ref={manualFormRef}>
            <CardHeader>
              <CardTitle>Planned Study Sessions</CardTitle>
              <CardDescription>
                Sessions sync to your account and fit around class times, quiet hours, and assignment deadlines.
              </CardDescription>
              {prefillSource && (
                <div role="status" className="mt-3 flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <p>
                    Pre-filled from your exam <span className="font-medium">{prefillSource}</span>. Review the time below,
                    then add the session.
                  </p>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={() => void autoFitStudySessions()}
                  disabled={scheduling || rescheduling || loadingData}
                  className="min-h-11 w-full touch-manipulation sm:w-auto"
                >
                  {scheduling ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Lightbulb className="h-4 w-4 mr-2" />
                  )}
                  {scheduling ? 'Finding study slots...' : 'Auto-Fit Study Sessions'}
                </Button>
                {plannedSessions.some((session) => session.status === 'missed') && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void rescheduleMissedSessions()}
                    disabled={rescheduling || scheduling || loadingData}
                    className="min-h-11 w-full touch-manipulation sm:w-auto"
                  >
                    {rescheduling && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                    Reschedule Missed Sessions
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                  <Label htmlFor="planned-session-title">Session Title</Label>
                  <Input
                    id="planned-session-title"
                    placeholder="e.g. Calculus Problem Set"
                    value={manualSession.title}
                    onChange={(event) => setManualSession({ ...manualSession, title: event.target.value })}
                    disabled={savingManualSession}
                    className="min-h-11 touch-manipulation"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-1 lg:col-span-3">
                  <Label htmlFor="planned-session-course">Course</Label>
                  <Select
                    value={manualSession.courseId || 'none'}
                    onValueChange={(value) => setManualSession({
                      ...manualSession,
                      courseId: value === 'none' ? '' : value,
                    })}
                    disabled={savingManualSession}
                  >
                    <SelectTrigger id="planned-session-course" className="min-h-11 touch-manipulation">
                      <SelectValue placeholder="No course" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No course</SelectItem>
                      {courses.map((course) => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-1 lg:col-span-3">
                  <Label htmlFor="planned-session-time">Start Time</Label>
                  <Input
                    id="planned-session-time"
                    type="datetime-local"
                    min={new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)}
                    value={manualSession.startTime}
                    onChange={(event) => setManualSession({ ...manualSession, startTime: event.target.value })}
                    disabled={savingManualSession}
                    className="min-h-11 touch-manipulation text-sm"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-1 lg:col-span-2">
                  <Label htmlFor="planned-session-duration">Duration (min)</Label>
                  <Input
                    id="planned-session-duration"
                    type="number"
                    min="15"
                    max="180"
                    step="15"
                    value={manualSession.durationMinutes}
                    onChange={(event) => setManualSession({
                      ...manualSession,
                      durationMinutes: Number(event.target.value),
                    })}
                    disabled={savingManualSession}
                    className="min-h-11 touch-manipulation"
                  />
                </div>
                <div className="flex items-end sm:col-span-2 lg:col-span-12">
                  <Button
                    type="button"
                    onClick={() => void addManualSession()}
                    disabled={savingManualSession || loadingData || scheduling || rescheduling}
                    className="min-h-11 w-full touch-manipulation sm:w-auto"
                  >
                    {savingManualSession ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4 mr-2" />
                    )}
                    Add Session
                  </Button>
                </div>
              </div>

              {plannedSessions.length > 0 ? (
                <div className="space-y-3">
                  {plannedSessions.map((session) => {
                    const start = new Date(session.start_time);
                    const end = new Date(session.end_time);
                    const isPast = end <= new Date();
                    const linkedCourse = courses.find((course) => course.id === session.course_id);
                    return (
                      <div
                        key={session.id}
                        className="flex flex-col gap-3 rounded-lg border border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-medium">{session.title}</h4>
                            <Badge variant={session.source === 'auto_suggested' ? 'secondary' : 'outline'}>
                              {session.source === 'auto_suggested' ? 'Auto-suggested' : 'Manual'}
                            </Badge>
                            <Badge
                              variant={session.status === 'missed' ? 'destructive' : session.status === 'completed' ? 'default' : 'outline'}
                            >
                              {session.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {start.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                            {' – '}
                            {end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                            {' · '}
                            {session.duration_minutes} min
                            {linkedCourse ? ` · ${linkedCourse.name}` : ''}
                          </p>
                        </div>
                        {session.status === 'pending' && (
                          <div className="flex shrink-0 gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void updateSessionStatus(session, 'completed')}
                              disabled={scheduling || rescheduling}
                              className="min-h-10 touch-manipulation"
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Complete
                            </Button>
                            {isPast && (
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={() => void updateSessionStatus(session, 'missed')}
                                disabled={scheduling || rescheduling}
                                className="min-h-10 touch-manipulation"
                              >
                                Missed
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {loadingData ? 'Loading your planned sessions...' : 'No planned sessions yet. Add one or use Auto-Fit Study Sessions.'}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Active Study Plans */}
          <div className="space-y-4">
            {studyPlans.filter(p => p.status === 'active').map(plan => {
              const course = courses.find(c => c.id === plan.courseId);
              const completedSessions = plan.dailySchedule.filter(s => s.completed).length;
              const progress = (completedSessions / plan.dailySchedule.length) * 100;

              return (
                <Card key={plan.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle>{plan.name}</CardTitle>
                        <CardDescription>{course?.name}</CardDescription>
                      </div>
                      <Badge>{plan.type.replace('_', ' ')}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm">Progress</span>
                          <span className="text-sm font-medium">
                            {completedSessions} / {plan.dailySchedule.length} sessions
                          </span>
                        </div>
                        <Progress value={progress} />
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Target Date</p>
                          <p className="font-medium">{new Date(plan.endDate).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Estimated Hours</p>
                          <p className="font-medium">{plan.totalEstimatedHours}h</p>
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground">{plan.goalDescription}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {studyPlans.filter(p => p.status === 'active').length === 0 && (
              <Card>
                <CardContent className="p-12 text-center text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No active study plans. Generate your first plan above!</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Total Study Time</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">
                  {Math.floor(studySessions.reduce((sum, s) => sum + s.duration, 0) / 60)}h
                </p>
                <p className="text-sm text-muted-foreground">Across all topics</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Average Focus</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">
                  {studySessions.length > 0
                    ? (studySessions.reduce((sum, s) => sum + s.focusQuality, 0) / studySessions.length).toFixed(1)
                    : '0'} / 5
                </p>
                <p className="text-sm text-muted-foreground">Focus quality rating</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Study Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{studySessions.length}</p>
                <p className="text-sm text-muted-foreground">Total completed</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Study Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {studySessions.slice(-10).reverse().map(session => {
                  const topic = topics.find(t => t.id === session.topicId);
                  return (
                    <div key={session.id} className="flex items-center justify-between p-3 bg-muted rounded-md">
                      <div>
                        <p className="font-medium">{topic?.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(session.startTime).toLocaleDateString()} • {session.duration} min • {session.technique}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant="outline">Focus: {session.focusQuality}/5</Badge>
                        <Badge variant="outline">Understanding: {session.understandingRating}/5</Badge>
                      </div>
                    </div>
                  );
                })}

                {studySessions.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    No study sessions yet. Start studying to see your analytics!
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
