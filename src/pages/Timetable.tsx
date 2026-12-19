import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, addDays, startOfWeek, isToday, isSameDay } from 'date-fns';
import { Plus, Clock, MapPin, Edit, Trash2, ChevronLeft, ChevronRight, Download, Check, CalendarDays, BookOpen, GraduationCap, ClipboardList } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '@/components/PullToRefresh';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ExamSchedule } from '@/components/timetable/ExamSchedule';
import { TimetableService, TimetableEntry, TimetableEntryInput } from '@/services/timetableService';
import { DataService } from '@/services/dataService';
import { Course } from '@/types';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = Array.from({ length: 16 }, (_, i) => `${(6 + i).toString().padStart(2, '0')}:00`);
const COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
];

export default function Timetable() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  // /timetable?view=exams (e.g. from the Dashboard exam card) opens the Exam Schedule tab.
  const [view, setView] = useState<'weekly' | 'exams'>(() => (searchParams.get('view') === 'exams' ? 'exams' : 'weekly'));
  const [examRefreshKey, setExamRefreshKey] = useState(0);
  const reduceMotion = useReducedMotion() ?? false;
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimetableEntry | null>(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date()));
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [importSchedules, setImportSchedules] = useState<Record<string, Array<{ id: string; day: number; start: string; end: string; label: string }>>>({});
  const [formData, setFormData] = useState<TimetableEntryInput>({
    title: '',
    day_of_week: 1,
    start_time: '09:00',
    end_time: '10:00',
    venue: '',
    color: COLORS[0],
    is_recurring: true,
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [entriesData, coursesData] = await Promise.all([
        TimetableService.getTimetableEntries(),
        DataService.getCourses()
      ]);
      setEntries(entriesData);
      setCourses(coursesData);
    } catch (error) {
      console.error('Error loading timetable:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('view') === 'exams') setView('exams');
  }, [searchParams]);

  const handleRefresh = useCallback(async () => {
    await loadData();
    setExamRefreshKey(k => k + 1);
  }, []);

  const {
    isRefreshing,
    pullDistance,
    containerRef,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  } = usePullToRefresh({ onRefresh: handleRefresh });

  const resetForm = () => {
    setFormData({
      title: '',
      day_of_week: 1,
      start_time: '09:00',
      end_time: '10:00',
      venue: '',
      color: COLORS[0],
      is_recurring: true,
      notes: '',
    });
    setEditingEntry(null);
  };

  const openEditDialog = (entry: TimetableEntry) => {
    setEditingEntry(entry);
    setFormData({
      course_id: entry.course_id,
      title: entry.title,
      day_of_week: entry.day_of_week,
      start_time: entry.start_time.slice(0, 5),
      end_time: entry.end_time.slice(0, 5),
      venue: entry.venue || '',
      color: entry.color,
      is_recurring: entry.is_recurring,
      notes: entry.notes || '',
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      toast.error('Please enter a title');
      return;
    }

    if (formData.start_time >= formData.end_time) {
      toast.error('End time must be after start time');
      return;
    }

    const result = await TimetableService.saveTimetableEntry(formData, editingEntry?.id);
    
    if (result) {
      toast.success(editingEntry ? 'Class updated!' : 'Class added!');
      await loadData();
      setDialogOpen(false);
      resetForm();
    } else {
      toast.error('Failed to save class');
    }
  };

  const handleDelete = async (id: string) => {
    if (await TimetableService.deleteTimetableEntry(id)) {
      toast.success('Class deleted');
      setEntries(entries.filter(e => e.id !== id));
    } else {
      toast.error('Failed to delete class');
    }
  };

  const handleCourseSelect = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    if (course) {
      setFormData(prev => ({
        ...prev,
        course_id: courseId,
        title: `${course.code} - ${course.name}`,
        color: course.color || prev.color,
        venue: course.venue || prev.venue,
      }));
    }
  };

  const toggleCourseSelection = (courseId: string) => {
    if (selectedCourses.includes(courseId)) {
      setSelectedCourses(prev => prev.filter(id => id !== courseId));
      setImportSchedules(prev => {
        const updated = { ...prev };
        delete updated[courseId];
        return updated;
      });
    } else {
      setSelectedCourses(prev => [...prev, courseId]);
      setImportSchedules(prev => ({
        ...prev,
        [courseId]: [{ id: crypto.randomUUID(), day: 1, start: '09:00', end: '10:00', label: 'Lecture' }]
      }));
    }
  };

  const addSessionToCourse = (courseId: string) => {
    setImportSchedules(prev => ({
      ...prev,
      [courseId]: [...(prev[courseId] || []), { id: crypto.randomUUID(), day: 1, start: '14:00', end: '15:00', label: 'Lab' }]
    }));
  };

  const removeSessionFromCourse = (courseId: string, sessionId: string) => {
    setImportSchedules(prev => ({
      ...prev,
      [courseId]: prev[courseId].filter(s => s.id !== sessionId)
    }));
  };

  const updateImportSchedule = (courseId: string, sessionId: string, field: 'day' | 'start' | 'end' | 'label', value: string | number) => {
    setImportSchedules(prev => ({
      ...prev,
      [courseId]: prev[courseId].map(s => s.id === sessionId ? { ...s, [field]: value } : s)
    }));
  };

  const handleImportCourses = async () => {
    if (selectedCourses.length === 0) {
      toast.error('Please select at least one course');
      return;
    }

    let successCount = 0;
    for (const courseId of selectedCourses) {
      const course = courses.find(c => c.id === courseId);
      const sessions = importSchedules[courseId];
      
      if (course && sessions) {
        for (const session of sessions) {
          const entry: TimetableEntryInput = {
            course_id: courseId,
            title: session.label ? `${course.code} - ${session.label}` : `${course.code} - ${course.name}`,
            day_of_week: session.day,
            start_time: session.start,
            end_time: session.end,
            venue: course.venue || '',
            color: course.color || COLORS[0],
            is_recurring: true,
          };

          const result = await TimetableService.saveTimetableEntry(entry);
          if (result) successCount++;
        }
      }
    }

    if (successCount > 0) {
      toast.success(`Imported ${successCount} class${successCount > 1 ? 'es' : ''} to timetable`);
      await loadData();
      setImportDialogOpen(false);
      setSelectedCourses([]);
      setImportSchedules({});
    } else {
      toast.error('Failed to import courses');
    }
  };

  const getEntryStyle = (entry: TimetableEntry) => {
    const startHour = parseInt(entry.start_time.split(':')[0]);
    const startMinute = parseInt(entry.start_time.split(':')[1]);
    const endHour = parseInt(entry.end_time.split(':')[0]);
    const endMinute = parseInt(entry.end_time.split(':')[1]);
    
    // Use 44px for mobile, 56px for desktop (controlled by CSS, this uses desktop value)
    const rowHeight = 44;
    const top = ((startHour - 6) * 60 + startMinute) * (rowHeight / 60);
    const height = ((endHour - startHour) * 60 + (endMinute - startMinute)) * (rowHeight / 60);
    
    return {
      top: `${top}px`,
      height: `${Math.max(height, 22)}px`,
      backgroundColor: entry.color,
    };
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
  
  // Calculate stats
  const todayClasses = entries.filter(e => e.day_of_week === new Date().getDay());
  const totalWeeklyHours = entries.reduce((acc, entry) => {
    const start = parseInt(entry.start_time.split(':')[0]) + parseInt(entry.start_time.split(':')[1]) / 60;
    const end = parseInt(entry.end_time.split(':')[0]) + parseInt(entry.end_time.split(':')[1]) / 60;
    return acc + (end - start);
  }, 0);

  return (
    <div 
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative h-full overflow-auto"
    >
      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} />
      <div className="space-y-6 md:space-y-8 animate-fade-in" style={{ transform: `translateY(${pullDistance}px)` }}>
        {/* View switcher: Weekly Classes | Exam Schedule */}
        <div
          role="tablist"
          aria-label="Timetable view"
          className="glass-strong grid grid-cols-2 gap-1 rounded-xl border border-border/50 p-1 sm:inline-grid sm:w-auto sm:min-w-[22rem]"
        >
          {([
            { id: 'weekly', label: 'Weekly Classes', icon: CalendarDays },
            { id: 'exams', label: 'Exam Schedule', icon: ClipboardList },
          ] as const).map(tab => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`timetable-tab-${tab.id}`}
                aria-selected={active}
                aria-controls={`timetable-panel-${tab.id}`}
                onClick={() => setView(tab.id)}
                className={cn(
                  'relative flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="timetable-view-pill"
                    className="absolute inset-0 rounded-lg bg-primary shadow-md"
                    transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <tab.icon className="relative h-4 w-4" aria-hidden="true" />
                <span className="relative">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {view === 'weekly' ? (
            <motion.div
              key="weekly"
              role="tabpanel"
              id="timetable-panel-weekly"
              aria-labelledby="timetable-tab-weekly"
              className="space-y-6 md:space-y-8"
              initial={reduceMotion ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
            >
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-xl md:rounded-2xl bg-gradient-to-br from-primary/10 via-accent/5 to-background border border-border/50 p-4 md:p-8">
          <div className="absolute inset-0 bg-grid-pattern opacity-5" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
          <div className="space-y-1 md:space-y-2">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="p-2 md:p-3 rounded-lg md:rounded-xl bg-primary/10 text-primary">
                <CalendarDays className="h-5 w-5 md:h-6 md:w-6" />
              </div>
              <div>
                <h1 className="text-xl md:text-3xl font-bold tracking-tight">Weekly Timetable</h1>
                <p className="text-sm md:text-base text-muted-foreground">Plan and manage your class schedule</p>
              </div>
            </div>
          </div>
          
          {/* Quick Stats */}
          <div className="flex gap-3 md:gap-4">
            <div className="flex-1 md:flex-none flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-3 rounded-lg md:rounded-xl bg-background/80 backdrop-blur border border-border/50">
              <div className="p-1.5 md:p-2 rounded-md md:rounded-lg bg-primary/10">
                <BookOpen className="h-3.5 w-3.5 md:h-4 md:w-4 text-primary" />
              </div>
              <div>
                <p className="text-lg md:text-2xl font-bold">{todayClasses.length}</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">Today</p>
              </div>
            </div>
            <div className="flex-1 md:flex-none flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-3 rounded-lg md:rounded-xl bg-background/80 backdrop-blur border border-border/50">
              <div className="p-1.5 md:p-2 rounded-md md:rounded-lg bg-accent/10">
                <Clock className="h-3.5 w-3.5 md:h-4 md:w-4 text-accent" />
              </div>
              <div>
                <p className="text-lg md:text-2xl font-bold">{totalWeeklyHours.toFixed(1)}h</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">Weekly</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        {/* Week Navigation */}
        <div className="flex items-center gap-1 md:gap-2 p-1 rounded-lg md:rounded-xl bg-muted/50 border border-border/50 w-full md:w-auto justify-between md:justify-start">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 md:h-9 md:w-9 rounded-md md:rounded-lg"
            onClick={() => setCurrentWeekStart(addDays(currentWeekStart, -7))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="px-2 md:px-4 py-1 md:py-2 flex-1 md:flex-none md:min-w-[200px] text-center">
            <p className="font-semibold text-sm md:text-base">
              {format(currentWeekStart, 'MMM d')} - {format(addDays(currentWeekStart, 6), 'MMM d')}
            </p>
            <p className="text-[10px] md:text-xs text-muted-foreground">{format(currentWeekStart, 'yyyy')}</p>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 md:h-9 md:w-9 rounded-md md:rounded-lg"
            onClick={() => setCurrentWeekStart(addDays(currentWeekStart, 7))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="ml-1 md:ml-2 h-8 md:h-9 text-xs md:text-sm"
            onClick={() => setCurrentWeekStart(startOfWeek(new Date()))}
          >
            Today
          </Button>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          {courses.length > 0 && (
            <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex-1 md:flex-none text-xs md:text-sm">
                  <Download className="mr-1.5 md:mr-2 h-3.5 w-3.5 md:h-4 md:w-4" />
                  <span className="hidden sm:inline">Import from Courses</span>
                  <span className="sm:hidden">Import</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Import Courses to Timetable</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <p className="text-sm text-muted-foreground">
                    Select courses and set their schedule to add them to your timetable.
                  </p>
                  
                  <div className="space-y-3">
                    {courses.map(course => {
                      const isSelected = selectedCourses.includes(course.id);
                      const schedule = importSchedules[course.id];
                      
                      return (
                        <div
                          key={course.id}
                          className={cn(
                            "border rounded-lg p-4 transition-colors",
                            isSelected ? "border-primary bg-primary/5" : "border-border"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleCourseSelection(course.id)}
                            />
                            <div className="flex-1 space-y-3">
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: course.color }}
                                />
                                <span className="font-medium">{course.code}</span>
                                <span className="text-sm text-muted-foreground">{course.name}</span>
                              </div>
                              
                              {isSelected && schedule && schedule.length > 0 && (
                                <div className="space-y-3 pt-2">
                                  {schedule.map((session, idx) => (
                                    <div key={session.id} className="space-y-2 p-3 bg-muted/50 rounded-md">
                                      <div className="flex items-center justify-between">
                                        <Input
                                          value={session.label}
                                          onChange={(e) => updateImportSchedule(course.id, session.id, 'label', e.target.value)}
                                          placeholder="Session label (e.g., Lecture, Lab)"
                                          className="h-7 text-xs flex-1 mr-2"
                                        />
                                        {schedule.length > 1 && (
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 text-destructive"
                                            onClick={() => removeSessionFromCourse(course.id, session.id)}
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        )}
                                      </div>
                                      <div className="grid grid-cols-3 gap-2">
                                        <div>
                                          <Label className="text-xs">Day</Label>
                                          <Select
                                            value={session.day.toString()}
                                            onValueChange={(v) => updateImportSchedule(course.id, session.id, 'day', parseInt(v))}
                                          >
                                            <SelectTrigger className="h-8">
                                              <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                              {DAYS.map((day, i) => (
                                                <SelectItem key={i} value={i.toString()}>{day}</SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        </div>
                                        <div>
                                          <Label className="text-xs">Start</Label>
                                          <Input
                                            type="time"
                                            className="h-8"
                                            value={session.start}
                                            onChange={(e) => updateImportSchedule(course.id, session.id, 'start', e.target.value)}
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">End</Label>
                                          <Input
                                            type="time"
                                            className="h-8"
                                            value={session.end}
                                            onChange={(e) => updateImportSchedule(course.id, session.id, 'end', e.target.value)}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full h-7 text-xs"
                                    onClick={() => addSessionToCourse(course.id)}
                                  >
                                    <Plus className="h-3 w-3 mr-1" />
                                    Add Another Session
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <Button
                    onClick={handleImportCourses}
                    className="w-full"
                    disabled={selectedCourses.length === 0}
                  >
                    <Check className="mr-2 h-4 w-4" />
                    Import {selectedCourses.length} Course{selectedCourses.length !== 1 ? 's' : ''}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button size="sm" className="flex-1 md:flex-none text-xs md:text-sm">
                <Plus className="mr-1.5 md:mr-2 h-3.5 w-3.5 md:h-4 md:w-4" />
                <span className="hidden sm:inline">Add Class</span>
                <span className="sm:hidden">Add</span>
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingEntry ? 'Edit Class' : 'Add New Class'}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              {courses.length > 0 && (
                <div className="space-y-2">
                  <Label>Link to Course (Optional)</Label>
                  <Select onValueChange={handleCourseSelect} value={formData.course_id}>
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
              )}
              
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., CS101 Lecture"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Day</Label>
                <Select
                  value={formData.day_of_week.toString()}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, day_of_week: parseInt(v) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS.map((day, i) => (
                      <SelectItem key={i} value={i.toString()}>{day}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Time</Label>
                  <Input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Venue</Label>
                <Input
                  value={formData.venue}
                  onChange={(e) => setFormData(prev => ({ ...prev, venue: e.target.value }))}
                  placeholder="e.g., Room 101"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(color => (
                    <button
                      key={color}
                      className={cn(
                        "w-8 h-8 rounded-full transition-transform",
                        formData.color === color && "ring-2 ring-offset-2 ring-primary scale-110"
                      )}
                      style={{ backgroundColor: color }}
                      onClick={() => setFormData(prev => ({ ...prev, color }))}
                    />
                  ))}
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <Label>Recurring Weekly</Label>
                <Switch
                  checked={formData.is_recurring}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_recurring: checked }))}
                />
              </div>
              
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes..."
                  rows={2}
                />
              </div>
              
              <Button onClick={handleSubmit} className="w-full">
                {editingEntry ? 'Update Class' : 'Add Class'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Timetable Grid - Horizontal scroll on mobile */}
      <Card className="overflow-hidden border-border/50 shadow-lg">
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Day Headers */}
            <div className="grid grid-cols-8 bg-muted/30 border-b border-border">
              <div className="p-2 md:p-3 text-center text-sm font-medium text-muted-foreground border-r border-border/50">
                <Clock className="h-4 w-4 mx-auto" />
              </div>
              {weekDays.map((date, i) => (
                <div
                  key={i}
                  className={cn(
                    "p-2 md:p-3 text-center border-r border-border/50 last:border-r-0 transition-colors",
                    isToday(date) && "bg-primary/10"
                  )}
                >
                  <p className={cn(
                    "text-[10px] md:text-xs font-medium uppercase tracking-wider",
                    isToday(date) ? "text-primary" : "text-muted-foreground"
                  )}>{DAYS[i]}</p>
                  <p className={cn(
                    "text-base md:text-lg font-bold mt-0.5 md:mt-1",
                    isToday(date) ? "text-primary" : "text-foreground"
                  )}>
                    {format(date, 'd')}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-8 relative" style={{ minHeight: '700px' }}>
              {/* Time column */}
              <div className="border-r border-border/50 bg-muted/10">
                {TIME_SLOTS.map((time, i) => (
                  <div key={time} className="h-[44px] md:h-[56px] border-b border-border/30 px-1 md:px-2 flex items-start pt-1">
                    <span className="text-[10px] md:text-xs font-medium text-muted-foreground">{time}</span>
                  </div>
                ))}
              </div>

              {/* Day columns */}
              {DAYS.map((_, dayIndex) => {
                const dayDate = weekDays[dayIndex];
                const isCurrentDay = isToday(dayDate);
                
                return (
                  <div 
                    key={dayIndex} 
                    className={cn(
                      "relative border-r border-border/30 last:border-r-0",
                      isCurrentDay && "bg-primary/[0.02]"
                    )}
                  >
                    {TIME_SLOTS.map((_, i) => (
                      <div 
                        key={i} 
                        className={cn(
                          "h-[44px] md:h-[56px] border-b border-border/30",
                          i % 2 === 0 && "bg-muted/5"
                        )} 
                      />
                    ))}
                    
                    {/* Entries for this day */}
                    {TimetableService.getEntriesForDay(entries, dayIndex).map(entry => (
                      <div
                        key={entry.id}
                        className="absolute left-0.5 right-0.5 md:left-1 md:right-1 rounded-md md:rounded-lg p-1 md:p-2 text-white cursor-pointer overflow-hidden group shadow-md hover:shadow-lg transition-all hover:scale-[1.02] hover:z-10"
                        style={{
                          ...getEntryStyle(entry),
                          boxShadow: `0 2px 8px ${entry.color}40`,
                        }}
                        onClick={() => openEditDialog(entry)}
                      >
                        <div className="flex items-start justify-between h-full">
                          <div className="flex-1 min-w-0">
                            <p className="text-[9px] md:text-xs font-bold truncate drop-shadow-sm">{entry.title}</p>
                            <div className="hidden md:flex items-center gap-1 text-[10px] opacity-90 mt-0.5">
                              <Clock className="h-2.5 w-2.5" />
                              {entry.start_time.slice(0, 5)} - {entry.end_time.slice(0, 5)}
                            </div>
                            {entry.venue && (
                              <div className="hidden md:flex items-center gap-1 text-[10px] opacity-80 mt-0.5">
                                <MapPin className="h-2.5 w-2.5" />
                                <span className="truncate">{entry.venue}</span>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(entry.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/20 rounded-md"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Quick List View */}
      {entries.length > 0 && (
        <Card className="p-4 md:p-6 border-border/50">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="p-1.5 md:p-2 rounded-lg bg-accent/10">
                <GraduationCap className="h-4 w-4 md:h-5 md:w-5 text-accent" />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-bold">All Classes</h2>
                <p className="text-xs md:text-sm text-muted-foreground">{entries.length} classes scheduled</p>
              </div>
            </div>
          </div>
          <div className="grid gap-2 md:gap-3 md:grid-cols-2 lg:grid-cols-3">
            {entries.map(entry => (
              <div
                key={entry.id}
                className="group flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-lg md:rounded-xl border border-border/50 bg-card hover:bg-muted/30 hover:border-border transition-all cursor-pointer active:scale-[0.98] md:hover:shadow-md"
                onClick={() => openEditDialog(entry)}
              >
                <div
                  className="w-1 md:w-1.5 h-12 md:h-14 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm md:text-base truncate">{entry.title}</p>
                  <div className="flex items-center gap-1.5 md:gap-2 mt-0.5 md:mt-1 flex-wrap">
                    <Badge variant="secondary" className="text-[10px] md:text-xs font-normal px-1.5 md:px-2">
                      {DAYS_FULL[entry.day_of_week]}
                    </Badge>
                    <span className="text-[10px] md:text-xs text-muted-foreground">
                      {entry.start_time.slice(0, 5)} - {entry.end_time.slice(0, 5)}
                    </span>
                  </div>
                  {entry.venue && (
                    <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5 md:mt-1 flex items-center gap-1">
                      <MapPin className="h-2.5 w-2.5 md:h-3 md:w-3" />
                      <span className="truncate">{entry.venue}</span>
                    </p>
                  )}
                </div>
                <div className="flex gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-7 w-7 md:h-8 md:w-8 rounded-lg">
                    <Edit className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 md:h-8 md:w-8 rounded-lg text-destructive hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(entry.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Empty State */}
      {!loading && entries.length === 0 && (
        <Card className="p-8 md:p-12 text-center border-dashed border-2 bg-muted/10">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-4 md:mb-6">
            <CalendarDays className="h-8 w-8 md:h-10 md:w-10 text-primary" />
          </div>
          <h3 className="text-lg md:text-xl font-bold mb-2">No classes scheduled yet</h3>
          <p className="text-sm md:text-base text-muted-foreground mb-4 md:mb-6 max-w-md mx-auto">
            Start building your weekly timetable by adding your first class or importing from your courses.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 md:gap-3 justify-center">
            <Button onClick={() => setDialogOpen(true)} size="default" className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Add Class
            </Button>
            {courses.length > 0 && (
              <Button variant="outline" size="default" className="w-full sm:w-auto" onClick={() => setImportDialogOpen(true)}>
                <Download className="mr-2 h-4 w-4" />
                Import from Courses
              </Button>
            )}
          </div>
        </Card>
      )}
            </motion.div>
          ) : (
            <motion.div
              key="exams"
              role="tabpanel"
              id="timetable-panel-exams"
              aria-labelledby="timetable-tab-exams"
              initial={reduceMotion ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: 16 }}
              transition={{ duration: 0.2 }}
            >
              <ExamSchedule courses={courses} refreshKey={examRefreshKey} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
