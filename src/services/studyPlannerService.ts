import { featureSupabase as supabase } from "@/integrations/supabase/featureClient";
import { DataService } from "@/services/dataService";
import type { Assignment } from "@/types";
import type { TimetableEntry } from "@/services/timetableService";
import {
  isQuietHourActive,
  type QuietHoursPreferences,
} from "@/services/notificationService";

export type PlannedSessionStatus = "pending" | "completed" | "missed";
export type PlannedSessionSource = "manual" | "auto_suggested";

export function isPlannedStudySessionsUnavailable(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("code" in error)) return false;
  return ["42P01", "PGRST205"].includes(String(error.code));
}

export interface PlannedStudySession {
  id: string;
  user_id: string;
  title: string;
  course_id: string | null;
  assignment_id: string | null;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: PlannedSessionStatus;
  source: PlannedSessionSource;
  created_at: string;
}

export type PlannedStudySessionInput = Omit<
  PlannedStudySession,
  "user_id" | "created_at"
>;

export interface StudySchedulerContext {
  assignments: Assignment[];
  timetable: TimetableEntry[];
  quietHours: QuietHoursPreferences;
}

const DEFAULT_QUIET_HOURS: QuietHoursPreferences = {
  quiet_hours_enabled: false,
  quiet_hours_start: "22:00",
  quiet_hours_end: "07:00",
};

async function getCurrentUserId(): Promise<string> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) throw new Error("You must be signed in to manage study sessions.");
  return user.id;
}

export async function getPlannedStudySessions(): Promise<PlannedStudySession[]> {
  try {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase
      .from("planned_study_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("start_time", { ascending: true });

    if (error) throw error;
    return data as PlannedStudySession[];
  } catch (error) {
    console.warn("Planned study sessions are unavailable; continuing with an empty schedule:", error);
    return [];
  }
}

export async function createPlannedStudySessions(
  sessions: PlannedStudySessionInput[],
): Promise<PlannedStudySession[]> {
  if (sessions.length === 0) return [];
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from("planned_study_sessions")
    .insert(sessions.map((session) => ({ ...session, user_id: userId })))
    .select("*");

  if (error) throw error;
  return data as PlannedStudySession[];
}

export async function updatePlannedStudySession(
  sessionId: string,
  updates: Partial<Pick<
    PlannedStudySession,
    "start_time" | "end_time" | "duration_minutes" | "status"
  >>,
): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await supabase
    .from("planned_study_sessions")
    .update(updates)
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function getStudySchedulerContext(): Promise<StudySchedulerContext> {
  const userId = await getCurrentUserId();
  const loadQuietHours = async (): Promise<QuietHoursPreferences> => {
    try {
      const { data, error } = await supabase
        .from("notification_preferences")
        .select("quiet_hours_enabled, quiet_hours_start, quiet_hours_end, quiet_hours_timezone")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        console.warn("Quiet Hours preferences unavailable; using default schedule:", error);
        return DEFAULT_QUIET_HOURS;
      }
      if (!data) return DEFAULT_QUIET_HOURS;
      return {
        quiet_hours_enabled: data.quiet_hours_enabled,
        quiet_hours_start: data.quiet_hours_start,
        quiet_hours_end: data.quiet_hours_end,
        quiet_hours_timezone: data.quiet_hours_timezone,
      };
    } catch (error) {
      console.warn("Quiet Hours preferences unavailable; using default schedule:", error);
      return DEFAULT_QUIET_HOURS;
    }
  };

  const [assignments, timetableResult, quietHours] = await Promise.all([
    DataService.getAssignments(),
    supabase
      .from("timetable_entries")
      .select("*")
      .eq("user_id", userId),
    loadQuietHours(),
  ]);

  if (timetableResult.error) throw timetableResult.error;

  return {
    assignments,
    timetable: timetableResult.data,
    quietHours,
  };
}

function parseClock(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function toLocalDateTime(day: Date, minutes: number): Date {
  const result = new Date(day);
  result.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return result;
}

function getAssignmentDeadline(assignment: Assignment): Date {
  const deadline = new Date(assignment.dueDate);
  if (
    deadline.getHours() === 0 &&
    deadline.getMinutes() === 0 &&
    deadline.getSeconds() === 0
  ) {
    deadline.setHours(23, 59, 59, 999);
  }
  return deadline;
}

function ceilToQuarterHour(date: Date): Date {
  const result = new Date(date);
  result.setSeconds(0, 0);
  const minutes = result.getMinutes();
  result.setMinutes(Math.ceil(minutes / 15) * 15);
  return result;
}

function overlaps(
  start: Date,
  end: Date,
  intervalStart: Date,
  intervalEnd: Date,
): boolean {
  return start < intervalEnd && end > intervalStart;
}

function isWithinQuietHours(
  start: Date,
  end: Date,
  preferences: QuietHoursPreferences,
): boolean {
  for (let cursor = new Date(start); cursor < end; cursor.setMinutes(cursor.getMinutes() + 15)) {
    if (isQuietHourActive(preferences, cursor)) return true;
  }
  return false;
}

function findNextAvailableSlot({
  after,
  before,
  durationMinutes,
  timetable,
  existingSessions,
  quietHours,
  maxDays,
}: {
  after: Date;
  before: Date;
  durationMinutes: number;
  timetable: TimetableEntry[];
  existingSessions: PlannedStudySessionInput[];
  quietHours: QuietHoursPreferences;
  maxDays?: number;
}): { start: Date; end: Date; duration: number } | null {
  const day = new Date(after);
  day.setHours(0, 0, 0, 0);
  const lastDay = new Date(before);
  lastDay.setHours(0, 0, 0, 0);
  let daysChecked = 0;

  while (day <= lastDay && (maxDays === undefined || daysChecked < maxDays)) {
    const weekday = day.getDay();
    const classIntervals = timetable
      .filter((entry) => entry.day_of_week === weekday)
      .flatMap((entry) => {
        const start = parseClock(entry.start_time);
        const end = parseClock(entry.end_time);
        return start === null || end === null || end <= start
          ? []
          : [{ start: toLocalDateTime(day, start), end: toLocalDateTime(day, end) }];
      });

    const todayStart = toLocalDateTime(day, 8 * 60);
    const todayEnd = toLocalDateTime(day, 21 * 60);
    let candidate = ceilToQuarterHour(
      new Date(Math.max(todayStart.getTime(), after.getTime())),
    );

    while (candidate.getTime() + durationMinutes * 60_000 <= todayEnd.getTime()) {
      const end = new Date(candidate.getTime() + durationMinutes * 60_000);
      if (end > before) break;

      const conflictsWithClass = classIntervals.some((interval) =>
        overlaps(candidate, end, interval.start, interval.end),
      );
      const conflictsWithSession = existingSessions.some((session) =>
        session.status !== "missed" &&
        overlaps(candidate, end, new Date(session.start_time), new Date(session.end_time)),
      );

      if (
        !conflictsWithClass &&
        !conflictsWithSession &&
        !isWithinQuietHours(candidate, end, quietHours)
      ) {
        return { start: candidate, end, duration: durationMinutes };
      }

      candidate = new Date(candidate.getTime() + 15 * 60_000);
    }

    day.setDate(day.getDate() + 1);
    daysChecked += 1;
  }

  return null;
}

export function buildAutoFitStudySessions(
  context: StudySchedulerContext,
  existingSessions: PlannedStudySession[],
  now = new Date(),
): PlannedStudySessionInput[] {
  const weekEnd = new Date(now);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const pendingAssignments = context.assignments
    .filter((assignment) => {
      const due = getAssignmentDeadline(assignment);
      return !["submitted", "graded"].includes(assignment.status) && due > now;
    })
    .sort((a, b) => getAssignmentDeadline(a).getTime() - getAssignmentDeadline(b).getTime());

  const scheduledAssignmentIds = new Set(
    existingSessions
      .filter((session) => session.status === "pending" && session.assignment_id)
      .map((session) => session.assignment_id),
  );
  const occupiedSessions: PlannedStudySessionInput[] = existingSessions;
  const recommendations: PlannedStudySessionInput[] = [];

  for (const assignment of pendingAssignments) {
    if (scheduledAssignmentIds.has(assignment.id)) continue;
    const deadline = getAssignmentDeadline(assignment);
    const boundary = new Date(Math.min(deadline.getTime(), weekEnd.getTime()));
    const slot = findNextAvailableSlot({
      after: now,
      before: boundary,
      durationMinutes: 45,
      timetable: context.timetable,
      existingSessions: occupiedSessions,
      quietHours: context.quietHours,
      maxDays: 7,
    }) ?? findNextAvailableSlot({
      after: now,
      before: boundary,
      durationMinutes: 30,
      timetable: context.timetable,
      existingSessions: occupiedSessions,
      quietHours: context.quietHours,
      maxDays: 7,
    });

    if (!slot) continue;
    const session: PlannedStudySessionInput = {
      id: crypto.randomUUID(),
      title: `Study: ${assignment.title}`,
      course_id: assignment.courseId || null,
      assignment_id: assignment.id,
      start_time: slot.start.toISOString(),
      end_time: slot.end.toISOString(),
      duration_minutes: slot.duration,
      status: "pending",
      source: "auto_suggested",
    };
    recommendations.push(session);
    occupiedSessions.push(session);
    scheduledAssignmentIds.add(assignment.id);
  }

  return recommendations;
}

export function buildMissedSessionReschedules(
  context: StudySchedulerContext,
  sessions: PlannedStudySession[],
  now = new Date(),
): Array<{ sessionId: string; start_time: string; end_time: string }> {
  const assignmentsById = new Map(
    context.assignments.map((assignment) => [assignment.id, assignment]),
  );
  const occupiedSessions: PlannedStudySessionInput[] = sessions.filter(
    (session) => session.status !== "missed",
  );
  const reschedules: Array<{ sessionId: string; start_time: string; end_time: string }> = [];
  const missedSessions = sessions
    .filter((session) => session.status === "missed")
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  for (const session of missedSessions) {
    const assignment = session.assignment_id
      ? assignmentsById.get(session.assignment_id)
      : undefined;
    const fallbackDeadline = new Date(now);
    fallbackDeadline.setDate(fallbackDeadline.getDate() + 7);
    const deadline = assignment
      ? getAssignmentDeadline(assignment)
      : fallbackDeadline;
    if (deadline <= now) continue;

    const slot = findNextAvailableSlot({
      after: now,
      before: deadline,
      durationMinutes: session.duration_minutes,
      timetable: context.timetable,
      existingSessions: occupiedSessions,
      quietHours: context.quietHours,
    });
    if (!slot) continue;

    const updatedSession: PlannedStudySessionInput = {
      id: session.id,
      title: session.title,
      course_id: session.course_id,
      assignment_id: session.assignment_id,
      start_time: slot.start.toISOString(),
      end_time: slot.end.toISOString(),
      duration_minutes: slot.duration,
      status: "pending",
      source: session.source,
    };
    occupiedSessions.push(updatedSession);
    reschedules.push({
      sessionId: session.id,
      start_time: updatedSession.start_time,
      end_time: updatedSession.end_time,
    });
  }

  return reschedules;
}
