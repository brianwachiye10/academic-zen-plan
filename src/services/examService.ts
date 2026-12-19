import { supabase } from '@/integrations/supabase/client';
import { Course } from '@/types';
import {
  Exam,
  ExamInput,
  buildSampleExams,
  decodeExamDetails,
  encodeExamDetails,
  validateExamInput,
} from '@/lib/examUtils';

/**
 * Exams are stored in the existing `calendar_events` table with category 'exam',
 * so the Calendar page and Dashboard (which read that table) show them automatically.
 * Seat / type / weight / rules are encoded into `description` (see lib/examUtils).
 *
 * Reads fall back to a per-user localStorage cache if the network request fails.
 * Writes always go to the backend: a failed write throws instead of being queued.
 */

const CACHE_PREFIX = 'exam-cache:v1:';

type CalendarRow = {
  id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  course_id: string | null;
};

interface CachedExam extends Omit<Exam, 'startDate' | 'endDate'> {
  startDate: string;
  endDate: string;
}

export interface ExamsResult {
  exams: Exam[];
  /** True when the backend was unreachable and the local cache was used. */
  offline: boolean;
}

const rowToExam = (row: CalendarRow): Exam => {
  const details = decodeExamDetails(row.description, row.title);
  return {
    id: row.id,
    courseId: row.course_id ?? undefined,
    title: row.title,
    examType: details.examType,
    startDate: new Date(row.start_time),
    endDate: new Date(row.end_time),
    venue: row.location ?? '',
    seatNumber: details.seatNumber,
    weight: details.weight,
    allowedMaterials: details.allowedMaterials,
    notes: details.notes,
  };
};

const inputToRow = (input: ExamInput) => ({
  title: input.title.trim(),
  description: encodeExamDetails(input),
  event_type: 'exam',
  category: 'exam',
  // 'high' is the highest value the table's CHECK constraint allows.
  priority: 'high',
  start_time: input.startDate.toISOString(),
  end_time: input.endDate.toISOString(),
  location: input.venue.trim() || null,
  course_id: input.courseId || null,
});

// ---- local cache ----------------------------------------------------------

const getUserId = async (): Promise<string | null> => {
  // getSession reads the stored session, so it works offline (getUser hits the network).
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
};

const readCache = (userId: string | null): Exam[] | null => {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedExam[];
    if (!Array.isArray(parsed)) return null;
    return parsed.map(e => ({ ...e, startDate: new Date(e.startDate), endDate: new Date(e.endDate) }));
  } catch {
    return null;
  }
};

const writeCache = (userId: string | null, exams: Exam[]): void => {
  if (!userId) return;
  try {
    const serialisable: CachedExam[] = exams.map(e => ({
      ...e,
      startDate: e.startDate.toISOString(),
      endDate: e.endDate.toISOString(),
    }));
    localStorage.setItem(CACHE_PREFIX + userId, JSON.stringify(serialisable));
  } catch {
    // Cache is best-effort (quota / private mode); the backend stays the source of truth.
  }
};

/** Apply a change to an existing cache. A missing cache is left alone so it never goes partial. */
const patchCache = (userId: string | null, change: (exams: Exam[]) => Exam[]): void => {
  const current = readCache(userId);
  if (current) writeCache(userId, change(current));
};

// ---- public API -----------------------------------------------------------

export const getExamsDetailed = async (): Promise<ExamsResult> => {
  const userId = await getUserId();
  try {
    const { data, error } = await supabase
      .from('calendar_events')
      .select('*')
      .eq('category', 'exam')
      .order('start_time', { ascending: true });
    if (error) throw error;

    const exams = ((data ?? []) as CalendarRow[]).map(rowToExam);
    writeCache(userId, exams);
    return { exams, offline: false };
  } catch (error) {
    const cached = readCache(userId);
    if (cached) return { exams: cached, offline: true };
    throw error;
  }
};

export const getExams = async (): Promise<Exam[]> => (await getExamsDetailed()).exams;

export const createExam = async (input: ExamInput): Promise<Exam> => {
  const invalid = validateExamInput(input);
  if (invalid) throw new Error(invalid);

  const userId = await getUserId();
  if (!userId) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('calendar_events')
    .insert({ id: crypto.randomUUID(), user_id: userId, ...inputToRow(input) })
    .select()
    .single();
  if (error) throw error;

  const exam = rowToExam(data as CalendarRow);
  patchCache(userId, exams => [...exams, exam]);
  return exam;
};

export const updateExam = async (id: string, input: ExamInput): Promise<Exam> => {
  const invalid = validateExamInput(input);
  if (invalid) throw new Error(invalid);

  const userId = await getUserId();
  if (!userId) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('calendar_events')
    .update(inputToRow(input))
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;

  const exam = rowToExam(data as CalendarRow);
  patchCache(userId, exams => exams.map(e => (e.id === id ? exam : e)));
  return exam;
};

export const deleteExam = async (id: string): Promise<void> => {
  const userId = await getUserId();
  if (!userId) throw new Error('Not authenticated');

  const { error } = await supabase.from('calendar_events').delete().eq('id', id);
  if (error) throw error;

  patchCache(userId, exams => exams.filter(e => e.id !== id));
};

export interface SeedResult {
  created: Exam[];
  /** Samples skipped because an exam with the same title already exists. */
  skipped: number;
  failed: number;
}

/**
 * Adds the sample exams to the schedule (and therefore the Calendar and Dashboard).
 * Safe to click repeatedly: samples that already exist are skipped. A partial failure
 * still returns what was created; if nothing could be created the error is thrown.
 */
export const seedSampleExams = async (courses: Array<Pick<Course, 'id' | 'code'>> = []): Promise<SeedResult> => {
  const existingTitles = new Set((await getExams()).map(e => e.title.trim().toLowerCase()));

  const created: Exam[] = [];
  let skipped = 0;
  let failed = 0;
  let lastError: unknown;

  for (const sample of buildSampleExams(new Date(), courses)) {
    if (existingTitles.has(sample.title.trim().toLowerCase())) {
      skipped++;
      continue;
    }
    try {
      created.push(await createExam(sample));
    } catch (error) {
      failed++;
      lastError = error;
    }
  }

  if (created.length === 0 && failed > 0) throw lastError;
  return { created, skipped, failed };
};

export const ExamService = { getExams, getExamsDetailed, createExam, updateExam, deleteExam, seedSampleExams };
