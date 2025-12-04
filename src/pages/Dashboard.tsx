import { useEffect, useState, useCallback } from 'react';
import { format, startOfWeek, addDays, isToday, isBefore, startOfDay, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { Calendar as CalendarIcon, Clock, BookOpen, ClipboardCheck, TrendingUp, Wallet, Table, MapPin } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '@/components/PullToRefresh';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Course, Assignment, CalendarEvent } from '@/types';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { DataService } from '@/services/dataService';
import { TimetableService, TimetableEntry } from '@/services/timetableService';
import { getTransactions, getBudgets } from '@/lib/storage';

export default function Dashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [todaysClasses, setTodaysClasses] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [coursesData, assignmentsData, eventsData, classesData] = await Promise.all([
        DataService.getCourses(),
        DataService.getAssignments(),
        DataService.getCalendarEvents(),
        TimetableService.getTodaysClasses()
      ]);
      setCourses(coursesData);
      setAssignments(assignmentsData);
      setEvents(eventsData);
      setTodaysClasses(classesData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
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

  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);

  const transactions = getTransactions();
  const monthTransactions = transactions.filter(t =>
    isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
  );

  const totalIncome = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavings = totalIncome - totalExpenses;

  const budgets = getBudgets();
  const currentBudget = budgets.find(b => 
    format(new Date(b.month), 'yyyy-MM') === format(today, 'yyyy-MM')
  );

  // Get today's events
  const todayEvents = events.filter(event => 
    isToday(new Date(event.startDate)) && event.status === 'upcoming'
  ).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  // Get upcoming assignments (next 7 days)
  const upcomingAssignments = assignments
    .filter(a => {
      const dueDate = new Date(a.dueDate);
      return dueDate >= startOfDay(today) && a.status !== 'graded';
    })
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  // Get overdue assignments
  const overdueCount = assignments.filter(a => 
    isBefore(new Date(a.dueDate), startOfDay(today)) && a.status !== 'graded'
  ).length;

  // This week's schedule
  const weekStart = startOfWeek(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-destructive text-destructive-foreground';
      case 'high': return 'bg-warning text-warning-foreground';
      case 'medium': return 'bg-primary text-primary-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'graded': return 'bg-success text-success-foreground';
      case 'submitted': return 'bg-primary text-primary-foreground';
      case 'in_progress': return 'bg-warning text-warning-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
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
      <div className="space-y-6 md:space-y-8 animate-fade-in" style={{ transform: `translateY(${pullDistance}px)` }}>
        {/* Header */}
        <div>
        <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2">Welcome back!</h1>
        <p className="text-muted-foreground text-sm md:text-lg">
          {format(today, 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
        <Card className="p-4 md:p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs md:text-sm text-muted-foreground mb-0.5 md:mb-1">Total Courses</p>
              <p className="text-2xl md:text-3xl font-bold">{courses.length}</p>
            </div>
            <BookOpen className="text-primary h-6 w-6 md:h-8 md:w-8" />
          </div>
        </Card>

        <Card className="p-4 md:p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs md:text-sm text-muted-foreground mb-0.5 md:mb-1">Active Tasks</p>
              <p className="text-2xl md:text-3xl font-bold">{upcomingAssignments.length}</p>
            </div>
            <ClipboardCheck className="text-accent h-6 w-6 md:h-8 md:w-8" />
          </div>
        </Card>

        <Card className="p-4 md:p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs md:text-sm text-muted-foreground mb-0.5 md:mb-1">Today's Events</p>
              <p className="text-2xl md:text-3xl font-bold">{todayEvents.length}</p>
            </div>
            <CalendarIcon className="text-success h-6 w-6 md:h-8 md:w-8" />
          </div>
        </Card>

        <Card className="p-4 md:p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs md:text-sm text-muted-foreground mb-0.5 md:mb-1">Overdue</p>
              <p className="text-2xl md:text-3xl font-bold text-destructive">{overdueCount}</p>
            </div>
            <Clock className="text-destructive h-6 w-6 md:h-8 md:w-8" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Today's Classes */}
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <Table size={24} className="text-primary" />
              Today's Classes
            </h2>
            <Link to="/timetable">
              <Button variant="outline" size="sm">View Timetable</Button>
            </Link>
          </div>
          
          {todaysClasses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Table size={48} className="mx-auto mb-3 opacity-50" />
              <p>No classes scheduled for today</p>
              <Link to="/timetable">
                <Button variant="outline" className="mt-4">
                  Add Classes
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {todaysClasses.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-4 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                >
                  <div
                    className="w-2 h-12 rounded-full flex-shrink-0"
                    style={{ backgroundColor: entry.color }}
                  />
                  <div className="text-center min-w-[60px]">
                    <p className="text-sm font-medium">
                      {entry.start_time.slice(0, 5)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {entry.end_time.slice(0, 5)}
                    </p>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">{entry.title}</h3>
                    {entry.venue && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin size={12} /> {entry.venue}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Today's Events */}
          {todayEvents.length > 0 && (
            <div className="mt-6 pt-6 border-t border-border">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <CalendarIcon size={20} className="text-accent" />
                Other Events Today
              </h3>
              <div className="space-y-2">
                {todayEvents.map((event) => {
                  const course = courses.find(c => c.id === event.courseId);
                  return (
                    <div
                      key={event.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border"
                    >
                      <div className="text-center min-w-[50px]">
                        <p className="text-xs font-medium">
                          {format(new Date(event.startDate), 'HH:mm')}
                        </p>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm">{event.title}</p>
                        {course && <p className="text-xs text-muted-foreground">{course.code}</p>}
                      </div>
                      <Badge className={getPriorityColor(event.priority)} variant="outline">
                        {event.priority}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Upcoming Assignments */}
        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
            <TrendingUp size={24} className="text-accent" />
            Upcoming
          </h2>
          
          {upcomingAssignments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ClipboardCheck size={40} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">No upcoming assignments</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingAssignments.map((assignment) => {
                const course = courses.find(c => c.id === assignment.courseId);
                const daysUntil = Math.ceil(
                  (new Date(assignment.dueDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
                );
                
                return (
                  <div
                    key={assignment.id}
                    className="p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-sm">{assignment.title}</h3>
                      <Badge className={getStatusColor(assignment.status)} variant="outline">
                        {assignment.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    {course && (
                      <p className="text-xs text-muted-foreground mb-1">{course.code}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Due: {format(new Date(assignment.dueDate), 'MMM d, HH:mm')} 
                      <span className="ml-2 text-warning">
                        ({daysUntil === 0 ? 'Today' : `${daysUntil}d`})
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}
          
          <Link to="/assignments">
            <Button variant="outline" className="w-full mt-4">
              View All Assignments
            </Button>
          </Link>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="p-6">
        <h2 className="text-2xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <Link to="/timetable" className="block">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 p-4">
              <Table size={20} className="shrink-0" />
              <span className="text-xs font-medium text-center leading-tight">Timetable</span>
            </Button>
          </Link>
          <Link to="/calendar" className="block">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 p-4">
              <CalendarIcon size={20} className="shrink-0" />
              <span className="text-xs font-medium text-center leading-tight">Add Event</span>
            </Button>
          </Link>
          <Link to="/courses" className="block">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 p-4">
              <BookOpen size={20} className="shrink-0" />
              <span className="text-xs font-medium text-center leading-tight">New Course</span>
            </Button>
          </Link>
          <Link to="/assignments" className="block">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 p-4">
              <ClipboardCheck size={20} className="shrink-0" />
              <span className="text-xs font-medium text-center leading-tight">Add Assignment</span>
            </Button>
          </Link>
          <Link to="/study" className="block">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 p-4">
              <Clock size={20} className="shrink-0" />
              <span className="text-xs font-medium text-center leading-tight">Start Timer</span>
            </Button>
          </Link>
          <Link to="/budget" className="block">
            <Button variant="outline" className="w-full h-24 flex flex-col items-center justify-center gap-2 p-4">
              <Wallet size={20} className="shrink-0" />
              <span className="text-xs font-medium text-center leading-tight">Budget</span>
            </Button>
          </Link>
        </div>
      </Card>

      {/* Budget Summary */}
      {monthTransactions.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
              <Wallet size={24} className="text-primary" />
              Budget This Month
            </h2>
            <Link to="/budget">
              <Button variant="outline" size="sm">View Details</Button>
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Income</p>
              <p className="text-2xl font-bold text-success">KSh {totalIncome.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Expenses</p>
              <p className="text-2xl font-bold text-destructive">KSh {totalExpenses.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Net Savings</p>
              <p className={`text-2xl font-bold ${netSavings >= 0 ? 'text-success' : 'text-destructive'}`}>
                KSh {Math.abs(netSavings).toFixed(2)}
              </p>
            </div>
          </div>

          {currentBudget && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground mb-2">Budget Status</p>
              <div className="flex items-center gap-2">
                {Object.values(currentBudget.categories).reduce((sum, c) => sum + c.budgeted, 0) > 0 ? (
                  <>
                    <div className="flex-1 bg-muted rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ 
                          width: `${Math.min((totalExpenses / Object.values(currentBudget.categories).reduce((sum, c) => sum + c.budgeted, 0)) * 100, 100)}%` 
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium">
                      {((totalExpenses / Object.values(currentBudget.categories).reduce((sum, c) => sum + c.budgeted, 0)) * 100).toFixed(1)}%
                    </span>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">No budget set</p>
                )}
              </div>
            </div>
          )}
        </Card>
      )}
      </div>
    </div>
  );
}
