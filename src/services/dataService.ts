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
  Location,
  CheckIn,
  Priority,
  AssignmentStatus,
  EventCategory,
  EventStatus
} from '@/types';
import {
  getCourses as getLocalCourses,
  saveCourses as saveLocalCourses,
  getAssignments as getLocalAssignments,
  saveAssignments as saveLocalAssignments,
  getEvents as getLocalEvents,
  saveEvents as saveLocalEvents,
  getStudySessions as getLocalSessions,
  saveStudySessions as saveLocalSessions,
  getTransactions as getLocalTransactions,
  saveTransactions as saveLocalTransactions,
  getBudgets as getLocalBudgets,
  saveBudgets as saveLocalBudgets,
  getFinancialGoals as getLocalGoals,
  saveFinancialGoals as saveLocalGoals,
  getTopics as getLocalTopics,
  saveTopics as saveLocalTopics,
  getStudyPlans as getLocalPlans,
  saveStudyPlans as saveLocalPlans,
  getLocations as getLocalLocations,
  saveLocations as saveLocalLocations,
  getCheckIns as getLocalCheckIns,
  saveCheckIns as saveLocalCheckIns
} from '@/lib/storage';

// Helper to check if user is authenticated
const isAuthenticated = async (): Promise<boolean> => {
  try {
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
      return false;
    }
    const { data: { session } } = await supabase.auth.getSession();
    return !!session?.user;
  } catch (error) {
    console.error('Auth check failed:', error);
    return false;
  }
};

// ========== COURSES ==========
export const getCourses = async (): Promise<Course[]> => {
  if (await isAuthenticated()) {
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
  }
  return getLocalCourses();
};

export const saveCourse = async (course: Course): Promise<void> => {
  if (await isAuthenticated()) {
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
  } else {
    const courses = getLocalCourses();
    const index = courses.findIndex(c => c.id === course.id);
    if (index >= 0) {
      courses[index] = course;
    } else {
      courses.push(course);
    }
    saveLocalCourses(courses);
  }
};

export const deleteCourse = async (courseId: string): Promise<void> => {
  if (await isAuthenticated()) {
    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', courseId);
    
    if (error) throw error;
  } else {
    const courses = getLocalCourses().filter(c => c.id !== courseId);
    saveLocalCourses(courses);
  }
};

// ========== ASSIGNMENTS ==========
export const getAssignments = async (): Promise<Assignment[]> => {
  if (await isAuthenticated()) {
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
  }
  return getLocalAssignments();
};

export const saveAssignment = async (assignment: Assignment): Promise<void> => {
  if (await isAuthenticated()) {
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
  } else {
    const assignments = getLocalAssignments();
    const index = assignments.findIndex(a => a.id === assignment.id);
    if (index >= 0) {
      assignments[index] = assignment;
    } else {
      assignments.push(assignment);
    }
    saveLocalAssignments(assignments);
  }
};

export const deleteAssignment = async (assignmentId: string): Promise<void> => {
  if (await isAuthenticated()) {
    const { error } = await supabase
      .from('assignments')
      .delete()
      .eq('id', assignmentId);
    
    if (error) throw error;
  } else {
    const assignments = getLocalAssignments().filter(a => a.id !== assignmentId);
    saveLocalAssignments(assignments);
  }
};

// ========== CALENDAR EVENTS ==========
export const getCalendarEvents = async (): Promise<CalendarEvent[]> => {
  if (await isAuthenticated()) {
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
  }
  return getLocalEvents();
};

export const saveCalendarEvent = async (event: CalendarEvent): Promise<void> => {
  if (await isAuthenticated()) {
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
  } else {
    const events = getLocalEvents();
    const index = events.findIndex(e => e.id === event.id);
    if (index >= 0) {
      events[index] = event;
    } else {
      events.push(event);
    }
    saveLocalEvents(events);
  }
};

export const deleteCalendarEvent = async (eventId: string): Promise<void> => {
  if (await isAuthenticated()) {
    const { error } = await supabase
      .from('calendar_events')
      .delete()
      .eq('id', eventId);
    
    if (error) throw error;
  } else {
    const events = getLocalEvents().filter(e => e.id !== eventId);
    saveLocalEvents(events);
  }
};

// ========== STUDY SESSIONS ==========
export const getStudySessions = async (): Promise<StudySession[]> => {
  if (await isAuthenticated()) {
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
  }
  return getLocalSessions();
};

export const saveStudySession = async (session: StudySession): Promise<void> => {
  if (await isAuthenticated()) {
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
  } else {
    const sessions = getLocalSessions();
    const index = sessions.findIndex(s => s.id === session.id);
    if (index >= 0) {
      sessions[index] = session;
    } else {
      sessions.push(session);
    }
    saveLocalSessions(sessions);
  }
};

// ========== LOCAL STORAGE ONLY (Budget, Study Planner, Locations) ==========
// These will remain in local storage for now as they don't have critical multi-user requirements
// and adding them to Supabase can be done in a future iteration

export const getTransactions = getLocalTransactions;
export const saveTransactions = saveLocalTransactions;
export const getBudgets = getLocalBudgets;
export const saveBudgets = saveLocalBudgets;
export const getFinancialGoals = getLocalGoals;
export const saveFinancialGoals = saveLocalGoals;
export const getTopics = getLocalTopics;
export const saveTopics = saveLocalTopics;
export const getStudyPlans = getLocalPlans;
export const saveStudyPlans = saveLocalPlans;
export const getLocations = getLocalLocations;
export const saveLocations = saveLocalLocations;
export const getCheckIns = getLocalCheckIns;
export const saveCheckIns = saveLocalCheckIns;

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
  
  // Local storage only (Budget, Topics, etc.)
  getTransactions,
  saveTransactions,
  getBudgets,
  saveBudgets,
  getFinancialGoals,
  saveFinancialGoals,
  getTopics,
  saveTopics,
  getStudyPlans,
  saveStudyPlans,
  getLocations,
  saveLocations,
  getCheckIns,
  saveCheckIns
};
