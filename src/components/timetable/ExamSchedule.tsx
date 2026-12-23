import { useCallback, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { AnimatePresence, useReducedMotion } from 'framer-motion';
import { FileDown, Filter, GraduationCap, LayoutGrid, Plus, Table2, WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Course } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useNow } from '@/hooks/useNow';
import { createExam, deleteExam, getExamsDetailed, seedSampleExams, updateExam } from '@/services/examService';
import { exportExamSlipToPDF } from '@/lib/examSlip';
import {
  EXAM_TYPES,
  EXAM_TYPE_LABELS,
  Exam,
  ExamInput,
  ExamScope,
  ExamType,
  academicYearFor,
  filterExams,
  getExamPhase,
  getNextExam,
  groupExamsByDate,
  relativeDayLabel,
} from '@/lib/examUtils';
import { ExamCard } from './ExamCard';
import { ExamDialog } from './ExamDialog';
import { ExamHeroCard } from './ExamHeroCard';
import { ExamTimetable } from './ExamTimetable';
import { ExamTimetableHeader, NextExamBar } from './ExamTimetableHeader';
import { cn } from '@/lib/utils';

interface ExamScheduleProps {
  courses: Course[];
  /** Bump to force a reload (e.g. pull-to-refresh). */
  refreshKey: number;
}

export function ExamSchedule({ courses, refreshKey }: ExamScheduleProps) {
  const { user } = useAuth();
  // Coarse clock: moves an exam from Upcoming to Past within 30s of it ending.
  const now = useNow(30_000);
  const reduceMotion = useReducedMotion() ?? false;

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [scope, setScope] = useState<ExamScope>('upcoming');
  const [typeFilter, setTypeFilter] = useState<ExamType | 'all'>('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Exam | null>(null);
  const [slipBusy, setSlipBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  // Classic ruled table by default; the card timeline stays available. The choice is remembered.
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() => {
    try {
      return localStorage.getItem('exam-view-mode') === 'cards' ? 'cards' : 'table';
    } catch {
      return 'table';
    }
  });
  const changeViewMode = (mode: 'table' | 'cards') => {
    setViewMode(mode);
    try {
      localStorage.setItem('exam-view-mode', mode);
    } catch {
      /* preference is best-effort */
    }
  };
  const profile = (user?.user_metadata ?? {}) as {
    full_name?: string;
    institution?: string;
    year_of_study?: string;
    registration_number?: string;
  };

  const courseById = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);

  const load = useCallback(async () => {
    try {
      const result = await getExamsDetailed();
      setExams(result.exams);
      setOffline(result.offline);
    } catch (error) {
      console.error('Error loading exams:', error);
      toast.error('Could not load your exams');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const hasExams = exams.length > 0;
  const nextExam = useMemo(() => getNextExam(exams, now), [exams, now]);
  const visible = useMemo(() => filterExams(exams, scope, typeFilter, now), [exams, scope, typeFilter, now]);
  const groups = useMemo(() => groupExamsByDate(visible), [visible]);
  const upcomingCount = useMemo(() => filterExams(exams, 'upcoming', 'all', now).length, [exams, now]);
  const pastCount = useMemo(() => filterExams(exams, 'past', 'all', now).length, [exams, now]);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (exam: Exam) => {
    setEditing(exam);
    setDialogOpen(true);
  };

  const handleSubmit = async (input: ExamInput) => {
    setSaving(true);
    try {
      if (editing) await updateExam(editing.id, input);
      else await createExam(input);
      await load();
      setDialogOpen(false);
      toast.success(editing ? 'Exam updated' : 'Exam added. It now shows on your Calendar too.');
    } catch (error) {
      console.error('Error saving exam:', error);
      toast.error(error instanceof Error && error.message ? error.message : 'Could not save the exam');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteExam(deleting.id);
      await load();
      toast.success('Exam deleted');
    } catch (error) {
      console.error('Error deleting exam:', error);
      toast.error('Could not delete the exam');
    } finally {
      setDeleting(null);
    }
  };

  const seedSamples = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      const result = await seedSampleExams(courses);
      await load();
      if (result.created.length === 0) {
        toast.info('The sample exams are already on your schedule.');
      } else {
        const n = result.created.length;
        toast.success(`Added ${n} sample exam${n === 1 ? '' : 's'}`, {
          description:
            result.failed > 0
              ? 'One could not be saved. Try Quick Add again to retry it.'
              : 'Check the live countdown, the filters and your Dashboard alert. Delete them any time.',
        });
      }
    } catch (error) {
      console.error('Error adding sample exams:', error);
      toast.error('Could not add sample exams', {
        description: error instanceof Error && error.message ? error.message : 'Check your connection and try again.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const downloadSlip = async () => {
    const upcoming = filterExams(exams, 'upcoming', 'all', now);
    if (upcoming.length === 0) {
      toast.info('Add an upcoming exam first. The slip lists your upcoming exams.');
      return;
    }
    setSlipBusy(true);
    try {
      const meta = profile;
      await exportExamSlipToPDF({
        exams: upcoming,
        courses,
        student: {
          name: meta.full_name || user?.email?.split('@')[0] || 'Student',
          email: user?.email ?? undefined,
          institution: meta.institution,
          yearOfStudy: meta.year_of_study,
          registrationNumber: meta.registration_number,
        },
      });
      toast.success('Exam slip downloaded');
    } catch (error) {
      console.error('Error creating exam slip:', error);
      toast.error('Could not create the exam slip');
    } finally {
      setSlipBusy(false);
    }
  };

  const emptyMessage =
    typeFilter !== 'all'
      ? `No ${scope} ${EXAM_TYPE_LABELS[typeFilter]} exams.`
      : scope === 'upcoming'
        ? 'No upcoming exams scheduled.'
        : 'No past exams yet.';

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      {offline && (
        <Card className="flex items-center gap-3 border-warning/50 bg-warning/10 p-3">
          <WifiOff className="h-[18px] w-[18px] shrink-0 text-warning" aria-hidden="true" />
          <p className="text-sm">You appear to be offline. Showing your last saved exams; changes can&apos;t be saved until you reconnect.</p>
        </Card>
      )}

      {loading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading exams">
          <div className="stat-card glass-strong h-64 animate-pulse" />
          <div className="stat-card glass-strong h-40 animate-pulse" />
        </div>
      ) : (
        <>
          {viewMode === 'table' && hasExams && (
            <ExamTimetableHeader
              institution={profile.institution}
              candidate={profile.full_name}
              academicYear={academicYearFor((nextExam ?? exams[0]).startDate)}
              paperCount={exams.length}
            />
          )}

          {viewMode === 'table' && nextExam ? (
            <NextExamBar exam={nextExam} />
          ) : (
          <ExamHeroCard
            exam={nextExam}
            course={nextExam?.courseId ? courseById.get(nextExam.courseId) : undefined}
            onAdd={openCreate}
            onEdit={openEdit}
            // The hero owns the call-to-action only when nothing is scheduled; otherwise the toolbar does.
            showAddAction={!hasExams}
            onSeedSample={seedSamples}
            seeding={seeding}
          />
          )}

          {/* Toolbar: hidden until at least one exam exists (the hero card handles the first-run state) */}
          {hasExams && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <Tabs value={scope} onValueChange={v => setScope(v as ExamScope)}>
                <TabsList className="grid h-11 w-full grid-cols-2 sm:w-auto">
                  <TabsTrigger value="upcoming" className="h-full touch-manipulation px-4">
                    Upcoming Exams ({upcomingCount})
                  </TabsTrigger>
                  <TabsTrigger value="past" className="h-full touch-manipulation px-4">
                    Past Exams ({pastCount})
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <Select value={typeFilter} onValueChange={v => setTypeFilter(v as ExamType | 'all')}>
                <SelectTrigger className="h-11 w-full sm:w-48" aria-label="Filter by exam type">
                  <Filter className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-50 bg-background">
                  <SelectItem value="all">All types</SelectItem>
                  {EXAM_TYPES.map(t => (
                    <SelectItem key={t} value={t}>
                      {EXAM_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <div role="group" aria-label="Layout" className="glass-strong inline-flex self-start rounded-lg border border-border/50 p-1 sm:self-auto">
                {([
                  ['table', 'Table', Table2],
                  ['cards', 'Cards', LayoutGrid],
                ] as const).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={viewMode === id}
                    onClick={() => changeViewMode(id)}
                    className={cn(
                      'flex h-11 min-w-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9',
                      viewMode === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                className="h-11 touch-manipulation"
                onClick={downloadSlip}
                disabled={slipBusy || upcomingCount === 0}
                title={upcomingCount === 0 ? 'No upcoming exams to put on a slip' : undefined}
              >
                <FileDown className="mr-2 h-4 w-4" aria-hidden="true" />
                {slipBusy ? 'Preparing...' : 'Download Exam Slip (PDF)'}
              </Button>
              <Button className="h-11 touch-manipulation" onClick={openCreate}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Add Exam
              </Button>
            </div>
          </div>
          )}

          {/* Timeline: nothing to show (and no duplicate empty card) until an exam exists */}
          {hasExams && (groups.length === 0 ? (
            <Card className="glass-strong border-2 border-dashed p-8 text-center md:p-12">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                <GraduationCap className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="text-muted-foreground">{emptyMessage}</p>
            </Card>
          ) : viewMode === 'table' ? (
            <ExamTimetable
              exams={visible}
              courseById={courseById}
              now={now}
              nextExamId={nextExam?.id}
              onEdit={openEdit}
              onDelete={setDeleting}
            />
          ) : (
            <div className="space-y-8">
              {groups.map(group => (
                <section key={group.key} aria-label={format(group.date, 'EEEE, d MMMM yyyy')}>
                  <div className="mb-3 flex items-center gap-3">
                    <div className="glass-strong flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-border/50 text-center">
                      <span className="text-[11px] font-medium uppercase text-muted-foreground">{format(group.date, 'EEE')}</span>
                      <span className="text-xl font-bold leading-none">{format(group.date, 'd')}</span>
                      <span className="text-[11px] uppercase text-muted-foreground">{format(group.date, 'MMM')}</span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{format(group.date, 'EEEE, d MMMM yyyy')}</h3>
                      <p className="text-sm text-muted-foreground">
                        {relativeDayLabel(group.date, now)} · {group.exams.length} {group.exams.length === 1 ? 'exam' : 'exams'}
                      </p>
                    </div>
                    <div className="hidden h-px flex-1 bg-border/60 sm:block" aria-hidden="true" />
                  </div>

                  <div className="space-y-3 md:ml-7 md:border-l-2 md:border-border/60 md:pl-6">
                    <AnimatePresence initial={false} mode={reduceMotion ? 'sync' : 'popLayout'}>
                      {group.exams.map(exam => (
                        <ExamCard
                          key={exam.id}
                          exam={exam}
                          course={exam.courseId ? courseById.get(exam.courseId) : undefined}
                          now={now}
                          onEdit={openEdit}
                          onDelete={setDeleting}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              ))}
            </div>
          ))}
        </>
      )}

      <ExamDialog open={dialogOpen} onOpenChange={setDialogOpen} courses={courses} exam={editing} saving={saving} onSubmit={handleSubmit} />

      <AlertDialog open={!!deleting} onOpenChange={open => !open && setDeleting(null)}>
        <AlertDialogContent className="touch-manipulation">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this exam?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `"${deleting.title}" will also be removed from your Calendar.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="h-11 bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
