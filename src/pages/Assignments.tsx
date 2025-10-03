import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Plus, Filter } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getAssignments, getCourses } from '@/lib/storage';
import { Assignment, AssignmentStatus } from '@/types';

export default function Assignments() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCourse, setFilterCourse] = useState<string>('all');

  useEffect(() => {
    setAssignments(getAssignments());
    setCourses(getCourses());
  }, []);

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
        
        <Button size="lg" className="gap-2">
          <Plus size={20} />
          Add Assignment
        </Button>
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
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                    <Button variant="outline" size="sm">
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
