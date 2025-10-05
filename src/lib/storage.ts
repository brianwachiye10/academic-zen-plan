import { Course, Assignment, CalendarEvent, StudySession, UserSettings, Transaction, MonthlyBudget, FinancialGoal, Topic, StudyPlan, StudySessionLog, Location, CheckIn, TimerSession, TimerSettings, BibleVerse, MotivationalQuote, VerseReflection, VerseCollection, InspirationPreferences } from '@/types';

const STORAGE_KEYS = {
  COURSES: 'academic_courses',
  ASSIGNMENTS: 'academic_assignments',
  EVENTS: 'academic_events',
  STUDY_SESSIONS: 'academic_study_sessions',
  SETTINGS: 'academic_settings',
  TRANSACTIONS: 'academic_transactions',
  BUDGETS: 'academic_budgets',
  FINANCIAL_GOALS: 'academic_financial_goals',
  TOPICS: 'academic_topics',
  STUDY_PLANS: 'academic_study_plans',
  STUDY_SESSION_LOGS: 'academic_study_session_logs',
  LOCATIONS: 'academic_locations',
  CHECKINS: 'academic_checkins',
  TIMER_SESSIONS: 'academic_timer_sessions',
  TIMER_SETTINGS: 'academic_timer_settings',
  BIBLE_VERSES: 'academic_bible_verses',
  MOTIVATIONAL_QUOTES: 'academic_motivational_quotes',
  VERSE_REFLECTIONS: 'academic_verse_reflections',
  VERSE_COLLECTIONS: 'academic_verse_collections',
  INSPIRATION_PREFERENCES: 'academic_inspiration_preferences',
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

// Transactions
export function getTransactions(): Transaction[] {
  const transactions = getFromStorage<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
  return transactions.map(t => ({
    ...t,
    date: new Date(t.date),
    recurring: t.recurring?.endDate ? {
      ...t.recurring,
      endDate: new Date(t.recurring.endDate)
    } : t.recurring
  }));
}

export function saveTransactions(transactions: Transaction[]): void {
  saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);
}

// Budgets
export function getBudgets(): MonthlyBudget[] {
  const budgets = getFromStorage<MonthlyBudget[]>(STORAGE_KEYS.BUDGETS, []);
  return budgets.map(b => ({
    ...b,
    month: new Date(b.month)
  }));
}

export function saveBudgets(budgets: MonthlyBudget[]): void {
  saveToStorage(STORAGE_KEYS.BUDGETS, budgets);
}

// Financial Goals
export function getFinancialGoals(): FinancialGoal[] {
  const goals = getFromStorage<FinancialGoal[]>(STORAGE_KEYS.FINANCIAL_GOALS, []);
  return goals.map(g => ({
    ...g,
    deadline: new Date(g.deadline)
  }));
}

export function saveFinancialGoals(goals: FinancialGoal[]): void {
  saveToStorage(STORAGE_KEYS.FINANCIAL_GOALS, goals);
}

// Topics
export function getTopics(): Topic[] {
  const topics = getFromStorage<Topic[]>(STORAGE_KEYS.TOPICS, []);
  return topics.map(t => ({
    ...t,
    lastReviewed: t.lastReviewed ? new Date(t.lastReviewed) : undefined,
    nextReviewDate: t.nextReviewDate ? new Date(t.nextReviewDate) : undefined,
  }));
}

export function saveTopics(topics: Topic[]): void {
  saveToStorage(STORAGE_KEYS.TOPICS, topics);
}

// Study Plans
export function getStudyPlans(): StudyPlan[] {
  const plans = getFromStorage<StudyPlan[]>(STORAGE_KEYS.STUDY_PLANS, []);
  return plans.map(p => ({
    ...p,
    startDate: new Date(p.startDate),
    endDate: new Date(p.endDate),
    dailySchedule: p.dailySchedule.map(d => ({
      ...d,
      date: new Date(d.date)
    }))
  }));
}

export function saveStudyPlans(plans: StudyPlan[]): void {
  saveToStorage(STORAGE_KEYS.STUDY_PLANS, plans);
}

// Study Session Logs
export function getStudySessionLogs(): StudySessionLog[] {
  const logs = getFromStorage<StudySessionLog[]>(STORAGE_KEYS.STUDY_SESSION_LOGS, []);
  return logs.map(l => ({
    ...l,
    startTime: new Date(l.startTime),
    endTime: new Date(l.endTime),
  }));
}

export function saveStudySessionLogs(logs: StudySessionLog[]): void {
  saveToStorage(STORAGE_KEYS.STUDY_SESSION_LOGS, logs);
}

// Locations
export function getLocations(): Location[] {
  const locations = getFromStorage<Location[]>(STORAGE_KEYS.LOCATIONS, []);
  return locations.map(l => ({
    ...l,
    lastVisited: l.lastVisited ? new Date(l.lastVisited) : undefined,
  }));
}

export function saveLocations(locations: Location[]): void {
  saveToStorage(STORAGE_KEYS.LOCATIONS, locations);
}

// Check-ins
export function getCheckIns(): CheckIn[] {
  const checkIns = getFromStorage<CheckIn[]>(STORAGE_KEYS.CHECKINS, []);
  return checkIns.map(c => ({
    ...c,
    startTime: new Date(c.startTime),
    endTime: c.endTime ? new Date(c.endTime) : undefined,
  }));
}

export function saveCheckIns(checkIns: CheckIn[]): void {
  saveToStorage(STORAGE_KEYS.CHECKINS, checkIns);
}

// Timer Sessions
export function getTimerSessions(): TimerSession[] {
  const sessions = getFromStorage<TimerSession[]>(STORAGE_KEYS.TIMER_SESSIONS, []);
  return sessions.map(s => ({
    ...s,
    startTime: new Date(s.startTime),
    endTime: s.endTime ? new Date(s.endTime) : undefined,
  }));
}

export function saveTimerSessions(sessions: TimerSession[]): void {
  saveToStorage(STORAGE_KEYS.TIMER_SESSIONS, sessions);
}

// Timer Settings
export function getTimerSettings(): TimerSettings {
  return getFromStorage<TimerSettings>(STORAGE_KEYS.TIMER_SETTINGS, {
    defaultMode: 'deep_focus',
    autoStartBreaks: false,
    autoStartPomodoros: false,
    soundEnabled: true,
    notificationsEnabled: true,
    dailyGoal: 120, // 2 hours
    customModes: [],
  });
}

export function saveTimerSettings(settings: TimerSettings): void {
  saveToStorage(STORAGE_KEYS.TIMER_SETTINGS, settings);
}

// Bible Verses
export function getBibleVerses(): BibleVerse[] {
  const verses = getFromStorage<BibleVerse[]>(STORAGE_KEYS.BIBLE_VERSES, []);
  return verses.map(v => ({
    ...v,
    lastViewed: v.lastViewed ? new Date(v.lastViewed) : undefined,
  }));
}

export function saveBibleVerses(verses: BibleVerse[]): void {
  saveToStorage(STORAGE_KEYS.BIBLE_VERSES, verses);
}

// Motivational Quotes
export function getMotivationalQuotes(): MotivationalQuote[] {
  return getFromStorage(STORAGE_KEYS.MOTIVATIONAL_QUOTES, []);
}

export function saveMotivationalQuotes(quotes: MotivationalQuote[]): void {
  saveToStorage(STORAGE_KEYS.MOTIVATIONAL_QUOTES, quotes);
}

// Verse Reflections
export function getVerseReflections(): VerseReflection[] {
  const reflections = getFromStorage<VerseReflection[]>(STORAGE_KEYS.VERSE_REFLECTIONS, []);
  return reflections.map(r => ({
    ...r,
    date: new Date(r.date),
  }));
}

export function saveVerseReflections(reflections: VerseReflection[]): void {
  saveToStorage(STORAGE_KEYS.VERSE_REFLECTIONS, reflections);
}

// Verse Collections
export function getVerseCollections(): VerseCollection[] {
  const collections = getFromStorage<VerseCollection[]>(STORAGE_KEYS.VERSE_COLLECTIONS, []);
  return collections.map(c => ({
    ...c,
    createdDate: new Date(c.createdDate),
  }));
}

export function saveVerseCollections(collections: VerseCollection[]): void {
  saveToStorage(STORAGE_KEYS.VERSE_COLLECTIONS, collections);
}

// Inspiration Preferences
export function getInspirationPreferences(): InspirationPreferences {
  return getFromStorage<InspirationPreferences>(STORAGE_KEYS.INSPIRATION_PREFERENCES, {
    preferredTranslation: 'NIV',
    notificationTimes: ['07:00', '12:00', '21:00'],
    notificationsEnabled: true,
    displayFormat: 'large_card',
    showMotivationalQuotes: true,
    preferredThemes: [],
    backgroundImagesEnabled: true,
  });
}

export function saveInspirationPreferences(preferences: InspirationPreferences): void {
  saveToStorage(STORAGE_KEYS.INSPIRATION_PREFERENCES, preferences);
}
