import { Link } from 'react-router-dom';
import { differenceInCalendarDays, format } from 'date-fns';
import { Armchair, ArrowRight, BookOpen, CalendarClock, GraduationCap, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Course } from '@/types';
import { useNow } from '@/hooks/useNow';
import { Exam, EXAM_TYPE_LABELS, computeCountdown, getExamPhase } from '@/lib/examUtils';
import { cn } from '@/lib/utils';
import { CourseBadge, ExamTypeChip } from '@/components/timetable/examStyles';

interface ExamReadinessCardProps {
  exam: Exam;
  course?: Course;
}

// Complete class strings (not built dynamically) so Tailwind can see them.
const TONES = {
  primary: {
    container: 'border-primary/30 from-primary/10 via-background/80 to-primary/5',
    chip: 'bg-primary/15 text-primary',
    blob: 'bg-primary/10',
  },
  warning: {
    container: 'border-warning/40 from-warning/10 via-background/80 to-warning/5',
    chip: 'bg-warning/15 text-warning',
    blob: 'bg-warning/10',
  },
} as const;

const formatTimeLeft = (hours: number, minutes: number): string =>
  hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

export function ExamReadinessCard({ exam, course }: ExamReadinessCardProps) {
  // Minute resolution is plenty for a dashboard glance, and keeps "starts in 3h 20m" fresh.
  const now = useNow(60_000);
  const phase = getExamPhase(exam, now);
  const inProgress = phase === 'in_progress';
  const dayDiff = differenceInCalendarDays(exam.startDate, now);
  const countdown = computeCountdown(exam.startDate, now);

  const headline = inProgress
    ? 'Exam in progress'
    : dayDiff <= 0
      ? `Upcoming Exam Today · starts in ${formatTimeLeft(countdown.hours, countdown.minutes)}`
      : dayDiff === 1
        ? 'Upcoming Exam Tomorrow'
        : `Upcoming Exam in ${dayDiff} days`;

  // Within 3 days (or underway) the card shifts from calm primary to warning.
  const tone = TONES[inProgress || dayDiff <= 3 ? 'warning' : 'primary'];

  const plannerHref = `/study-planner?exam=${encodeURIComponent(exam.id)}${exam.courseId ? `&course=${encodeURIComponent(exam.courseId)}` : ''}`;

  return (
    <section aria-label="Exam readiness">
      <div
        className={cn(
          'glass-strong relative overflow-hidden rounded-2xl border bg-gradient-to-r p-5 shadow-sm backdrop-blur-md md:p-6',
          tone.container
        )}
      >
        <div className={cn('pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full blur-3xl', tone.blob)} aria-hidden="true" />
        <GraduationCap
          className="pointer-events-none absolute -bottom-4 right-4 h-28 w-28 text-foreground opacity-[0.04] md:h-36 md:w-36"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-3">
            <span className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold md:text-sm', tone.chip)}>
              <span aria-hidden="true" className="animate-pulse">🚨</span>
              {headline}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <CourseBadge course={course} />
              <ExamTypeChip type={exam.examType} label={EXAM_TYPE_LABELS[exam.examType]} />
            </div>

            <h2 className="text-xl font-bold leading-tight md:text-2xl">{exam.title}</h2>

            <ul className="flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
              <li className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{format(exam.startDate, 'EEE, MMM d · hh:mm a')}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span className={cn(!exam.venue && 'text-muted-foreground')}>{exam.venue || 'Venue TBA'}</span>
              </li>
              <li className="flex items-center gap-2">
                <Armchair className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span className={cn(!exam.seatNumber && 'text-muted-foreground')}>
                  {exam.seatNumber ? `Seat ${exam.seatNumber}` : 'Seat TBA'}
                </span>
              </li>
              {typeof exam.weight === 'number' && (
                <li>
                  <Badge variant="secondary">{exam.weight}% of Final Grade</Badge>
                </li>
              )}
            </ul>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Button asChild className="h-11 touch-manipulation">
              <Link to="/timetable?view=exams">
                View Exam Schedule
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 touch-manipulation">
              <Link to={plannerHref}>
                <BookOpen className="mr-2 h-4 w-4" aria-hidden="true" />
                Plan Revision
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
