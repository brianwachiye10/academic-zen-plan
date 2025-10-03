import { Course, Assignment, CalendarEvent, StudySession, UserSettings } from '@/types';

const STORAGE_KEYS = {
  COURSES: 'academic_courses',
  ASSIGNMENTS: 'academic_assignments',
  EVENTS: 'academic_events',
  STUDY_SESSIONS: 'academic_study_sessions',
  SETTINGS: 'academic_settings',
};

// Generic storage helpers with type safety
function getFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error reading ${key} from storage:`, error);
    return defaultValue;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error saving ${key} to storage:`, error);
  }
}

// Courses
export function getCourses(): Course[] {
  return getFromStorage(STORAGE_KEYS.COURSES, []);
}

export function saveCourses(courses: Course[]): void {
  saveToStorage(STORAGE_KEYS.COURSES, courses);
}

// Assignments
export function getAssignments(): Assignment[] {
  const assignments = getFromStorage<Assignment[]>(STORAGE_KEYS.ASSIGNMENTS, []);
  // Convert date strings back to Date objects
  return assignments.map(a => ({
    ...a,
    dueDate: new Date(a.dueDate),
  }));
}

export function saveAssignments(assignments: Assignment[]): void {
  saveToStorage(STORAGE_KEYS.ASSIGNMENTS, assignments);
}

// Events
export function getEvents(): CalendarEvent[] {
  const events = getFromStorage<CalendarEvent[]>(STORAGE_KEYS.EVENTS, []);
  return events.map(e => ({
    ...e,
    startDate: new Date(e.startDate),
    endDate: new Date(e.endDate),
  }));
}

export function saveEvents(events: CalendarEvent[]): void {
  saveToStorage(STORAGE_KEYS.EVENTS, events);
}

// Study Sessions
export function getStudySessions(): StudySession[] {
  const sessions = getFromStorage<StudySession[]>(STORAGE_KEYS.STUDY_SESSIONS, []);
  return sessions.map(s => ({
    ...s,
    startTime: new Date(s.startTime),
    endTime: s.endTime ? new Date(s.endTime) : undefined,
  }));
}

export function saveStudySessions(sessions: StudySession[]): void {
  saveToStorage(STORAGE_KEYS.STUDY_SESSIONS, sessions);
}

// Settings
export function getSettings(): UserSettings {
  const settings = getFromStorage<UserSettings>(STORAGE_KEYS.SETTINGS, {
    name: '',
    theme: 'light',
    defaultStudyDuration: 25,
  });
  
  return {
    ...settings,
    semesterStart: settings.semesterStart ? new Date(settings.semesterStart) : undefined,
    semesterEnd: settings.semesterEnd ? new Date(settings.semesterEnd) : undefined,
  };
}

export function saveSettings(settings: UserSettings): void {
  saveToStorage(STORAGE_KEYS.SETTINGS, settings);
}
