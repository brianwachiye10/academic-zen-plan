import { differenceInCalendarDays, format } from 'date-fns';
import { Course } from '@/types';

export type ExamType = 'final' | 'midterm' | 'practical' | 'oral';

export const EXAM_TYPES: ExamType[] = ['final', 'midterm', 'practical', 'oral'];

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  final: 'Final Exam',
  midterm: 'Midterm/CAT',
  practical: 'Practical Lab',
  oral: 'Oral',
};

export interface Exam {
  id: string;
  courseId?: string;
  title: string;
  examType: ExamType;
  startDate: Date;
  endDate: Date;
  venue: string;
  seatNumber: string;
  /** Share of the final grade, 0-100. */
  weight?: number;
  /** Rules / allowed materials shown as badges, e.g. "Scientific Calculator Allowed". */
  allowedMaterials: string[];
  notes: string;
}

export type ExamInput = Omit<Exam, 'id'>;

export const COMMON_EXAM_RULES = [
  'Scientific Calculator Allowed',
  'Student ID Required',
  'Open Book',
  'Formula Sheet Allowed',
  'Dictionary Allowed',
  'No Phones',
];

// ---------------------------------------------------------------------------
// Storage format
//
// calendar_events has no columns for seat / type / weight / rules, so they are
// stored as a readable first line of `description`, followed by free-text notes:
//
//   [Exam] Type: Final Exam | Seat: A12 | Weight: 40% | Rules: Open Book; Student ID Required
//
//   <notes...>
//
// The line stays human-readable on the Calendar page and works with the
// existing schema (no migration needed).
// ---------------------------------------------------------------------------

const HEADER = '[Exam]';

/** Strip the characters the storage format uses as delimiters. */
export const sanitizeField = (value: string): string =>
  value.replace(/[|;\r\n]/g, ' ').replace(/\s+/g, ' ').trim();

export function inferExamType(title: string): ExamType {
  if (/\b(oral|viva)\b/i.test(title)) return 'oral';
  if (/\b(practical|lab)\b/i.test(title)) return 'practical';
  if (/\b(mid[- ]?term|mid|cat|continuous)\b/i.test(title)) return 'midterm';
  return 'final';
}

export interface ExamDetails {
  examType: ExamType;
  seatNumber: string;
  weight?: number;
  allowedMaterials: string[];
  notes: string;
}

export function encodeExamDetails(
  details: Pick<ExamInput, 'examType' | 'seatNumber' | 'weight' | 'allowedMaterials' | 'notes'>
): string {
  const fields = [`Type: ${EXAM_TYPE_LABELS[details.examType]}`];
  const seat = sanitizeField(details.seatNumber || '');
  if (seat) fields.push(`Seat: ${seat}`);
  if (typeof details.weight === 'number' && Number.isFinite(details.weight)) {
    fields.push(`Weight: ${details.weight}%`);
  }
  const rules = (details.allowedMaterials || []).map(sanitizeField).filter(Boolean);
  if (rules.length > 0) fields.push(`Rules: ${rules.join('; ')}`);

  const header = `${HEADER} ${fields.join(' | ')}`;
  const notes = (details.notes || '').trim();
  return notes ? `${header}\n\n${notes}` : header;
}

export function decodeExamDetails(description: string | null | undefined, title: string): ExamDetails {
  const text = (description ?? '').replace(/\r\n/g, '\n');
  const [first = '', ...rest] = text.split('\n');

  // Exams created elsewhere (e.g. the Calendar page) have no header: infer from the title.
  if (!first.startsWith(HEADER)) {
    return { examType: inferExamType(title), seatNumber: '', allowedMaterials: [], notes: text.trim() };
  }

  const details: ExamDetails = {
    examType: inferExamType(title),
    seatNumber: '',
    allowedMaterials: [],
    notes: rest.join('\n').trim(),
  };

  first
    .slice(HEADER.length)
    .split('|')
    .map(part => part.trim())
    .filter(Boolean)
    .forEach(part => {
      const idx = part.indexOf(':');
      if (idx === -1) return;
      const key = part.slice(0, idx).trim().toLowerCase();
      const value = part.slice(idx + 1).trim();
      if (key === 'type') {
        const match = EXAM_TYPES.find(t => EXAM_TYPE_LABELS[t].toLowerCase() === value.toLowerCase());
        if (match) details.examType = match;
      } else if (key === 'seat') {
        details.seatNumber = value;
      } else if (key === 'weight') {
        const n = parseFloat(value);
        if (Number.isFinite(n)) details.weight = n;
      } else if (key === 'rules') {
        details.allowedMaterials = value.split(';').map(v => v.trim()).filter(Boolean);
      }
    });

  return details;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export function validateExamInput(input: ExamInput): string | null {
  if (!input.title.trim()) return 'Please enter an exam title.';
  if (Number.isNaN(input.startDate.getTime()) || Number.isNaN(input.endDate.getTime())) {
    return 'Please choose a valid date and time.';
  }
  if (input.endDate.getTime() <= input.startDate.getTime()) return 'The end time must be after the start time.';
  if (input.weight !== undefined && (!Number.isFinite(input.weight) || input.weight < 0 || input.weight > 100)) {
    return 'Grade weight must be between 0 and 100.';
  }
  return null;
}

// ---------------------------------------------------------------------------
// Time helpers
// ---------------------------------------------------------------------------

export interface Countdown {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function computeCountdown(target: Date, now: Date): Countdown {
  const totalMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(totalMs / 1000);
  return {
    totalMs,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export type ExamPhase = 'upcoming' | 'in_progress' | 'completed';

export function getExamPhase(exam: Exam, now: Date): ExamPhase {
  if (exam.endDate.getTime() <= now.getTime()) return 'completed';
  if (exam.startDate.getTime() <= now.getTime()) return 'in_progress';
  return 'upcoming';
}

/** The exam the student should be thinking about: in progress, else the soonest upcoming. */
export function getNextExam(exams: Exam[], now: Date): Exam | null {
  const candidates = exams
    .filter(e => getExamPhase(e, now) !== 'completed')
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  return candidates[0] ?? null;
}

export type ExamScope = 'upcoming' | 'past';

export function filterExams(exams: Exam[], scope: ExamScope, type: ExamType | 'all', now: Date): Exam[] {
  const filtered = exams.filter(e => {
    const isPast = getExamPhase(e, now) === 'completed';
    if ((scope === 'past') !== isPast) return false;
    return type === 'all' || e.examType === type;
  });
  // Upcoming: soonest first. Past: most recent first.
  return filtered.sort((a, b) =>
    scope === 'upcoming'
      ? a.startDate.getTime() - b.startDate.getTime()
      : b.startDate.getTime() - a.startDate.getTime()
  );
}

export interface ExamDayGroup {
  key: string; // yyyy-MM-dd (local)
  date: Date;
  exams: Exam[];
}

/** Groups an already-sorted list by local calendar day, preserving order. */
export function groupExamsByDate(exams: Exam[]): ExamDayGroup[] {
  const groups: ExamDayGroup[] = [];
  exams.forEach(exam => {
    const key = format(exam.startDate, 'yyyy-MM-dd');
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.exams.push(exam);
    else groups.push({ key, date: exam.startDate, exams: [exam] });
  });
  return groups;
}

export function formatDuration(start: Date, end: Date): string {
  const totalMinutes = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function relativeDayLabel(date: Date, now: Date): string {
  const diff = differenceInCalendarDays(date, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return diff > 0 ? `In ${diff} days` : `${Math.abs(diff)} days ago`;
}

/** Candidates are expected in the hall this long before the start time. */
export const REPORTING_MINUTES_BEFORE = 15;

export function reportingTime(start: Date, minutesBefore = REPORTING_MINUTES_BEFORE): Date {
  return new Date(start.getTime() - minutesBefore * 60000);
}

export const combineDateAndTime = (date: string, time: string): Date => new Date(`${date}T${time}:00`);
export const toDateInput = (d: Date): string => format(d, 'yyyy-MM-dd');
export const toTimeInput = (d: Date): string => format(d, 'HH:mm');

export const toDateTimeLocalInput = (d: Date): string => format(d, "yyyy-MM-dd'T'HH:mm");

// ---------------------------------------------------------------------------
// Study-tool deep links
// ---------------------------------------------------------------------------

/** Study planner link that pre-fills a revision session for this exam. */
export function buildPlannerHref(exam: Pick<Exam, 'id' | 'courseId'>): string {
  const course = exam.courseId ? `&course=${encodeURIComponent(exam.courseId)}` : '';
  return `/study-planner?exam=${encodeURIComponent(exam.id)}${course}`;
}

/** Study timer link (the timer page is at /study) that opens Deep Focus with the course and exam title pre-selected. */
export function buildTimerHref(exam: Pick<Exam, 'title' | 'courseId'>): string {
  const course = exam.courseId ? `course=${encodeURIComponent(exam.courseId)}&` : '';
  return `/study?${course}focus=deep_focus&label=${encodeURIComponent(exam.title)}`;
}

/**
 * Suggested start for a revision session: tomorrow at 5pm when the exam is at least two
 * calendar days away, otherwise the soonest sensible slot before the exam begins.
 */
export function suggestRevisionSlot(examStart: Date, now: Date): Date {
  const tomorrowEvening = new Date(now);
  tomorrowEvening.setDate(tomorrowEvening.getDate() + 1);
  tomorrowEvening.setHours(17, 0, 0, 0);

  if (examStart.getTime() <= now.getTime() || differenceInCalendarDays(examStart, now) >= 2) {
    return tomorrowEvening;
  }
  // Exam is imminent: next full hour that is at least an hour away...
  const nextSlot = new Date(Math.ceil((now.getTime() + 60 * 60000) / 3_600_000) * 3_600_000);
  if (nextSlot.getTime() < examStart.getTime()) return nextSlot;
  // ...or, if that is too late, start in 15 minutes (rounded up to 5).
  return new Date(Math.ceil((now.getTime() + 15 * 60000) / 300_000) * 300_000);
}

/** Academic year containing a date, assuming the year starts in August (e.g. "2026/2027"). */
export function academicYearFor(date: Date): string {
  const y = date.getFullYear();
  return date.getMonth() >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
}

// ---------------------------------------------------------------------------
// Sample exams (Quick Add)
// ---------------------------------------------------------------------------

export const SAMPLE_EXAM_NOTE = 'Sample exam added with Quick Add. Delete it any time.';

export const isSampleExam = (exam: Pick<Exam, 'notes'>): boolean => exam.notes.startsWith('Sample exam');

const normaliseCode = (code: string): string => code.replace(/\s+/g, '').toLowerCase();

/** Two realistic sample exams, 4 and 9 days from `now`, linked to matching courses when the user has them. */
export function buildSampleExams(now: Date, courses: Array<Pick<Course, 'id' | 'code'>> = []): ExamInput[] {
  const at = (daysAhead: number, hour: number, minute: number): Date => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, minute, 0, 0);
    return d;
  };
  const courseFor = (code: string) => courses.find(c => normaliseCode(c.code) === normaliseCode(code))?.id;

  return [
    {
      courseId: courseFor('CSC 314'),
      title: 'CSC 314: Advanced Algorithms & Data Structures - Final Exam',
      examType: 'final',
      startDate: at(4, 9, 0),
      endDate: at(4, 12, 0),
      venue: 'Science Complex Hall 3',
      seatNumber: 'B-14',
      weight: 60,
      allowedMaterials: ['Scientific Calculator Allowed', 'Formula Sheet Allowed', 'Student ID Required'],
      notes: `${SAMPLE_EXAM_NOTE}\nCovers sorting, graph algorithms and dynamic programming.`,
    },
    {
      courseId: courseFor('MAT 202'),
      title: 'MAT 202: Linear Algebra II - CAT',
      examType: 'midterm',
      startDate: at(9, 14, 0),
      endDate: at(9, 15, 30),
      venue: 'Lecture Theatre B',
      seatNumber: 'A-08',
      weight: 30,
      allowedMaterials: ['Scientific Calculator Allowed', 'Student ID Required', 'No Phones'],
      notes: `${SAMPLE_EXAM_NOTE}\nCovers eigenvalues, diagonalisation and orthogonality.`,
    },
  ];
}
