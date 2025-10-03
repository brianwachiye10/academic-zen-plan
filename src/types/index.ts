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
