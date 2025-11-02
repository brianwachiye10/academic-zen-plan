import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Plus, Filter, Edit2, Trash2 } from 'lucide-react';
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

export default function Assignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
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
    };
    loadData();
  }, [user]);

  const getStatusColor = (status: AssignmentStatus) => {
    switch (status) {
      case 'graded': return 'bg-success text-success-foreground';
      case 'submitted': return 'bg-primary text-primary-foreground';
      case 'in_progress': return 'bg-warning text-warning-foreground';
      default: return 'bg-muted text-muted-foreground';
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
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Assignments</h1>
          <p className="text-muted-foreground">
            Track and manage your assignments
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingAssignment(null);
        }}>
          <DialogTrigger asChild>
            <Button size="lg" className="gap-2">
              <Plus size={20} />
              Add Assignment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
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
                />
              </div>

              <div>
                <Label htmlFor="courseId">Course *</Label>
                <Select name="courseId" defaultValue={editingAssignment?.courseId} required>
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

              <div>
                <Label htmlFor="dueDate">Due Date *</Label>
                <Input
                  id="dueDate"
                  name="dueDate"
                  type="datetime-local"
                  defaultValue={editingAssignment ? format(new Date(editingAssignment.dueDate), "yyyy-MM-dd'T'HH:mm") : ''}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priority">Priority *</Label>
                  <Select name="priority" defaultValue={editingAssignment?.priority || 'medium'} required>
                    <SelectTrigger>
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
                    <SelectTrigger>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="estimatedHours">Estimated Hours</Label>
                  <Input
                    id="estimatedHours"
                    name="estimatedHours"
                    type="number"
                    step="0.5"
                    min="0"
                    defaultValue={editingAssignment?.estimatedHours}
                    placeholder="e.g., 3.5"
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
                <Button type="submit" className="flex-1">
                  {editingAssignment ? 'Update' : 'Create'} Assignment
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <Filter size={20} className="text-muted-foreground" />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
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
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by course" />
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
        <Card className="p-12 text-center">
          <h3 className="text-xl font-semibold mb-2">No assignments found</h3>
          <p className="text-muted-foreground mb-4">
            {filterStatus !== 'all' || filterCourse !== 'all' 
              ? 'Try adjusting your filters'
              : 'Add your first assignment to get started'
            }
          </p>
          {filterStatus === 'all' && filterCourse === 'all' && (
            <Button>
              <Plus size={20} className="mr-2" />
              Add Assignment
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredAssignments.map((assignment) => {
            const course = courses.find(c => c.id === assignment.courseId);
            const daysUntil = Math.ceil(
              (new Date(assignment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
            );
            const isOverdue = daysUntil < 0 && assignment.status !== 'graded';

            return (
              <Card key={assignment.id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold">{assignment.title}</h3>
                      <Badge className={getPriorityColor(assignment.priority)}>
                        {assignment.priority}
                      </Badge>
                      <Badge className={getStatusColor(assignment.status)}>
                        {assignment.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    {course && (
                      <div className="flex items-center gap-2 mb-3">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: course.color }}
                        />
                        <span className="text-sm font-medium">{course.code} - {course.name}</span>
                      </div>
                    )}

                    {assignment.description && (
                      <p className="text-muted-foreground mb-3">{assignment.description}</p>
                    )}

                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>
                        📅 Due: {format(new Date(assignment.dueDate), 'MMM d, yyyy HH:mm')}
                      </span>
                      {isOverdue ? (
                        <span className="text-destructive font-medium">
                          Overdue by {Math.abs(daysUntil)} days
                        </span>
                      ) : assignment.status !== 'graded' && (
                        <span className={daysUntil <= 2 ? 'text-warning font-medium' : ''}>
                          {daysUntil === 0 ? 'Due today' : `${daysUntil} days left`}
                        </span>
                      )}
                      {assignment.estimatedHours && (
                        <span>⏱️ Est. {assignment.estimatedHours}h</span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(assignment)}
                    >
                      <Edit2 size={14} className="mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(assignment.id)}
                    >
                      <Trash2 size={14} className="mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
