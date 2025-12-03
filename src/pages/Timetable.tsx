import { useState, useEffect } from 'react';
import { format, addDays, startOfWeek, isToday } from 'date-fns';
import { Plus, Clock, MapPin, Edit, Trash2, ChevronLeft, ChevronRight, Download, Check } from 'lucide-react';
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
import { TimetableService, TimetableEntry, TimetableEntryInput } from '@/services/timetableService';
import { DataService } from '@/services/dataService';
import { Course } from '@/types';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = Array.from({ length: 16 }, (_, i) => `${(6 + i).toString().padStart(2, '0')}:00`);
const COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
];

export default function Timetable() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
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
    
    const top = ((startHour - 6) * 60 + startMinute) * (60 / 60);
    const height = ((endHour - startHour) * 60 + (endMinute - startMinute)) * (60 / 60);
    
    return {
      top: `${top}px`,
      height: `${Math.max(height, 30)}px`,
      backgroundColor: entry.color,
    };
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Timetable</h1>
          <p className="text-muted-foreground">Manage your weekly class schedule</p>
        </div>
        
        <div className="flex gap-2">
          {courses.length > 0 && (
            <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Import from Courses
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
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Class
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-md">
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

      {/* Week Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" onClick={() => setCurrentWeekStart(addDays(currentWeekStart, -7))}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-medium">
          {format(currentWeekStart, 'MMM d')} - {format(addDays(currentWeekStart, 6), 'MMM d, yyyy')}
        </span>
        <Button variant="outline" size="icon" onClick={() => setCurrentWeekStart(addDays(currentWeekStart, 7))}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Timetable Grid */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-8 border-b border-border">
          <div className="p-2 text-center text-sm font-medium text-muted-foreground border-r border-border">
            Time
          </div>
          {weekDays.map((date, i) => (
            <div
              key={i}
              className={cn(
                "p-2 text-center border-r border-border last:border-r-0",
                isToday(date) && "bg-primary/10"
              )}
            >
              <p className="text-sm font-medium">{DAYS[i]}</p>
              <p className={cn(
                "text-xs",
                isToday(date) ? "text-primary font-semibold" : "text-muted-foreground"
              )}>
                {format(date, 'MMM d')}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-8 relative" style={{ minHeight: '960px' }}>
          {/* Time column */}
          <div className="border-r border-border">
            {TIME_SLOTS.map((time, i) => (
              <div key={time} className="h-[60px] border-b border-border px-2 py-1">
                <span className="text-xs text-muted-foreground">{time}</span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {DAYS.map((_, dayIndex) => (
            <div key={dayIndex} className="relative border-r border-border last:border-r-0">
              {TIME_SLOTS.map((_, i) => (
                <div key={i} className="h-[60px] border-b border-border" />
              ))}
              
              {/* Entries for this day */}
              {TimetableService.getEntriesForDay(entries, dayIndex).map(entry => (
                <div
                  key={entry.id}
                  className="absolute left-1 right-1 rounded-md p-2 text-white cursor-pointer overflow-hidden group"
                  style={getEntryStyle(entry)}
                  onClick={() => openEditDialog(entry)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{entry.title}</p>
                      <div className="flex items-center gap-1 text-xs opacity-90">
                        <Clock className="h-3 w-3" />
                        {entry.start_time.slice(0, 5)} - {entry.end_time.slice(0, 5)}
                      </div>
                      {entry.venue && (
                        <div className="flex items-center gap-1 text-xs opacity-90">
                          <MapPin className="h-3 w-3" />
                          {entry.venue}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(entry.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/20 rounded"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>

      {/* Quick List View */}
      {entries.length > 0 && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">All Classes</h2>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {entries.map(entry => (
              <div
                key={entry.id}
                className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors cursor-pointer"
                onClick={() => openEditDialog(entry)}
              >
                <div
                  className="w-3 h-12 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{entry.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {DAYS[entry.day_of_week]} • {entry.start_time.slice(0, 5)} - {entry.end_time.slice(0, 5)}
                  </p>
                  {entry.venue && (
                    <p className="text-xs text-muted-foreground">{entry.venue}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(entry.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Empty State */}
      {!loading && entries.length === 0 && (
        <Card className="p-12 text-center">
          <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No classes scheduled</h3>
          <p className="text-muted-foreground mb-4">
            Add your class schedule to keep track of your weekly timetable
          </p>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Your First Class
          </Button>
        </Card>
      )}
    </div>
  );
}
