export type EventCategory = 'academic' | 'assignment' | 'study' | 'personal' | 'exam';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type EventStatus = 'upcoming' | 'completed' | 'cancelled';
export type AssignmentStatus = 'not_started' | 'in_progress' | 'submitted' | 'graded';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  category: EventCategory;
  startDate: Date;
  endDate: Date;
  location?: string;
  courseId?: string;
  priority: Priority;
  status: EventStatus;
  color?: string;
  allDay?: boolean;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  instructor: string;
  instructorEmail?: string;
  creditHours: number;
  schedule: ClassSchedule[];
  venue?: string;
  color: string;
}

export interface ClassSchedule {
  day: number; // 0-6 (Sunday-Saturday)
  startTime: string; // "09:00"
  endTime: string; // "10:30"
  venue?: string;
}

export interface Assignment {
  id: string;
  title: string;
  courseId: string;
  dueDate: Date;
  priority: Priority;
  status: AssignmentStatus;
  estimatedHours?: number;
  grade?: number;
  weight?: number;
  description?: string;
}

export interface StudySession {
  id: string;
  courseId?: string;
  topic?: string;
  duration: number; // in minutes
  startTime: Date;
  endTime?: Date;
  completed: boolean;
}

export interface UserSettings {
  name: string;
  studentId?: string;
  semesterStart?: Date;
  semesterEnd?: Date;
  theme: 'light' | 'dark' | 'auto';
  defaultStudyDuration: number; // in minutes
  defaultCurrency?: string;
}

export type TransactionType = 'income' | 'expense';
export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'mobile_money' | 'card' | 'other';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  category: string;
  description: string;
  date: Date;
  paymentMethod: PaymentMethod;
  recurring?: {
    frequency: RecurrenceFrequency;
    endDate?: Date;
  };
  receiptUrl?: string;
  tags?: string[];
  splitWith?: string[];
  isShared?: boolean;
  splitDetails?: ExpenseSplit;
}

export type SplitMethod = 'equal' | 'percentage' | 'custom';

export interface Roommate {
  id: string;
  user_id: string;
  name: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
  move_in_date?: Date;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ExpenseSplit {
  id: string;
  user_id: string;
  transaction_id: string;
  is_shared: boolean;
  split_method: SplitMethod;
  total_amount: number;
  /** Who fronted the money. null / 'You' means the current user paid. */
  paid_by?: string | null;
  notes?: string | null;
  participants: SplitParticipant[];
  created_at: Date;
}

export interface SplitParticipant {
  id: string;
  split_id: string;
  roommate_id?: string;
  participant_name: string;
  amount_owed: number;
  amount_paid: number;
  is_settled: boolean;
  settled_at?: Date;
  created_at: Date;
}

export interface Settlement {
  id: string;
  user_id: string;
  payer_name: string;
  payee_name: string;
  amount: number;
  currency: string;
  payment_method?: string;
  notes?: string;
  settlement_date: Date;
  created_at: Date;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringExpenseParticipant {
  id: string;
  recurring_expense_id: string;
  roommate_id?: string;
  participant_name: string;
  amount_owed: number;
  created_at: Date;
}

export interface RecurringExpense {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  currency: string;
  frequency: RecurringFrequency;
  start_date: Date;
  end_date?: Date;
  next_occurrence: Date;
  split_method: SplitMethod;
  is_active: boolean;
  category?: string;
  notes?: string;
  created_at: Date;
  updated_at: Date;
  participants?: RecurringExpenseParticipant[];
}

export interface BudgetCategory {
  budgeted: number;
  spent: number;
  percentage: number;
}

export interface MonthlyBudget {
  id: string;
  month: Date;
  categories: Record<string, BudgetCategory>;
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
}

export interface FinancialGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: Date;
  priority: Priority;
  category: string;
  description?: string;
}

// Study Plan Types
export interface Topic {
  id: string;
  courseId: string;
  name: string;
  subtopics?: Topic[];
  masteryLevel: number; // 0-100
  lastReviewed?: Date;
  reviewCount: number;
  timeSpent: number; // minutes
  nextReviewDate?: Date;
  notes: string;
  resources: string[];
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface StudyPlan {
  id: string;
  name: string;
  type: 'exam_prep' | 'assignment' | 'semester_plan' | 'topic_mastery';
  courseId: string;
  startDate: Date;
  endDate: Date;
  goalDescription: string;
  dailySchedule: DailyStudyBlock[];
  totalEstimatedHours: number;
  status: 'active' | 'completed' | 'paused';
}

export interface DailyStudyBlock {
  date: Date;
  topicId: string;
  duration: number; // minutes
  technique: string;
  completed: boolean;
}

export interface StudySessionLog {
  id: string;
  topicId: string;
  startTime: Date;
  endTime: Date;
  duration: number; // minutes
  technique: string;
  location?: string;
  focusQuality: number; // 1-5
  understandingRating: number; // 1-5
  notes: string;
  distractions: string[];
}

// Favorite Locations Types
export interface Location {
  id: string;
  name: string;
  nickname?: string;
  type: 'on_campus' | 'off_campus' | 'home' | 'other';
  address: string;
  building?: string;
  roomNumber?: string;
  mapLink?: string;
  operatingHours?: {
    [key: string]: { open: string; close: string };
  };
  amenities: {
    wifi: boolean;
    wifiQuality?: number; // 1-5
    powerOutlets: 'plentiful' | 'limited' | 'none';
    printing: boolean;
    whiteboard: boolean;
    seating: 'comfortable' | 'standard' | 'basic';
    naturalLight: boolean;
    foodAllowed: boolean;
  };
  capacity: 'solo' | 'small_group' | 'large_group';
  noiseLevel: 'silent' | 'quiet' | 'moderate' | 'noisy';
  bestFor: string[]; // ['deep_focus', 'group_work', 'reading']
  personalNotes: string;
  photos: string[];
  isFavorite: boolean;
  rating?: number; // 1-5
  checkInCount: number;
  totalStudyHours: number;
  productivityScore?: number;
  lastVisited?: Date;
}

export interface CheckIn {
  id: string;
  locationId: string;
  startTime: Date;
  endTime?: Date;
  studySessionId?: string;
  notes?: string;
}

// Study Timer Types
export type FocusModeType = 'deep_focus' | 'light_study' | 'quick_review' | 'group_study' | 'creative' | 'reading';

export interface FocusMode {
  id: FocusModeType;
  name: string;
  description: string;
  focusDuration: number; // minutes
  breakDuration: number; // minutes
  longBreakDuration: number; // minutes
  sessionsUntilLongBreak: number;
  color: string;
  icon: string;
}

export interface TimerSession {
  id: string;
  focusMode: FocusModeType;
  courseId?: string;
  topicId?: string;
  locationId?: string;
  startTime: Date;
  endTime?: Date;
  plannedDuration: number; // minutes
  actualDuration: number; // minutes
  completed: boolean;
  interrupted: boolean;
  focusQuality?: number; // 1-5
  notes?: string;
  tags?: string[];
}

export interface TimerSettings {
  defaultMode: FocusModeType;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  dailyGoal: number; // minutes
  customModes: FocusMode[];
}

// Bible Verses & Inspiration Types
export type BibleTranslation = 'NIV' | 'KJV' | 'ESV' | 'NLT' | 'MSG' | 'NKJV';
export type VerseTheme = 'academic' | 'wisdom' | 'stress' | 'perseverance' | 'discipline' | 'purpose' | 'strength' | 'time' | 'rest' | 'gratitude' | 'financial' | 'courage';
export type VerseSituation = 'exam' | 'morning' | 'evening' | 'study' | 'anxiety' | 'success' | 'failure' | 'overwhelmed' | 'procrastination' | 'tired';

export interface BibleVerse {
  id: string;
  text: string;
  reference: {
    book: string;
    chapter: number;
    verse: string;
  };
  translation: BibleTranslation;
  themes: VerseTheme[];
  situations: VerseSituation[];
  isFavorite: boolean;
  timesViewed: number;
  lastViewed?: Date;
}

export interface MotivationalQuote {
  id: string;
  text: string;
  author: string;
  categories: string[];
  source?: string;
  isFavorite: boolean;
  timesViewed: number;
}

export interface VerseReflection {
  id: string;
  verseId: string;
  date: Date;
  reflectionText: string;
  mood?: string;
  insights?: string[];
  isPrivate: boolean;
}

export interface VerseCollection {
  id: string;
  name: string;
  description: string;
  verseIds: string[];
  createdDate: Date;
  isPublic: boolean;
}

export interface InspirationPreferences {
  preferredTranslation: BibleTranslation;
  notificationTimes: string[];
  notificationsEnabled: boolean;
  displayFormat: 'large_card' | 'compact' | 'sidebar' | 'carousel';
  showMotivationalQuotes: boolean;
  preferredThemes: VerseTheme[];
  excludedThemes?: VerseTheme[];
  backgroundImagesEnabled: boolean;
}

// Timetable Types
export interface TimetableEntry {
  id: string;
  user_id: string;
  course_id?: string;
  title: string;
  day_of_week: number; // 0-6 (Sunday-Saturday)
  start_time: string; // "09:00"
  end_time: string; // "10:30"
  venue?: string;
  color: string;
  is_recurring: boolean;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}
