import { FocusModeType } from '@/types';

/** Parsing for links that other pages (e.g. exam cards) use to open the study tools pre-configured. */

export const FOCUS_MODE_IDS: FocusModeType[] = ['deep_focus', 'light_study', 'quick_review', 'group_study', 'creative', 'reading'];

export interface TimerDeepLink {
  courseId?: string;
  focus?: FocusModeType;
  label?: string;
}

// Ids are UUIDs or short slugs; anything else in the URL is ignored.
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

export const cleanLabel = (raw: string | null | undefined, max = 120): string | undefined => {
  if (!raw) return undefined;
  // eslint-disable-next-line no-control-regex
  const cleaned = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  return cleaned || undefined;
};

export function parseTimerDeepLink(params: URLSearchParams): TimerDeepLink {
  const course = params.get('course')?.trim();
  const focus = params.get('focus')?.trim();
  return {
    courseId: course && SAFE_ID.test(course) ? course : undefined,
    focus: FOCUS_MODE_IDS.find(id => id === focus),
    label: cleanLabel(params.get('label')),
  };
}

export interface PlannerDeepLink {
  examId?: string;
  courseId?: string;
}

export function parsePlannerDeepLink(params: URLSearchParams): PlannerDeepLink {
  const exam = params.get('exam')?.trim();
  const course = params.get('course')?.trim();
  return {
    examId: exam && SAFE_ID.test(exam) ? exam : undefined,
    courseId: course && SAFE_ID.test(course) ? course : undefined,
  };
}
