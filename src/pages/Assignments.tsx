import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Plus, Filter, Edit2, Trash2, Clock, CalendarDays, AlertTriangle, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Assignment, AssignmentStatus, Priority } from '@/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { DataService } from '@/services/dataService';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '@/components/PullToRefresh';
import { cn } from '@/lib/utils';

export default function Assignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [assignmentsData, coursesData] = await Promise.all([
        DataService.getAssignments(),
        DataService.getCourses()
      ]);
      setAssignments(assignmentsData);
      setCourses(coursesData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [user, loadData]);

  const {
    isRefreshing,
    pullDistance,
    containerRef,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  } = usePullToRefresh({ onRefresh: loadData });

  const getStatusColor = (status: AssignmentStatus) => {
    switch (status) {
      case 'graded': return 'bg-success text-success-foreground';
      case 'submitted': return 'bg-primary text-primary-foreground';
      case 'in_progress': return 'bg-warning text-warning-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusIcon = (status: AssignmentStatus) => {
    switch (status) {
      case 'graded': return <CheckCircle2 size={14} />;
      case 'submitted': return <CheckCircle2 size={14} />;
      case 'in_progress': return <Loader2 size={14} className="animate-spin" />;
      default: return <Circle size={14} />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-destructive text-destructive-foreground';
      case 'high': return 'bg-warning text-warning-foreground';
      case 'medium': return 'bg-primary text-primary-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const filteredAssignments = assignments
    .filter(a => filterStatus === 'all' || a.status === filterStatus)
    .filter(a => filterCourse === 'all' || a.courseId === filterCourse)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const newAssignment: Assignment = {
      id: editingAssignment?.id || crypto.randomUUID(),
      title: formData.get('title') as string,
      courseId: formData.get('courseId') as string,
      dueDate: new Date(formData.get('dueDate') as string),
      priority: formData.get('priority') as Priority,
      status: (formData.get('status') as AssignmentStatus) || 'not_started',
      estimatedHours: parseFloat(formData.get('estimatedHours') as string) || undefined,
      description: formData.get('description') as string || undefined,
      weight: parseFloat(formData.get('weight') as string) || undefined,
    };

    try {
      await DataService.saveAssignment(newAssignment);
      if (editingAssignment) {
        setAssignments(assignments.map(a => a.id === editingAssignment.id ? newAssignment : a));
        toast.success('Assignment updated!');
      } else {
        setAssignments([...assignments, newAssignment]);
        toast.success('Assignment created!');
      }
      setIsDialogOpen(false);
      setEditingAssignment(null);
    } catch (error) {
      console.error('Error saving assignment:', error);
      toast.error('Failed to save assignment');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await DataService.deleteAssignment(id);
      setAssignments(assignments.filter(a => a.id !== id));
      toast.success('Assignment deleted');
    } catch (error) {
      console.error('Error deleting assignment:', error);
      toast.error('Failed to delete assignment');
    }
  };

  const openEditDialog = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setIsDialogOpen(true);
  };

  return (
    <div 
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative h-full overflow-auto"
    >
      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} />
      <div 
        className="space-y-4 md:space-y-6 animate-fade-in" 
        style={{ transform: `translateY(${pullDistance}px)` }}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2">Assignments</h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Track and manage your assignments
            </p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) setEditingAssignment(null);
          }}>
            <DialogTrigger asChild>
              <Button size="default" className="gap-2 w-full sm:w-auto press-effect">
                <Plus size={18} />
                Add Assignment
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingAssignment ? 'Edit Assignment' : 'Add New Assignment'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="title">Assignment Title *</Label>
                  <Input
                    id="title"
                    name="title"
                    defaultValue={editingAssignment?.title}
                    required
                    placeholder="e.g., Math Problem Set 3"
                    className="h-11"
                  />
                </div>

                <div>
                  <Label htmlFor="courseId">Course *</Label>
                  <Select name="courseId" defaultValue={editingAssignment?.courseId} required>
                    <SelectTrigger className="h-11">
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

                <div>
                  <Label htmlFor="dueDate">Due Date *</Label>
                  <Input
                    id="dueDate"
                    name="dueDate"
                    type="datetime-local"
                    defaultValue={editingAssignment ? format(new Date(editingAssignment.dueDate), "yyyy-MM-dd'T'HH:mm") : ''}
                    required
                    className="h-11"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="priority">Priority *</Label>
                    <Select name="priority" defaultValue={editingAssignment?.priority || 'medium'} required>
                      <SelectTrigger className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="status">Status *</Label>
                    <Select name="status" defaultValue={editingAssignment?.status || 'not_started'} required>
                      <SelectTrigger className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_started">Not Started</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="submitted">Submitted</SelectItem>
                        <SelectItem value="graded">Graded</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="estimatedHours">Est. Hours</Label>
                    <Input
                      id="estimatedHours"
                      name="estimatedHours"
                      type="number"
                      step="0.5"
                      min="0"
                      defaultValue={editingAssignment?.estimatedHours}
                      placeholder="e.g., 3.5"
                      className="h-11"
                    />
                  </div>

                  <div>
                    <Label htmlFor="weight">Weight (%)</Label>
                    <Input
                      id="weight"
                      name="weight"
                      type="number"
                      min="0"
                      max="100"
                      defaultValue={editingAssignment?.weight}
                      placeholder="e.g., 15"
                      className="h-11"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    defaultValue={editingAssignment?.description}
                    placeholder="Assignment details..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1 h-11 press-effect">
                    {editingAssignment ? 'Update' : 'Create'} Assignment
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="h-11 press-effect">
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters - Horizontal scroll on mobile */}
        <Card className="p-3 md:p-4">
          <div className="flex items-center gap-2 md:gap-4 overflow-x-auto scrollbar-hide pb-1">
            <Filter size={18} className="text-muted-foreground flex-shrink-0" />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[140px] md:w-[180px] h-10 flex-shrink-0">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="not_started">Not Started</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="graded">Graded</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterCourse} onValueChange={setFilterCourse}>
              <SelectTrigger className="w-[140px] md:w-[180px] h-10 flex-shrink-0">
                <SelectValue placeholder="Course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Courses</SelectItem>
                {courses.map(course => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Assignments List */}
        {filteredAssignments.length === 0 ? (
          <Card className="p-8 md:p-12 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <CalendarDays className="w-8 h-8 md:w-10 md:h-10 text-primary" />
            </div>
            <h3 className="text-lg md:text-xl font-semibold mb-2">No assignments found</h3>
            <p className="text-sm md:text-base text-muted-foreground mb-4">
              {filterStatus !== 'all' || filterCourse !== 'all' 
                ? 'Try adjusting your filters'
                : 'Add your first assignment to get started'
              }
            </p>
            {filterStatus === 'all' && filterCourse === 'all' && (
              <Button className="press-effect" onClick={() => setIsDialogOpen(true)}>
                <Plus size={18} className="mr-2" />
                Add Assignment
              </Button>
            )}
          </Card>
        ) : (
          <div className="space-y-3 md:space-y-4">
            {filteredAssignments.map((assignment) => {
              const course = courses.find(c => c.id === assignment.courseId);
              const daysUntil = Math.ceil(
                (new Date(assignment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
              );
              const isOverdue = daysUntil < 0 && assignment.status !== 'graded';

              return (
                <Card 
                  key={assignment.id} 
                  className={cn(
                    "p-4 md:p-6 transition-all duration-300 press-effect",
                    isOverdue && "border-destructive/50 bg-destructive/5"
                  )}
                >
                  <div className="flex flex-col md:flex-row md:items-start gap-3 md:gap-4">
                    <div className="flex-1 min-w-0">
                      {/* Title and badges */}
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="text-base md:text-lg font-semibold truncate">{assignment.title}</h3>
                        <div className="flex gap-1.5 flex-wrap">
                          <Badge className={cn("text-xs gap-1", getPriorityColor(assignment.priority))}>
                            {assignment.priority}
                          </Badge>
                          <Badge className={cn("text-xs gap-1", getStatusColor(assignment.status))}>
                            {getStatusIcon(assignment.status)}
                            <span className="hidden sm:inline">{assignment.status.replace('_', ' ')}</span>
                          </Badge>
                        </div>
                      </div>

                      {/* Course */}
                      {course && (
                        <div className="flex items-center gap-2 mb-2">
                          <div
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: course.color }}
                          />
                          <span className="text-sm font-medium text-muted-foreground truncate">
                            {course.code} - {course.name}
                          </span>
                        </div>
                      )}

                      {/* Description */}
                      {assignment.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{assignment.description}</p>
                      )}

                      {/* Meta info */}
                      <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <CalendarDays size={14} />
                          {format(new Date(assignment.dueDate), 'MMM d, HH:mm')}
                        </span>
                        {isOverdue ? (
                          <span className="flex items-center gap-1 text-destructive font-medium">
                            <AlertTriangle size={14} />
                            Overdue by {Math.abs(daysUntil)} days
                          </span>
                        ) : assignment.status !== 'graded' && (
                          <span className={cn(
                            "flex items-center gap-1",
                            daysUntil <= 2 && "text-warning font-medium"
                          )}>
                            <Clock size={14} />
                            {daysUntil === 0 ? 'Due today' : `${daysUntil} days left`}
                          </span>
                        )}
                        {assignment.estimatedHours && (
                          <span className="flex items-center gap-1">
                            <Clock size={14} />
                            {assignment.estimatedHours}h est.
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 mt-2 md:mt-0 md:flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 md:flex-none h-9 press-effect"
                        onClick={() => openEditDialog(assignment)}
                      >
                        <Edit2 size={14} className="mr-1.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 w-9 p-0 press-effect text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(assignment.id)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
