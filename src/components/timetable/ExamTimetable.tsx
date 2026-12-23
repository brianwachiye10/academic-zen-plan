import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Brain, Pencil, Timer, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Course } from '@/types';
import {
  Exam,
  EXAM_TYPE_LABELS,
  REPORTING_MINUTES_BEFORE,
  buildPlannerHref,
  buildTimerHref,
  formatDuration,
  getExamPhase,
  groupExamsByDate,
  isSampleExam,
  relativeDayLabel,
} from '@/lib/examUtils';
import { cn } from '@/lib/utils';
import { CourseBadge, ExamTypeChip } from './examStyles';
import { ExamRuleBadges } from './ExamRuleBadges';

interface ExamTimetableProps {
  /** Already filtered and sorted (see filterExams). */
  exams: Exam[];
  courseById: Map<string, Course>;
  now: Date;
  /** Highlighted as "Next". */
  nextExamId?: string;
  onEdit: (exam: Exam) => void;
  onDelete: (exam: Exam) => void;
}

const HEAD_CELL =
  'border border-primary-foreground/25 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider';
const BODY_CELL = 'border border-border px-3 py-3 align-top';

const StatusPill = ({ phase, isNext }: { phase: ReturnType<typeof getExamPhase>; isNext: boolean }) => {
  if (phase === 'in_progress') {
    return <Badge className="bg-destructive text-destructive-foreground hover:bg-destructive">In progress</Badge>;
  }
  if (phase === 'completed') return <Badge variant="secondary">Completed</Badge>;
  if (isNext) return <Badge className="bg-primary text-primary-foreground hover:bg-primary">Next</Badge>;
  return null;
};

/** Revise / timer / edit / delete for a paper. Icon-only on desktop, labelled on phones. */
function RowActions({
  exam,
  completed,
  onEdit,
  onDelete,
  labelled,
}: {
  exam: Exam;
  completed: boolean;
  onEdit: (exam: Exam) => void;
  onDelete: (exam: Exam) => void;
  labelled?: boolean;
}) {
  const size = labelled ? 'h-11 flex-1 touch-manipulation gap-1.5 px-2 text-xs' : 'h-9 w-9 touch-manipulation border border-transparent hover:border-border';
  const variant = labelled ? 'outline' : 'ghost';
  const iconOnly = labelled ? undefined : 'icon';

  return (
    <div className={cn(labelled ? 'flex items-center gap-2' : 'mx-auto grid w-fit grid-cols-2 gap-1')}>
      {!completed && (
        <>
          <Button asChild variant={variant} size={iconOnly} className={size} title="Plan Revision">
            <Link to={buildPlannerHref(exam)} aria-label={`Plan revision for ${exam.title}`}>
              <Brain className="h-4 w-4" aria-hidden="true" />
              {labelled && <span>Plan</span>}
            </Link>
          </Button>
          <Button asChild variant={variant} size={iconOnly} className={size} title="Quick Revision Timer">
            <Link to={buildTimerHref(exam)} aria-label={`Quick revision timer for ${exam.title}`}>
              <Timer className="h-4 w-4" aria-hidden="true" />
              {labelled && <span>Timer</span>}
            </Link>
          </Button>
        </>
      )}
      <Button variant={variant} size={iconOnly} className={size} onClick={() => onEdit(exam)} aria-label={`Edit ${exam.title}`} title="Edit">
        <Pencil className="h-4 w-4" aria-hidden="true" />
        {labelled && <span>Edit</span>}
      </Button>
      <Button
        variant={variant}
        size={iconOnly}
        className={cn(size, 'text-destructive hover:text-destructive')}
        onClick={() => onDelete(exam)}
        aria-label={`Delete ${exam.title}`}
        title="Delete"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        {labelled && <span>Delete</span>}
      </Button>
    </div>
  );
}

/** Classic notice-board layout: ruled table, one merged date cell per exam day. */
function DesktopTable({ exams, courseById, now, nextExamId, onEdit, onDelete }: ExamTimetableProps) {
  const groups = groupExamsByDate(exams);

  return (
    <div className="overflow-hidden rounded-lg border-2 border-primary/70 bg-card shadow-sm">
      <table className="w-full table-fixed border-collapse text-sm">
        <caption className="sr-only">Examination timetable</caption>
        <thead className="bg-primary text-primary-foreground">
          <tr>
            <th scope="col" className={cn(HEAD_CELL, 'w-28')}>Date</th>
            <th scope="col" className={cn(HEAD_CELL, 'w-36')}>Time</th>
            <th scope="col" className={cn(HEAD_CELL, 'w-36')}>Course</th>
            <th scope="col" className={HEAD_CELL}>Examination</th>
            <th scope="col" className={cn(HEAD_CELL, 'w-44')}>Venue / Seat</th>
            <th scope="col" className={cn(HEAD_CELL, 'w-28')}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group, groupIndex) =>
            group.exams.map((exam, i) => {
              const course = exam.courseId ? courseById.get(exam.courseId) : undefined;
              const phase = getExamPhase(exam, now);
              const completed = phase === 'completed';
              const isNext = exam.id === nextExamId;
              return (
                <tr
                  key={exam.id}
                  data-exam-id={exam.id}
                  className={cn(
                    groupIndex % 2 === 1 ? 'bg-muted/40' : 'bg-card',
                    isNext && 'bg-primary/5',
                    phase === 'in_progress' && 'bg-destructive/10',
                    completed && 'text-muted-foreground'
                  )}
                >
                  {i === 0 && (
                    <th
                      scope="rowgroup"
                      rowSpan={group.exams.length}
                      className={cn(BODY_CELL, 'bg-muted/60 text-center align-middle font-normal text-foreground')}
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                        {format(group.date, 'EEEE')}
                      </div>
                      <div className="font-serif text-3xl font-bold leading-tight">{format(group.date, 'd')}</div>
                      <div className="text-xs uppercase tracking-wide">{format(group.date, 'MMM yyyy')}</div>
                      <div className="mt-1 text-[11px] text-muted-foreground">{relativeDayLabel(group.date, now)}</div>
                    </th>
                  )}
                  <td className={BODY_CELL}>
                    <div className="whitespace-nowrap font-semibold tabular-nums text-foreground">
                      {format(exam.startDate, 'h:mm a')} - {format(exam.endDate, 'h:mm a')}
                    </div>
                    <div className="text-xs text-muted-foreground">{formatDuration(exam.startDate, exam.endDate)}</div>
                    <div className="mt-1.5">
                      <StatusPill phase={phase} isNext={isNext} />
                    </div>
                  </td>
                  <td className={BODY_CELL}>
                    {course ? (
                      <>
                        <CourseBadge course={course} />
                        <div className="mt-1 text-xs text-muted-foreground">{course.name}</div>
                      </>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className={BODY_CELL}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn('font-semibold', !completed && 'text-foreground')}>{exam.title}</span>
                      {isSampleExam(exam) && (
                        <Badge variant="outline" className="border-dashed text-muted-foreground">Sample</Badge>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <ExamTypeChip type={exam.examType} label={EXAM_TYPE_LABELS[exam.examType]} />
                      {typeof exam.weight === 'number' && (
                        <span className="text-xs tabular-nums text-muted-foreground">{exam.weight}% of final grade</span>
                      )}
                    </div>
                    <ExamRuleBadges rules={exam.allowedMaterials} max={3} variant="inline" className="mt-2" />
                  </td>
                  <td className={BODY_CELL}>
                    <div className={cn('font-medium', completed ? 'text-muted-foreground' : 'text-foreground')}>
                      {exam.venue || <span className="font-normal text-muted-foreground">Venue TBA</span>}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {exam.seatNumber ? (
                        <>Seat <span className="font-semibold text-foreground">{exam.seatNumber}</span></>
                      ) : (
                        'Seat TBA'
                      )}
                    </div>
                  </td>
                  <td className={cn(BODY_CELL, 'align-middle')}>
                    <RowActions exam={exam} completed={completed} onEdit={onEdit} onDelete={onDelete} />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={6} className="border-t-2 border-primary/70 bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Note:</span> candidates must report to the examination hall
              at least {REPORTING_MINUTES_BEFORE} minutes before the start of each paper and carry a valid student ID.
              Times and venues are as entered by you; check your institution&apos;s notice board for changes.
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Phone layout: the same timetable as ruled day blocks instead of a wide table. */
function MobileList({ exams, courseById, now, nextExamId, onEdit, onDelete, twoColumns }: ExamTimetableProps & { twoColumns?: boolean }) {
  const groups = groupExamsByDate(exams);

  return (
    <div className={cn(twoColumns ? 'grid grid-cols-2 items-start gap-5' : 'space-y-5')} data-testid="exam-timetable-list">
      {groups.map(group => (
        <section key={group.key} aria-label={format(group.date, 'EEEE, d MMMM yyyy')} className="overflow-hidden rounded-lg border-2 border-primary/70 bg-card">
          <h3 className="flex items-baseline justify-between gap-3 bg-primary px-3 py-2 text-primary-foreground">
            <span className="font-serif text-base font-bold">{format(group.date, 'EEEE, d MMM yyyy')}</span>
            <span className="text-xs opacity-90">{relativeDayLabel(group.date, now)}</span>
          </h3>
          <ul className="divide-y divide-border">
            {group.exams.map(exam => {
              const course = exam.courseId ? courseById.get(exam.courseId) : undefined;
              const phase = getExamPhase(exam, now);
              const completed = phase === 'completed';
              const isNext = exam.id === nextExamId;
              return (
                <li
                  key={exam.id}
                  data-exam-id={exam.id}
                  className={cn('space-y-3 p-3', isNext && 'bg-primary/5', phase === 'in_progress' && 'bg-destructive/10', completed && 'text-muted-foreground')}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold tabular-nums text-foreground">
                        {format(exam.startDate, 'h:mm a')} - {format(exam.endDate, 'h:mm a')}
                        <span className="ml-1.5 text-xs font-normal text-muted-foreground">({formatDuration(exam.startDate, exam.endDate)})</span>
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">{exam.title}</p>
                      {course && <p className="text-xs text-muted-foreground">{course.code} - {course.name}</p>}
                    </div>
                    <StatusPill phase={phase} isNext={isNext} />
                  </div>

                  <dl className="grid grid-cols-3 gap-2 rounded-md border border-border bg-muted/40 p-2 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Venue</dt>
                      <dd className="font-medium text-foreground">{exam.venue || 'TBA'}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Seat</dt>
                      <dd className="font-medium text-foreground">{exam.seatNumber || 'TBA'}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Weight</dt>
                      <dd className="font-medium text-foreground">{typeof exam.weight === 'number' ? `${exam.weight}%` : '-'}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <ExamTypeChip type={exam.examType} label={EXAM_TYPE_LABELS[exam.examType]} />
                    {isSampleExam(exam) && <Badge variant="outline" className="border-dashed text-muted-foreground">Sample</Badge>}
                  </div>
                  <ExamRuleBadges rules={exam.allowedMaterials} max={3} variant="inline" />

                  <RowActions exam={exam} completed={completed} onEdit={onEdit} onDelete={onDelete} labelled />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className={cn('text-xs text-muted-foreground', twoColumns && 'col-span-2')}>
        Report to the hall at least {REPORTING_MINUTES_BEFORE} minutes before each paper and carry a valid student ID.
      </p>
    </div>
  );
}

/** Narrowest content width at which the full table stays readable (fixed columns need ~690px). */
export const TABLE_MIN_WIDTH = 900;
const TWO_COLUMN_MIN_WIDTH = 640;

/** Tracks an element's own width, so the layout follows the space the sidebar leaves, not the screen. */
function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.round(el.getBoundingClientRect().width));
    measure(); // before first paint, so there is no flash of the wrong layout
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return [ref, width] as const;
}

/**
 * Renders the classic table when there is room for it and the compact day-by-day list otherwise.
 * Chosen from the container's width (not the viewport): with the sidebar open, a 1024px laptop
 * leaves only ~700px, which is too narrow for the table.
 */
export function ExamTimetable(props: ExamTimetableProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();

  return (
    <div ref={ref} className="w-full min-w-0">
      {width === null ? null : width >= TABLE_MIN_WIDTH ? (
        <DesktopTable {...props} />
      ) : (
        <MobileList {...props} twoColumns={width >= TWO_COLUMN_MIN_WIDTH} />
      )}
    </div>
  );
}
