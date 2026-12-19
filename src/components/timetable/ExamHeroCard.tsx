import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Armchair, CalendarClock, Clock, GraduationCap, MapPin, Pencil, Plus, Brain, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Course } from '@/types';
import { useNow } from '@/hooks/useNow';
import {
  Exam,
  EXAM_TYPE_LABELS,
  buildPlannerHref,
  computeCountdown,
  formatDuration,
  getExamPhase,
} from '@/lib/examUtils';
import { cn } from '@/lib/utils';
import { CourseBadge, ExamTypeChip } from './examStyles';
import { ExamRuleBadges } from './ExamRuleBadges';

interface ExamHeroCardProps {
  exam: Exam | null;
  course?: Course;
  onAdd: () => void;
  onEdit: (exam: Exam) => void;
  /** Show the "Add Exam" button in the empty state. Defaults to true. */
  showAddAction?: boolean;
  /** Seeds sample exams so a new user can preview countdowns, filters and the Dashboard alert. */
  onSeedSample?: () => void;
  seeding?: boolean;
}

const TONES = {
  destructive: { text: 'text-destructive', tint: 'bg-destructive/10', ring: 'border-destructive/30' },
  warning: { text: 'text-warning', tint: 'bg-warning/10', ring: 'border-warning/30' },
  primary: { text: 'text-primary', tint: 'bg-primary/10', ring: 'border-primary/30' },
} as const;

const CountdownTile = ({ value, label, tone, animate }: { value: number; label: string; tone: string; animate: boolean }) => (
  <div className="flex min-w-[4.25rem] flex-1 flex-col items-center rounded-xl border border-border/50 bg-background/60 px-2 py-3 md:min-w-[5.5rem] md:py-4">
    <div className="relative h-10 overflow-hidden md:h-14">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={animate ? { y: -16, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          exit={animate ? { y: 16, opacity: 0 } : undefined}
          transition={{ duration: 0.25 }}
          className={cn('block text-4xl font-bold leading-10 tabular-nums md:text-5xl md:leading-[3.5rem]', tone)}
        >
          {String(value).padStart(2, '0')}
        </motion.span>
      </AnimatePresence>
    </div>
    <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
  </div>
);

export function ExamHeroCard({ exam, course, onAdd, onEdit, showAddAction = true, onSeedSample, seeding = false }: ExamHeroCardProps) {
  const now = useNow(1000);
  const reduceMotion = useReducedMotion() ?? false;

  if (!exam) {
    return (
      <Card className="stat-card glass-strong p-6 text-center md:p-10">
        <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <GraduationCap className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="relative text-xl font-bold md:text-2xl">No upcoming exams</h2>
        <p className="relative mx-auto mt-2 max-w-md text-sm text-muted-foreground md:text-base">
          Add your exam dates, halls and seat numbers to get a live countdown and a printable exam slip.
        </p>
        {showAddAction && (
          <div className="relative mt-5 flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
            <Button onClick={onAdd} className="h-11 w-full touch-manipulation sm:w-auto">
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Add Exam
            </Button>
            {onSeedSample && (
              <Button
                type="button"
                variant="outline"
                onClick={onSeedSample}
                disabled={seeding}
                className="glass-strong h-11 w-full touch-manipulation border-primary/30 hover:border-primary/60 sm:w-auto"
              >
                <Sparkles className={cn('mr-2 h-4 w-4 text-primary', seeding && 'animate-pulse')} aria-hidden="true" />
                {seeding ? 'Adding samples...' : 'Quick Add Sample Exam'}
              </Button>
            )}
          </div>
        )}
      </Card>
    );
  }

  const phase = getExamPhase(exam, now);
  const inProgress = phase === 'in_progress';
  const finished = phase === 'completed';
  const target = inProgress ? exam.endDate : exam.startDate;
  const countdown = computeCountdown(target, now);
  const hoursLeft = countdown.totalMs / 3_600_000;

  const toneKey: keyof typeof TONES = inProgress || hoursLeft < 24 ? 'destructive' : hoursLeft < 24 * 7 ? 'warning' : 'primary';
  const tone = TONES[toneKey];

  const readiness = finished
    ? 'This exam has finished.'
    : inProgress
      ? 'Exam in progress. Good luck!'
      : hoursLeft < 24
        ? 'Final stretch: rest well and report on time.'
        : hoursLeft < 24 * 7
          ? 'Exam week: lock in your revision plan.'
          : 'Plenty of time: start revising early.';

  const plannerHref = buildPlannerHref(exam);
  const spoken = `${countdown.days} days, ${countdown.hours} hours and ${countdown.minutes} minutes`;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <Card className={cn('stat-card glass-strong border p-4 md:p-8', tone.ring)}>
        <div className="relative grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          {/* Details */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', tone.tint, tone.text)}>
                <span className={cn('h-1.5 w-1.5 rounded-full bg-current', !reduceMotion && 'animate-pulse')} aria-hidden="true" />
                {inProgress ? 'In progress' : 'Next exam'}
              </span>
              <CourseBadge course={course} fallback={exam.courseId ? undefined : 'No course'} />
              <ExamTypeChip type={exam.examType} label={EXAM_TYPE_LABELS[exam.examType]} />
            </div>

            <div>
              <h2 className="text-2xl font-bold leading-tight md:text-3xl">{exam.title}</h2>
              {course && <p className="mt-1 text-sm text-muted-foreground">{course.name}</p>}
            </div>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <dt className="sr-only">Date and time</dt>
                <dd>
                  {format(exam.startDate, 'EEE, d MMM')} · {format(exam.startDate, 'h:mm a')} - {format(exam.endDate, 'h:mm a')}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <dt className="sr-only">Duration</dt>
                <dd>{formatDuration(exam.startDate, exam.endDate)}</dd>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <dt className="sr-only">Venue</dt>
                <dd className={cn(!exam.venue && 'text-muted-foreground')}>{exam.venue || 'Venue to be announced'}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Armchair className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <dt className="sr-only">Seat</dt>
                <dd className={cn(!exam.seatNumber && 'text-muted-foreground')}>
                  {exam.seatNumber ? `Seat / Desk ${exam.seatNumber}` : 'Seat not assigned'}
                </dd>
              </div>
            </dl>

            <ExamRuleBadges rules={exam.allowedMaterials} />

            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <Button asChild className="h-11 touch-manipulation sm:h-10">
                <Link to={plannerHref}>
                  <Brain className="mr-2 h-4 w-4" aria-hidden="true" />
                  Plan Revision
                </Link>
              </Button>
              <Button variant="outline" onClick={() => onEdit(exam)} className="h-11 touch-manipulation sm:h-10">
                <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
                Edit Exam
              </Button>
            </div>
          </div>

          {/* Countdown */}
          <div className={cn('rounded-2xl border p-4 md:p-5', tone.ring, tone.tint)}>
            <p className="mb-3 text-center text-sm font-medium text-muted-foreground">
              {finished ? 'Finished' : inProgress ? 'Ends in' : 'Starts in'}
            </p>
            <div role="timer" aria-label={`${inProgress ? 'Ends' : 'Starts'} in ${spoken}`} className="flex items-stretch gap-2 md:gap-3">
              <CountdownTile value={countdown.days} label="Days" tone={tone.text} animate={!reduceMotion} />
              <CountdownTile value={countdown.hours} label="Hours" tone={tone.text} animate={!reduceMotion} />
              <CountdownTile value={countdown.minutes} label="Mins" tone={tone.text} animate={!reduceMotion} />
            </div>
            <p className="mt-3 text-center text-xs tabular-nums text-muted-foreground" aria-hidden="true">
              {String(countdown.seconds).padStart(2, '0')}s
            </p>
            <p className={cn('mt-1 text-center text-sm font-medium', tone.text)}>{readiness}</p>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
