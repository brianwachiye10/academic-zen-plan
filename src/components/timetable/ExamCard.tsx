import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { motion, useReducedMotion } from 'framer-motion';
import { Armchair, Brain, Clock, MapPin, Pencil, Percent, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Course } from '@/types';
import { Exam, EXAM_TYPE_LABELS, buildPlannerHref, buildTimerHref, formatDuration, getExamPhase, isSampleExam } from '@/lib/examUtils';
import { cn } from '@/lib/utils';
import { CourseBadge, ExamTypeChip, courseAccentStyle } from './examStyles';
import { ExamRuleBadges } from './ExamRuleBadges';

interface ExamCardProps {
  exam: Exam;
  course?: Course;
  now: Date;
  onEdit: (exam: Exam) => void;
  onDelete: (exam: Exam) => void;
}

// forwardRef: AnimatePresence (popLayout) needs a ref to its direct child to measure it while it exits.
export const ExamCard = forwardRef<HTMLDivElement, ExamCardProps>(function ExamCard({ exam, course, now, onEdit, onDelete }, ref) {
  const reduceMotion = useReducedMotion() ?? false;
  const phase = getExamPhase(exam, now);
  const completed = phase === 'completed';
  const plannerHref = buildPlannerHref(exam);
  const timerHref = buildTimerHref(exam);

  return (
    <motion.div
      ref={ref}
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
    >
      <Card
        className={cn(
          'glass-strong card-hover border-l-4 border-l-primary p-4 md:p-5',
          completed && 'opacity-80'
        )}
        style={courseAccentStyle(course)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <CourseBadge course={course} />
            <ExamTypeChip type={exam.examType} label={EXAM_TYPE_LABELS[exam.examType]} />
            {phase === 'in_progress' && (
              <Badge className="bg-destructive text-destructive-foreground hover:bg-destructive">In progress</Badge>
            )}
            {completed && <Badge variant="secondary">Completed</Badge>}
            {isSampleExam(exam) && <Badge variant="outline" className="border-dashed text-muted-foreground">Sample</Badge>}
          </div>
          <div className="-mr-2 -mt-2 flex shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 touch-manipulation md:h-9 md:w-9"
              onClick={() => onEdit(exam)}
              aria-label={`Edit ${exam.title}`}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 touch-manipulation text-destructive hover:text-destructive md:h-9 md:w-9"
              onClick={() => onDelete(exam)}
              aria-label={`Delete ${exam.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <h4 className="mt-3 text-lg font-semibold leading-tight">{exam.title}</h4>
        {course && <p className="text-sm text-muted-foreground">{course.name}</p>}

        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Time</dt>
            <dd>
              {format(exam.startDate, 'h:mm a')} - {format(exam.endDate, 'h:mm a')}
              <span className="ml-1.5 text-muted-foreground">({formatDuration(exam.startDate, exam.endDate)})</span>
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Venue</dt>
            <dd className={cn(!exam.venue && 'text-muted-foreground')}>{exam.venue || 'Venue to be announced'}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Armchair className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <dt className="sr-only">Seat</dt>
            <dd className={cn(!exam.seatNumber && 'text-muted-foreground')}>
              {exam.seatNumber ? `Seat / Desk ${exam.seatNumber}` : 'Seat not assigned'}
            </dd>
          </div>
          {typeof exam.weight === 'number' && (
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <dt className="sr-only">Grade weight</dt>
              <dd className="flex min-w-0 flex-1 items-center gap-2">
                <span className="whitespace-nowrap">{exam.weight}% of grade</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, exam.weight))}%` }} />
                </span>
              </dd>
            </div>
          )}
        </dl>

        <ExamRuleBadges rules={exam.allowedMaterials} className="mt-3" />

        {exam.notes && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{exam.notes}</p>}

        {!completed && (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="outline" className="h-11 w-full touch-manipulation sm:h-10 sm:w-auto">
              <Link to={plannerHref}>
                <Brain className="mr-2 h-4 w-4" aria-hidden="true" />
                Plan Revision
              </Link>
            </Button>
            <Button asChild variant="secondary" className="h-11 w-full touch-manipulation sm:h-10 sm:w-auto">
              <Link to={timerHref}>
                <span aria-hidden="true" className="mr-2">⏱️</span>
                Quick Revision Timer
              </Link>
            </Button>
          </div>
        )}
      </Card>
    </motion.div>
  );
});
