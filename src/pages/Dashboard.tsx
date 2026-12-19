import { useEffect, useState, useCallback } from 'react';
import { format, startOfWeek, addDays, isToday, isBefore, startOfDay, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { Calendar as CalendarIcon, Clock, BookOpen, ClipboardCheck, TrendingUp, Wallet, Table, MapPin } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '@/components/PullToRefresh';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Course, Assignment, CalendarEvent, Transaction, MonthlyBudget } from '@/types';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { DataService } from '@/services/dataService';
import { TimetableService, TimetableEntry } from '@/services/timetableService';
import { formatKES } from '@/lib/currency';
import { getExams } from '@/services/examService';
import { Exam } from '@/lib/examUtils';
import { ExamReadinessCard } from '@/components/dashboard/ExamReadinessCard';

export default function Dashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [todaysClasses, setTodaysClasses] = useState<TimetableEntry[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [upcomingExams, setUpcomingExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // Finance queries fall back to empty so a finance failure can't blank the rest of the dashboard.
      const [coursesData, assignmentsData, eventsData, classesData, transactionsData, budgetsData, examsData] = await Promise.all([
        DataService.getCourses(),
        DataService.getAssignments(),
        DataService.getCalendarEvents(),
        TimetableService.getTodaysClasses(),
        DataService.getTransactions().catch((error): Transaction[] => {
          console.error('Error loading transactions:', error);
          return [];
        }),
        DataService.getBudgets().catch((error): MonthlyBudget[] => {
          console.error('Error loading budgets:', error);
          return [];
        }),
        getExams().catch((error): Exam[] => {
          console.error('Error loading exams:', error);
          return [];
        })
      ]);
      setCourses(coursesData);
      setAssignments(assignmentsData);
      setEvents(eventsData);
      setTodaysClasses(classesData);
      setTransactions(transactionsData);
      setBudgets(budgetsData);
      // Keep exams that haven't finished yet, soonest first.
      const loadedAt = new Date();
      setUpcomingExams(
        examsData
          .filter(e => new Date(e.endDate) >= loadedAt)
          .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      );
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

  // Nearest exam that is underway or starts within the next 14 days.
  const nextExam = upcomingExams.find(e => {
    const daysUntil = (new Date(e.startDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
    return new Date(e.endDate) >= today && daysUntil <= 14;
  });
  const nextExamCourse = nextExam?.courseId ? courses.find(c => c.id === nextExam.courseId) : undefined;

  const currentBudget = budgets.find(b => 
    format(new Date(b.month), 'yyyy-MM') === format(today, 'yyyy-MM')
  );

  // Safe against a missing budget, malformed categories and division by zero.
  const totalBudgeted = Object.values(currentBudget?.categories ?? {})
    .reduce((sum, c) => sum + (Number(c?.budgeted) || 0), 0);
  const budgetUsedPercent = totalBudgeted > 0 ? (totalExpenses / totalBudgeted) * 100 : 0;
  const budgetUsedSafe = Number.isFinite(budgetUsedPercent) ? budgetUsedPercent : 0;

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
        {/* Header with gradient */}
        <div className="relative overflow-hidden rounded-2xl p-6 md:p-8 hero-gradient">
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-primary/10 blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10">
            <h1 className="text-2xl md:text-4xl font-bold mb-2">Welcome back! 👋</h1>
            <p className="text-muted-foreground text-sm md:text-lg">
              {format(today, 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          <div className="stat-card group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-muted-foreground mb-1 font-medium">Total Courses</p>
                <p className="text-3xl md:text-4xl font-bold tracking-tight">{courses.length}</p>
              </div>
              <div className="icon-container group-hover:scale-110 transition-transform">
                <BookOpen className="text-primary h-6 w-6" />
              </div>
            </div>
          </div>

          <div className="stat-card group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-muted-foreground mb-1 font-medium">Active Tasks</p>
                <p className="text-3xl md:text-4xl font-bold tracking-tight">{upcomingAssignments.length}</p>
              </div>
              <div className="icon-container group-hover:scale-110 transition-transform">
                <ClipboardCheck className="text-primary h-6 w-6" />
              </div>
            </div>
          </div>

          <div className="stat-card group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-muted-foreground mb-1 font-medium">Today's Events</p>
                <p className="text-3xl md:text-4xl font-bold tracking-tight">{todayEvents.length}</p>
              </div>
              <div className="icon-container group-hover:scale-110 transition-transform">
                <CalendarIcon className="text-primary h-6 w-6" />
              </div>
            </div>
          </div>

          <div className="stat-card group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-muted-foreground mb-1 font-medium">Overdue</p>
                <p className={`text-3xl md:text-4xl font-bold tracking-tight ${overdueCount > 0 ? 'text-destructive' : ''}`}>{overdueCount}</p>
              </div>
              <div className="icon-container group-hover:scale-110 transition-transform" style={{ background: overdueCount > 0 ? 'hsl(var(--destructive) / 0.1)' : undefined }}>
                <Clock className={`h-6 w-6 ${overdueCount > 0 ? 'text-destructive' : 'text-primary'}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Exam readiness: only when an exam is within 14 days */}
        {nextExam && <ExamReadinessCard exam={nextExam} course={nextExamCourse} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        {/* Today's Classes */}
        <Card className="lg:col-span-2 p-0 overflow-hidden card-hover">
          <div className="p-6 pb-4 border-b border-border/50 bg-muted/30">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold flex items-center gap-3">
                <div className="icon-container-sm">
                  <Table size={18} className="text-primary" />
                </div>
                Today's Classes
              </h2>
              <Link to="/timetable">
                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                  View All →
                </Button>
              </Link>
            </div>
          </div>
          
          <div className="p-6 pt-4">
            {todaysClasses.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <div className="icon-container mx-auto mb-4 opacity-50">
                  <Table size={24} className="text-muted-foreground" />
                </div>
                <p className="font-medium">No classes scheduled for today</p>
                <p className="text-sm mt-1">Enjoy your free time!</p>
                <Link to="/timetable">
                  <Button variant="outline" className="mt-5">
                    Add Classes
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {todaysClasses.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-4 p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div
                      className="w-1.5 h-14 rounded-full flex-shrink-0"
                      style={{ backgroundColor: entry.color }}
                    />
                    <div className="text-center min-w-[60px]">
                      <p className="text-sm font-semibold">
                        {entry.start_time.slice(0, 5)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {entry.end_time.slice(0, 5)}
                      </p>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{entry.title}</h3>
                      {entry.venue && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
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
            <div className="mt-6 pt-6 border-t border-border/50">
              <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
                <div className="icon-container-sm">
                  <CalendarIcon size={14} className="text-accent" />
                </div>
                Other Events Today
              </h3>
              <div className="space-y-2">
                {todayEvents.map((event) => {
                  const course = courses.find(c => c.id === event.courseId);
                  return (
                    <div
                      key={event.id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/30"
                    >
                      <div className="text-center min-w-[50px]">
                        <p className="text-xs font-semibold">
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
          </div>
        </Card>

        {/* Upcoming Assignments */}
        <Card className="p-0 overflow-hidden card-hover">
          <div className="p-6 pb-4 border-b border-border/50 bg-muted/30">
            <h2 className="text-xl font-semibold flex items-center gap-3">
              <div className="icon-container-sm">
                <TrendingUp size={18} className="text-primary" />
              </div>
              Upcoming
            </h2>
          </div>
          
          <div className="p-6 pt-4">
            {upcomingAssignments.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <div className="icon-container mx-auto mb-4 opacity-50">
                  <ClipboardCheck size={24} className="text-muted-foreground" />
                </div>
                <p className="font-medium">No upcoming assignments</p>
                <p className="text-sm mt-1">You're all caught up!</p>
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
                      className="p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-sm line-clamp-1">{assignment.title}</h3>
                        <Badge className={getStatusColor(assignment.status)} variant="outline">
                          {assignment.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      {course && (
                        <p className="text-xs text-muted-foreground mb-2">{course.code}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          Due: {format(new Date(assignment.dueDate), 'MMM d, HH:mm')}
                        </p>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${daysUntil === 0 ? 'bg-warning/20 text-warning' : daysUntil <= 2 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                          {daysUntil === 0 ? 'Today' : `${daysUntil}d left`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            <Link to="/assignments">
              <Button variant="outline" className="w-full mt-5 h-11">
                View All Assignments
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="p-0 overflow-hidden card-hover">
        <div className="p-6 pb-4 border-b border-border/50 bg-muted/30">
          <h2 className="text-xl font-semibold">Quick Actions</h2>
        </div>
        <div className="p-6 pt-5">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-4">
            <Link to="/timetable" className="block group">
              <div className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl bg-muted/30 hover:bg-primary/10 transition-all duration-300 h-24 group-hover:-translate-y-0.5">
                <div className="icon-container-sm group-hover:scale-110 transition-transform">
                  <Table size={18} className="text-primary" />
                </div>
                <span className="text-xs font-medium text-center">Timetable</span>
              </div>
            </Link>
            <Link to="/calendar" className="block group">
              <div className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl bg-muted/30 hover:bg-primary/10 transition-all duration-300 h-24 group-hover:-translate-y-0.5">
                <div className="icon-container-sm group-hover:scale-110 transition-transform">
                  <CalendarIcon size={18} className="text-primary" />
                </div>
                <span className="text-xs font-medium text-center">Calendar</span>
              </div>
            </Link>
            <Link to="/courses" className="block group">
              <div className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl bg-muted/30 hover:bg-primary/10 transition-all duration-300 h-24 group-hover:-translate-y-0.5">
                <div className="icon-container-sm group-hover:scale-110 transition-transform">
                  <BookOpen size={18} className="text-primary" />
                </div>
                <span className="text-xs font-medium text-center">Courses</span>
              </div>
            </Link>
            <Link to="/assignments" className="block group">
              <div className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl bg-muted/30 hover:bg-primary/10 transition-all duration-300 h-24 group-hover:-translate-y-0.5">
                <div className="icon-container-sm group-hover:scale-110 transition-transform">
                  <ClipboardCheck size={18} className="text-primary" />
                </div>
                <span className="text-xs font-medium text-center">Tasks</span>
              </div>
            </Link>
            <Link to="/study" className="block group">
              <div className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl bg-muted/30 hover:bg-primary/10 transition-all duration-300 h-24 group-hover:-translate-y-0.5">
                <div className="icon-container-sm group-hover:scale-110 transition-transform">
                  <Clock size={18} className="text-primary" />
                </div>
                <span className="text-xs font-medium text-center">Timer</span>
              </div>
            </Link>
            <Link to="/budget" className="block group">
              <div className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl bg-muted/30 hover:bg-primary/10 transition-all duration-300 h-24 group-hover:-translate-y-0.5">
                <div className="icon-container-sm group-hover:scale-110 transition-transform">
                  <Wallet size={18} className="text-primary" />
                </div>
                <span className="text-xs font-medium text-center">Budget</span>
              </div>
            </Link>
          </div>
        </div>
      </Card>

      {/* Budget Summary */}
      {monthTransactions.length > 0 && (
        <Card className="p-0 overflow-hidden card-hover">
          <div className="p-6 pb-4 border-b border-border/50 bg-muted/30">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold flex items-center gap-3">
                <div className="icon-container-sm">
                  <Wallet size={18} className="text-primary" />
                </div>
                Budget This Month
              </h2>
              <Link to="/budget">
                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                  View Details →
                </Button>
              </Link>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-success/10">
                <p className="text-xs text-muted-foreground mb-1 font-medium">Income</p>
                <p className="text-xl font-bold text-success">{formatKES(totalIncome)}</p>
              </div>
              <div className="p-4 rounded-xl bg-destructive/10">
                <p className="text-xs text-muted-foreground mb-1 font-medium">Expenses</p>
                <p className="text-xl font-bold text-destructive">{formatKES(totalExpenses)}</p>
              </div>
              <div className={`p-4 rounded-xl ${netSavings >= 0 ? 'bg-success/10' : 'bg-destructive/10'}`}>
                <p className="text-xs text-muted-foreground mb-1 font-medium">
                  {netSavings < 0 ? 'Deficit / Overspent' : 'Balance'}
                </p>
                <p className={`text-xl font-bold ${netSavings >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {netSavings < 0 ? `-${formatKES(Math.abs(netSavings))}` : formatKES(netSavings)}
                </p>
              </div>
            </div>

            {totalBudgeted > 0 && (
              <div className="mt-5 pt-5 border-t border-border/50">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">Budget Used</p>
                  <span className="text-sm font-semibold text-primary">
                    {budgetUsedSafe.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all"
                    style={{ 
                      width: `${Math.min(budgetUsedSafe, 100)}%` 
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
      </div>
    </div>
  );
}
