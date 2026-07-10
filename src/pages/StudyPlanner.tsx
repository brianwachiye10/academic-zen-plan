import { useState, useEffect } from 'react';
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
import { getCourses, getTopics, saveTopics, getStudyPlans, saveStudyPlans, getStudySessionLogs, saveStudySessionLogs } from '@/lib/storage';
import { Topic, StudyPlan, StudySessionLog } from '@/types';
import { Brain, Plus, Play, Pause, Check, Calendar, Clock, Target, TrendingUp, Lightbulb, BookOpen, Timer, Star, AlertCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export default function StudyPlanner() {
  const [courses, setCourses] = useState<any[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);
  const [studySessions, setStudySessions] = useState<StudySessionLog[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [activeTab, setActiveTab] = useState('topics');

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
    loadData();
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (activeSession && !isPaused) {
      interval = setInterval(() => {
        setSessionTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeSession, isPaused]);

  const loadData = () => {
    setCourses(getCourses());
    setTopics(getTopics());
    setStudyPlans(getStudyPlans());
    setStudySessions(getStudySessionLogs());
  };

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

  const generateStudyPlan = () => {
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
    const dailySchedule: any[] = [];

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

    const updated = [...studyPlans, plan];
    setStudyPlans(updated);
    saveStudyPlans(updated);
    
    toast({ 
      title: 'Study Plan Generated!', 
      description: `${dailySchedule.length} study sessions scheduled over ${daysUntilExam} days` 
    });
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
    <div className="space-y-6">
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
                      onValueChange={(value: any) => setNewTopic({ ...newTopic, difficulty: value })}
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
                                <Select defaultValue="active_learning">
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
                                  const technique = (document.getElementById('technique') as any)?.value || 'active_learning';
                                  const location = (document.getElementById('location') as HTMLInputElement)?.value || 'Not specified';
                                  startStudySession(topic.id, technique, location);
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
