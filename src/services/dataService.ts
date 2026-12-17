import { supabase } from '@/integrations/supabase/client';
import {
  Course,
  Assignment,
  CalendarEvent,
  StudySession,
  Transaction,
  MonthlyBudget,
  FinancialGoal,
  Topic,
  StudyPlan,
  StudySessionLog,
  Location,
  CheckIn,
  Priority,
  AssignmentStatus,
  EventCategory,
  EventStatus,
  PaymentMethod
} from '@/types';

// Helper to check if user is authenticated
const isAuthenticated = async (): Promise<boolean> => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return !!session?.user;
  } catch (error) {
    console.error('Auth check failed:', error);
    return false;
  }
};

// ========== COURSES ==========
export const getCourses = async (): Promise<Course[]> => {
  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(course => ({
    id: course.id,
    code: course.course_code,
    name: course.course_name,
    instructor: course.instructor || '',
    instructorEmail: course.instructor_email || '',
    creditHours: course.credit_hours || 0,
    venue: course.venue || '',
    color: course.color || '#3B82F6',
    schedule: course.schedule ? JSON.parse(course.schedule) : []
  }));
};

export const saveCourse = async (course: Course): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const courseData = {
    id: course.id,
    user_id: user?.id,
    course_code: course.code,
    course_name: course.name,
    instructor: course.instructor,
    instructor_email: course.instructorEmail,
    credit_hours: course.creditHours,
    venue: course.venue,
    color: course.color,
    schedule: JSON.stringify(course.schedule)
  };

  const { error } = await supabase
    .from('courses')
    .upsert(courseData);
  
  if (error) throw error;
};

export const deleteCourse = async (courseId: string): Promise<void> => {
  const { error } = await supabase
    .from('courses')
    .delete()
    .eq('id', courseId);
  
  if (error) throw error;
};

// ========== ASSIGNMENTS ==========
export const getAssignments = async (): Promise<Assignment[]> => {
  const { data, error } = await supabase
    .from('assignments')
    .select('*')
    .order('due_date', { ascending: true });
  
  if (error) throw error;
  
  return (data || []).map(assignment => ({
    id: assignment.id,
    courseId: assignment.course_id || '',
    title: assignment.title,
    description: assignment.description || '',
    dueDate: new Date(assignment.due_date),
    priority: assignment.priority as Priority,
    status: (assignment.status === 'completed' ? 'submitted' : 
            assignment.status === 'in-progress' ? 'in_progress' : 
            'not_started') as AssignmentStatus
  }));
};

export const saveAssignment = async (assignment: Assignment): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const assignmentData = {
    id: assignment.id,
    user_id: user?.id,
    course_id: assignment.courseId || null,
    title: assignment.title,
    description: assignment.description,
    due_date: assignment.dueDate.toISOString(),
    priority: assignment.priority,
    status: assignment.status === 'submitted' || assignment.status === 'graded' ? 'completed' :
            assignment.status === 'in_progress' ? 'in-progress' :
            'todo'
  };

  const { error } = await supabase
    .from('assignments')
    .upsert(assignmentData);
  
  if (error) throw error;
};

export const deleteAssignment = async (assignmentId: string): Promise<void> => {
  const { error } = await supabase
    .from('assignments')
    .delete()
    .eq('id', assignmentId);
  
  if (error) throw error;
};

// ========== CALENDAR EVENTS ==========
export const getCalendarEvents = async (): Promise<CalendarEvent[]> => {
  const { data, error } = await supabase
    .from('calendar_events')
    .select('*')
    .order('start_time', { ascending: true });
  
  if (error) throw error;
  
  return (data || []).map(event => ({
    id: event.id,
    title: event.title,
    description: event.description || '',
    category: (event.category || 'academic') as EventCategory,
    startDate: new Date(event.start_time),
    endDate: new Date(event.end_time),
    location: event.location || '',
    priority: event.priority as Priority,
    status: 'upcoming' as EventStatus,
    courseId: event.course_id || undefined,
    color: undefined,
    allDay: false
  }));
};

export const saveCalendarEvent = async (event: CalendarEvent): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const eventData = {
    id: event.id,
    user_id: user?.id,
    title: event.title,
    description: event.description,
    event_type: event.category,
    start_time: event.startDate.toISOString(),
    end_time: event.endDate.toISOString(),
    location: event.location,
    priority: event.priority,
    category: event.category,
    course_id: event.courseId || null
  };

  const { error } = await supabase
    .from('calendar_events')
    .upsert(eventData);
  
  if (error) throw error;
};

export const deleteCalendarEvent = async (eventId: string): Promise<void> => {
  const { error } = await supabase
    .from('calendar_events')
    .delete()
    .eq('id', eventId);
  
  if (error) throw error;
};

// ========== STUDY SESSIONS ==========
export const getStudySessions = async (): Promise<StudySession[]> => {
  const { data, error } = await supabase
    .from('study_sessions')
    .select('*')
    .order('session_date', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(session => ({
    id: session.id,
    courseId: session.course_id || undefined,
    topic: session.notes || undefined,
    duration: session.duration,
    startTime: new Date(session.session_date),
    endTime: undefined,
    completed: true
  }));
};

export const saveStudySession = async (session: StudySession): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const sessionData = {
    id: session.id,
    user_id: user?.id,
    course_id: session.courseId || null,
    session_date: session.startTime.toISOString(),
    duration: session.duration,
    notes: session.topic || ''
  };

  const { error } = await supabase
    .from('study_sessions')
    .upsert(sessionData);
  
  if (error) throw error;
};

// ========== TRANSACTIONS ==========
export const getTransactions = async (): Promise<Transaction[]> => {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('date', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(t => ({
    id: t.id,
    amount: typeof t.amount === 'string' ? parseFloat(t.amount) : t.amount,
    type: t.type as 'income' | 'expense',
    category: t.category,
    description: t.description || '',
    date: new Date(t.date),
    currency: 'KES',
    paymentMethod: 'cash' as PaymentMethod
  }));
};

export const saveTransaction = async (transaction: Transaction): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  
  const transactionData = {
    id: transaction.id,
    user_id: user.id,
    amount: transaction.amount,
    type: transaction.type,
    category: transaction.category,
    description: transaction.description,
    date: new Date(transaction.date).toISOString()
  };

  const { error } = await supabase
    .from('transactions')
    .upsert(transactionData);
  
  if (error) throw error;
};

export const deleteTransaction = async (transactionId: string): Promise<void> => {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', transactionId);
  
  if (error) throw error;
};

// ========== BUDGETS ==========
export const getBudgets = async (): Promise<MonthlyBudget[]> => {
  const { data, error } = await supabase
    .from('monthly_budgets')
    .select('*')
    .order('month', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(b => {
    const categories = b.categories as any;
    const totalBudgeted = Object.values(categories).reduce((sum: number, cat: any) => sum + ((cat.budgeted as number) || 0), 0) as number;
    const totalSpent = Object.values(categories).reduce((sum: number, cat: any) => sum + ((cat.spent as number) || 0), 0) as number;
    
    return {
      id: b.id,
      month: parseBudgetMonth(b.month),
      categories: categories,
      totalIncome: totalBudgeted,
      totalExpenses: totalSpent,
      netSavings: totalBudgeted - totalSpent
    };
  });
};

// Budgets are keyed per user per calendar month ("yyyy-MM"). Older rows stored a
// full ISO timestamp, so reads accept both and writes replace any row for that month.
const budgetMonthKey = (month: Date): string =>
  `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;

const parseBudgetMonth = (value: string): Date => {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, 1) : new Date(value);
};

export const saveBudget = async (budget: MonthlyBudget): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const key = budgetMonthKey(budget.month);

  const { error: deleteError } = await supabase
    .from('monthly_budgets')
    .delete()
    .eq('user_id', user.id)
    .like('month', `${key}%`);
  if (deleteError) throw deleteError;

  const { error } = await supabase
    .from('monthly_budgets')
    .insert([{
      user_id: user.id,
      month: key,
      categories: budget.categories as any
    }]);

  if (error) throw error;
};

// ========== FINANCIAL GOALS ==========
export const getFinancialGoals = async (): Promise<FinancialGoal[]> => {
  const { data, error } = await supabase
    .from('financial_goals')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(g => ({
    id: g.id,
    name: g.name,
    targetAmount: typeof g.target_amount === 'string' ? parseFloat(g.target_amount) : g.target_amount,
    currentAmount: typeof g.current_amount === 'string' ? parseFloat(g.current_amount) : g.current_amount,
    deadline: new Date(g.deadline),
    priority: g.priority as Priority,
    category: g.category
  }));
};

export const saveFinancialGoal = async (goal: FinancialGoal): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  
  const { error } = await supabase
    .from('financial_goals')
    .upsert({
      id: goal.id,
      user_id: user?.id,
      name: goal.name,
      target_amount: goal.targetAmount,
      current_amount: goal.currentAmount,
      deadline: goal.deadline.toISOString(),
      priority: goal.priority,
      category: goal.category
    });
  
  if (error) throw error;
};

export const deleteFinancialGoal = async (goalId: string): Promise<void> => {
  const { error } = await supabase
    .from('financial_goals')
    .delete()
    .eq('id', goalId);
  
  if (error) throw error;
};

// ========== TOPICS ==========
export const getTopics = async (): Promise<Topic[]> => {
  const { data, error } = await supabase
    .from('topics')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(t => ({
    id: t.id,
    courseId: t.course_id || '',
    name: t.name,
    masteryLevel: t.mastery_level,
    reviewCount: t.review_count,
    timeSpent: t.time_spent,
    notes: t.notes || '',
    resources: t.resources || [],
    difficulty: t.difficulty as 'easy' | 'medium' | 'hard',
    nextReviewDate: t.next_review_date ? new Date(t.next_review_date) : undefined,
    lastReviewed: t.last_reviewed ? new Date(t.last_reviewed) : undefined
  }));
};

export const saveTopic = async (topic: Topic): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const topicData = {
    id: topic.id,
    user_id: user?.id,
    course_id: topic.courseId || null,
    name: topic.name,
    mastery_level: topic.masteryLevel,
    review_count: topic.reviewCount,
    time_spent: topic.timeSpent,
    notes: topic.notes,
    resources: topic.resources,
    difficulty: topic.difficulty,
    next_review_date: topic.nextReviewDate?.toISOString(),
    last_reviewed: topic.lastReviewed?.toISOString()
  };

  const { error } = await supabase
    .from('topics')
    .upsert(topicData);
  
  if (error) throw error;
};

export const deleteTopic = async (topicId: string): Promise<void> => {
  const { error } = await supabase
    .from('topics')
    .delete()
    .eq('id', topicId);
  
  if (error) throw error;
};

// ========== STUDY PLANS ==========
export const getStudyPlans = async (): Promise<StudyPlan[]> => {
  const { data, error } = await supabase
    .from('study_plans')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(p => ({
    id: p.id,
    name: p.name,
    type: p.type as 'exam_prep' | 'assignment' | 'semester_plan' | 'topic_mastery',
    courseId: p.course_id || '',
    startDate: new Date(p.start_date),
    endDate: new Date(p.end_date),
    goalDescription: p.goal_description || '',
    dailySchedule: (p.daily_schedule as any) || [],
    totalEstimatedHours: p.total_estimated_hours,
    status: p.status as 'active' | 'completed' | 'paused'
  }));
};

export const saveStudyPlan = async (plan: StudyPlan): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const { error } = await supabase
    .from('study_plans')
    .upsert([{
      id: plan.id,
      user_id: user?.id,
      course_id: plan.courseId || null,
      name: plan.name,
      type: plan.type,
      start_date: plan.startDate.toISOString(),
      end_date: plan.endDate.toISOString(),
      goal_description: plan.goalDescription,
      daily_schedule: plan.dailySchedule as any,
      total_estimated_hours: plan.totalEstimatedHours,
      status: plan.status
    }]);
  
  if (error) throw error;
};

export const deleteStudyPlan = async (planId: string): Promise<void> => {
  const { error } = await supabase
    .from('study_plans')
    .delete()
    .eq('id', planId);
  
  if (error) throw error;
};

// ========== STUDY SESSION LOGS ==========
export const getStudySessionLogs = async (): Promise<StudySessionLog[]> => {
  const { data, error } = await supabase
    .from('study_session_logs')
    .select('*')
    .order('start_time', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(l => ({
    id: l.id,
    topicId: l.topic_id || '',
    startTime: new Date(l.start_time),
    endTime: new Date(l.end_time),
    duration: l.duration,
    technique: l.technique,
    location: l.location || '',
    focusQuality: l.focus_quality || 3,
    understandingRating: l.understanding_rating || 3,
    notes: l.notes || '',
    distractions: l.distractions || []
  }));
};

export const saveStudySessionLog = async (log: StudySessionLog): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const logData = {
    id: log.id,
    user_id: user?.id,
    topic_id: log.topicId || null,
    start_time: log.startTime.toISOString(),
    end_time: log.endTime.toISOString(),
    duration: log.duration,
    technique: log.technique,
    location: log.location,
    focus_quality: log.focusQuality,
    understanding_rating: log.understandingRating,
    notes: log.notes,
    distractions: log.distractions
  };

  const { error } = await supabase
    .from('study_session_logs')
    .upsert(logData);
  
  if (error) throw error;
};

// ========== LOCATIONS ==========
export const getLocations = async (): Promise<Location[]> => {
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .order('is_favorite', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(l => ({
    id: l.id,
    name: l.name,
    nickname: l.nickname || undefined,
    type: l.type as any,
    address: l.address,
    building: l.building || undefined,
    roomNumber: l.room_number || undefined,
    mapLink: l.map_link || undefined,
    operatingHours: (l.operating_hours && typeof l.operating_hours === 'object') ? l.operating_hours as any : undefined,
    amenities: (l.amenities as any) || {},
    capacity: l.capacity as any,
    noiseLevel: l.noise_level as any,
    bestFor: l.best_for || [],
    personalNotes: l.personal_notes || '',
    photos: l.photos || [],
    isFavorite: l.is_favorite,
    checkInCount: l.check_in_count,
    totalStudyHours: l.total_study_hours,
    productivityScore: l.productivity_score ? (typeof l.productivity_score === 'string' ? parseFloat(l.productivity_score) : l.productivity_score) : undefined,
    lastVisited: l.last_visited ? new Date(l.last_visited) : undefined
  }));
};

export const saveLocation = async (location: Location): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const { error } = await supabase
    .from('locations')
    .upsert([{
      id: location.id,
      user_id: user?.id,
      name: location.name,
      nickname: location.nickname,
      type: location.type,
      address: location.address,
      building: location.building,
      room_number: location.roomNumber,
      map_link: location.mapLink,
      operating_hours: location.operatingHours as any,
      amenities: location.amenities,
      capacity: location.capacity,
      noise_level: location.noiseLevel,
      best_for: location.bestFor,
      personal_notes: location.personalNotes,
      photos: location.photos,
      is_favorite: location.isFavorite,
      check_in_count: location.checkInCount,
      total_study_hours: location.totalStudyHours,
      productivity_score: location.productivityScore,
      last_visited: location.lastVisited?.toISOString()
    }]);
  
  if (error) throw error;
};

export const deleteLocation = async (locationId: string): Promise<void> => {
  const { error } = await supabase
    .from('locations')
    .delete()
    .eq('id', locationId);
  
  if (error) throw error;
};

// ========== CHECK-INS ==========
export const getCheckIns = async (): Promise<CheckIn[]> => {
  const { data, error } = await supabase
    .from('check_ins')
    .select('*')
    .order('start_time', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(c => ({
    id: c.id,
    locationId: c.location_id,
    startTime: new Date(c.start_time),
    endTime: c.end_time ? new Date(c.end_time) : undefined,
    notes: c.notes || ''
  }));
};

export const saveCheckIn = async (checkIn: CheckIn): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const checkInData = {
    id: checkIn.id,
    user_id: user?.id,
    location_id: checkIn.locationId,
    start_time: checkIn.startTime.toISOString(),
    end_time: checkIn.endTime?.toISOString(),
    notes: checkIn.notes
  };

  const { error } = await supabase
    .from('check_ins')
    .upsert(checkInData);
  
  if (error) throw error;
};

// Export all functions as a single DataService object for convenience
export const DataService = {
  // Courses
  getCourses,
  saveCourse,
  deleteCourse,
  
  // Assignments
  getAssignments,
  saveAssignment,
  deleteAssignment,
  
  // Calendar Events
  getCalendarEvents,
  saveCalendarEvent,
  deleteCalendarEvent,
  
  // Study Sessions
  getStudySessions,
  saveStudySession,
  
  // Transactions
  getTransactions,
  saveTransaction,
  deleteTransaction,
  
  // Budgets
  getBudgets,
  saveBudget,
  
  // Financial Goals
  getFinancialGoals,
  saveFinancialGoal,
  deleteFinancialGoal,
  
  // Topics
  getTopics,
  saveTopic,
  deleteTopic,
  
  // Study Plans
  getStudyPlans,
  saveStudyPlan,
  deleteStudyPlan,
  
  // Study Session Logs
  getStudySessionLogs,
  saveStudySessionLog,
  
  // Locations
  getLocations,
  saveLocation,
  deleteLocation,
  
  // Check-ins
  getCheckIns,
  saveCheckIn
};