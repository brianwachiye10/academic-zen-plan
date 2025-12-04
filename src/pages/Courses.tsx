import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, BookOpen, GraduationCap, MapPin, User as UserIcon, Mail } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Course } from '@/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { DataService } from '@/services/dataService';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '@/components/PullToRefresh';
import { cn } from '@/lib/utils';

const courseColors = [
  '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#06B6D4', '#6366F1', '#EF4444'
];

export default function Courses() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    instructor: '',
    instructorEmail: '',
    creditHours: 3,
    venue: '',
    color: courseColors[0],
  });

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const data = await DataService.getCourses();
      setCourses(data);
    } catch (error) {
      console.error('Error loading courses:', error);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [user, loadCourses]);

  const {
    isRefreshing,
    pullDistance,
    containerRef,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  } = usePullToRefresh({ onRefresh: loadCourses });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.code || !formData.name) {
      toast.error('Please fill in required fields');
      return;
    }

    const newCourse: Course = {
      id: editingCourse?.id || crypto.randomUUID(),
      ...formData,
      schedule: editingCourse?.schedule || [],
    };

    try {
      await DataService.saveCourse(newCourse);
      if (editingCourse) {
        setCourses(courses.map(c => c.id === editingCourse.id ? newCourse : c));
        toast.success('Course updated!');
      } else {
        setCourses([...courses, newCourse]);
        toast.success('Course added!');
      }
      resetForm();
      setDialogOpen(false);
    } catch (error) {
      console.error('Error saving course:', error);
      toast.error('Failed to save course');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await DataService.deleteCourse(id);
      setCourses(courses.filter(c => c.id !== id));
      toast.success('Course deleted');
    } catch (error) {
      console.error('Error deleting course:', error);
      toast.error('Failed to delete course');
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      instructor: '',
      instructorEmail: '',
      creditHours: 3,
      venue: '',
      color: courseColors[0],
    });
    setEditingCourse(null);
  };

  const openEditDialog = (course: Course) => {
    setEditingCourse(course);
    setFormData({
      code: course.code,
      name: course.name,
      instructor: course.instructor,
      instructorEmail: course.instructorEmail || '',
      creditHours: course.creditHours,
      venue: course.venue || '',
      color: course.color,
    });
    setDialogOpen(true);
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
        className="space-y-6 animate-fade-in" 
        style={{ transform: `translateY(${pullDistance}px)` }}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2">My Courses</h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Manage your courses and class schedules
            </p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button size="default" className="gap-2 w-full sm:w-auto press-effect">
                <Plus size={18} />
                Add Course
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingCourse ? 'Edit Course' : 'Add New Course'}
                </DialogTitle>
              </DialogHeader>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="code">Course Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g., CS101"
                    required
                    className="h-11"
                  />
                </div>

                <div>
                  <Label htmlFor="name">Course Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Introduction to Computer Science"
                    required
                    className="h-11"
                  />
                </div>

                <div>
                  <Label htmlFor="instructor">Instructor</Label>
                  <Input
                    id="instructor"
                    value={formData.instructor}
                    onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                    placeholder="Dr. Jane Smith"
                    className="h-11"
                  />
                </div>

                <div>
                  <Label htmlFor="email">Instructor Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.instructorEmail}
                    onChange={(e) => setFormData({ ...formData, instructorEmail: e.target.value })}
                    placeholder="jane.smith@university.edu"
                    className="h-11"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="credits">Credit Hours</Label>
                    <Input
                      id="credits"
                      type="number"
                      min="1"
                      max="6"
                      value={formData.creditHours}
                      onChange={(e) => setFormData({ ...formData, creditHours: parseInt(e.target.value) })}
                      className="h-11"
                    />
                  </div>

                  <div>
                    <Label htmlFor="venue">Venue</Label>
                    <Input
                      id="venue"
                      value={formData.venue}
                      onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                      placeholder="Room 101"
                      className="h-11"
                    />
                  </div>
                </div>

                <div>
                  <Label>Course Color</Label>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {courseColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={cn(
                          "w-9 h-9 rounded-full border-2 transition-all duration-200 press-effect",
                          formData.color === color 
                            ? "border-foreground scale-110 shadow-lg" 
                            : "border-transparent hover:scale-105"
                        )}
                        style={{ backgroundColor: color }}
                        onClick={() => setFormData({ ...formData, color })}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1 h-11 press-effect">
                    {editingCourse ? 'Update' : 'Add'} Course
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setDialogOpen(false)}
                    className="h-11 press-effect"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Courses Grid */}
        {courses.length === 0 ? (
          <Card className="p-8 md:p-12 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <GraduationCap className="w-8 h-8 md:w-10 md:h-10 text-primary" />
            </div>
            <h3 className="text-lg md:text-xl font-semibold mb-2">No courses yet</h3>
            <p className="text-sm md:text-base text-muted-foreground mb-4">
              Add your first course to get started
            </p>
            <Button onClick={() => setDialogOpen(true)} className="press-effect">
              <Plus size={18} className="mr-2" />
              Add Course
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {courses.map((course) => (
              <Card 
                key={course.id} 
                className="p-4 md:p-6 hover:shadow-lg transition-all duration-300 group"
              >
                <div 
                  className="h-2 w-full rounded-full mb-4 transition-all group-hover:h-3"
                  style={{ backgroundColor: course.color }}
                />
                
                <h3 className="text-lg md:text-xl font-bold mb-1">{course.code}</h3>
                <p className="text-sm md:text-base text-muted-foreground mb-4 line-clamp-2">{course.name}</p>
                
                <div className="space-y-2 text-sm mb-4">
                  {course.instructor && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <UserIcon size={14} className="flex-shrink-0" />
                      <span className="truncate">{course.instructor}</span>
                    </div>
                  )}
                  {course.venue && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin size={14} className="flex-shrink-0" />
                      <span className="truncate">{course.venue}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen size={14} className="flex-shrink-0" />
                    <span>{course.creditHours} Credit Hours</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-10 press-effect"
                    onClick={() => openEditDialog(course)}
                  >
                    <Edit2 size={14} className="mr-1.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-10 w-10 p-0 press-effect text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(course.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
