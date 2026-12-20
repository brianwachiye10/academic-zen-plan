import { format } from 'date-fns';
import { Armchair, MapPin } from 'lucide-react';
import { useNow } from '@/hooks/useNow';
import { Exam, computeCountdown, getExamPhase } from '@/lib/examUtils';
import { cn } from '@/lib/utils';

interface ExamTimetableHeaderProps {
  institution?: string;
  candidate?: string;
  academicYear: string;
  paperCount: number;
}

/** Formal title block, like the head of a printed examination timetable. */
export function ExamTimetableHeader({ institution, candidate, academicYear, paperCount }: ExamTimetableHeaderProps) {
  return (
    <header className="border-y-4 border-double border-primary/60 py-4 text-center">
      {institution && (
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">{institution}</p>
      )}
      <h2 className="font-serif text-2xl font-bold uppercase tracking-wide md:text-3xl">Examination Timetable</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Academic Year {academicYear}
        {candidate ? ` · Candidate: ${candidate}` : ''}
        {` · ${paperCount} ${paperCount === 1 ? 'paper' : 'papers'}`}
      </p>
    </header>
  );
}

/** One-line live countdown to the next (or current) paper. */
export function NextExamBar({ exam }: { exam: Exam }) {
  const now = useNow(1000);
  const phase = getExamPhase(exam, now);
  const inProgress = phase === 'in_progress';
  const cd = computeCountdown(inProgress ? exam.endDate : exam.startDate, now);
  const urgent = inProgress || cd.totalMs < 24 * 3_600_000;
  const pad = (n: number) => String(n).padStart(2, '0');
  const spoken = `${cd.days} days, ${cd.hours} hours and ${cd.minutes} minutes`;

  return (
    <div
      className={cn(
        'glass-strong flex flex-col gap-2 rounded-lg border border-l-4 px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
        urgent ? 'border-l-destructive' : 'border-l-primary'
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          {inProgress ? 'In progress' : 'Next paper'}
        </p>
        <p className="truncate font-semibold">{exam.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="whitespace-nowrap">{format(exam.startDate, 'EEE, d MMM · h:mm a')}</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {exam.venue || 'Venue TBA'}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Armchair className="h-3.5 w-3.5" aria-hidden="true" />
            {exam.seatNumber ? `Seat ${exam.seatNumber}` : 'Seat TBA'}
          </span>
        </p>
      </div>
      <div
        role="timer"
        aria-label={`${inProgress ? 'Ends' : 'Starts'} in ${spoken}`}
        className={cn('shrink-0 font-serif text-2xl font-bold tabular-nums', urgent ? 'text-destructive' : 'text-primary')}
      >
        {cd.days}d {pad(cd.hours)}h {pad(cd.minutes)}m
        <span className="ml-2 text-xs font-normal text-muted-foreground" aria-hidden="true">{pad(cd.seconds)}s</span>
      </div>
    </div>
  );
}
