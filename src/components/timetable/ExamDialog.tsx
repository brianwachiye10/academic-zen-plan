import { useEffect, useState } from 'react';
import { addDays } from 'date-fns';
import { Plus, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Course } from '@/types';
import {
  COMMON_EXAM_RULES,
  EXAM_TYPES,
  EXAM_TYPE_LABELS,
  Exam,
  ExamInput,
  ExamType,
  combineDateAndTime,
  sanitizeField,
  toDateInput,
  toTimeInput,
  validateExamInput,
} from '@/lib/examUtils';
import { cn } from '@/lib/utils';

interface ExamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: Course[];
  /** When set, the dialog edits this exam; otherwise it creates a new one. */
  exam: Exam | null;
  saving: boolean;
  onSubmit: (input: ExamInput) => Promise<void>;
}

interface FormState {
  courseId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  seat: string;
  examType: ExamType;
  weight: string;
  materials: string[];
  notes: string;
}

const NO_COURSE = 'none';
const MAX_RULES = 12;

const initialForm = (exam: Exam | null): FormState =>
  exam
    ? {
        courseId: exam.courseId ?? NO_COURSE,
        title: exam.title,
        date: toDateInput(exam.startDate),
        startTime: toTimeInput(exam.startDate),
        endTime: toTimeInput(exam.endDate),
        venue: exam.venue,
        seat: exam.seatNumber,
        examType: exam.examType,
        weight: exam.weight !== undefined ? String(exam.weight) : '',
        materials: exam.allowedMaterials,
        notes: exam.notes,
      }
    : {
        courseId: NO_COURSE,
        title: '',
        date: toDateInput(addDays(new Date(), 1)),
        startTime: '09:00',
        endTime: '11:00',
        venue: '',
        seat: '',
        examType: 'final',
        weight: '',
        materials: [],
        notes: '',
      };

const fieldClass = 'h-11';

export function ExamDialog({ open, onOpenChange, courses, exam, saving, onSubmit }: ExamDialogProps) {
  const [form, setForm] = useState<FormState>(() => initialForm(exam));
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(initialForm(exam));
      setDraft('');
      setError(null);
    }
  }, [open, exam]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(prev => ({ ...prev, [key]: value }));

  const hasRule = (rule: string) => form.materials.some(m => m.toLowerCase() === rule.toLowerCase());

  const addRule = (raw: string) => {
    const rule = sanitizeField(raw).slice(0, 40);
    if (!rule || hasRule(rule) || form.materials.length >= MAX_RULES) return;
    set('materials', [...form.materials, rule]);
  };

  const toggleRule = (rule: string) =>
    hasRule(rule)
      ? set('materials', form.materials.filter(m => m.toLowerCase() !== rule.toLowerCase()))
      : addRule(rule);

  const handleCourseChange = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    setForm(prev => ({
      ...prev,
      courseId,
      // Only suggest a title when the user hasn't typed one.
      title: prev.title.trim() || !course ? prev.title : `${course.code} ${EXAM_TYPE_LABELS[prev.examType]}`,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const pending = sanitizeField(draft);
    const materials = pending && !hasRule(pending) && form.materials.length < MAX_RULES
      ? [...form.materials, pending.slice(0, 40)]
      : form.materials;

    const input: ExamInput = {
      courseId: form.courseId === NO_COURSE ? undefined : form.courseId,
      title: form.title.trim(),
      examType: form.examType,
      startDate: combineDateAndTime(form.date, form.startTime),
      endDate: combineDateAndTime(form.date, form.endTime),
      venue: form.venue.trim(),
      seatNumber: form.seat.trim(),
      weight: form.weight.trim() === '' ? undefined : Number(form.weight),
      allowedMaterials: materials,
      notes: form.notes.trim(),
    };

    const problem = validateExamInput(input);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    await onSubmit(input);
  };

  const customRules = form.materials.filter(m => !COMMON_EXAM_RULES.some(c => c.toLowerCase() === m.toLowerCase()));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto touch-manipulation">
        <DialogHeader>
          <DialogTitle>{exam ? 'Edit Exam' : 'Add Exam'}</DialogTitle>
          <DialogDescription>
            Saved exams also appear on your Calendar and Dashboard.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="exam-course">Course</Label>
              <Select value={form.courseId} onValueChange={handleCourseChange}>
                <SelectTrigger id="exam-course" className={fieldClass}>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent className="z-50 bg-background">
                  <SelectItem value={NO_COURSE}>No course</SelectItem>
                  {courses.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.code} - {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exam-type">Exam type</Label>
              <Select value={form.examType} onValueChange={v => set('examType', v as ExamType)}>
                <SelectTrigger id="exam-type" className={fieldClass}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-50 bg-background">
                  {EXAM_TYPES.map(t => (
                    <SelectItem key={t} value={t}>
                      {EXAM_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exam-title">Exam title *</Label>
            <Input
              id="exam-title"
              className={fieldClass}
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="e.g. CS101 Final Examination"
              maxLength={120}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="col-span-2 space-y-2 sm:col-span-1">
              <Label htmlFor="exam-date">Date *</Label>
              <Input id="exam-date" type="date" className={fieldClass} value={form.date} onChange={e => set('date', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exam-start">Start *</Label>
              <Input id="exam-start" type="time" className={fieldClass} value={form.startTime} onChange={e => set('startTime', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exam-end">End *</Label>
              <Input id="exam-end" type="time" className={fieldClass} value={form.endTime} onChange={e => set('endTime', e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="exam-venue">Venue / hall</Label>
              <Input id="exam-venue" className={fieldClass} value={form.venue} onChange={e => set('venue', e.target.value)} placeholder="e.g. Main Hall B" maxLength={120} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exam-seat">Seat / desk number</Label>
              <Input id="exam-seat" className={fieldClass} value={form.seat} onChange={e => set('seat', e.target.value)} placeholder="e.g. A12" maxLength={20} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exam-weight">Grade weight (%)</Label>
            <Input
              id="exam-weight"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="any"
              className={fieldClass}
              value={form.weight}
              onChange={e => set('weight', e.target.value)}
              placeholder="e.g. 60"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="exam-rule-input">Allowed materials &amp; rules</Label>
            <div className="flex flex-wrap gap-2">
              {COMMON_EXAM_RULES.map(rule => {
                const active = hasRule(rule);
                return (
                  <Button
                    key={rule}
                    type="button"
                    variant={active ? 'default' : 'outline'}
                    size="sm"
                    aria-pressed={active}
                    className="h-11 touch-manipulation sm:h-9"
                    onClick={() => toggleRule(rule)}
                  >
                    {rule}
                  </Button>
                );
              })}
            </div>
            {customRules.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {customRules.map(rule => (
                  <Badge key={rule} variant="secondary" className="gap-1 pr-1">
                    {rule}
                    <button
                      type="button"
                      className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-muted"
                      onClick={() => toggleRule(rule)}
                      aria-label={`Remove ${rule}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input
                id="exam-rule-input"
                className={cn(fieldClass, 'flex-1')}
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addRule(draft);
                    setDraft('');
                  } else if (e.key === 'Backspace' && draft === '' && form.materials.length > 0) {
                    set('materials', form.materials.slice(0, -1));
                  }
                }}
                placeholder="Add your own, then press Enter"
                maxLength={40}
              />
              <Button
                type="button"
                variant="outline"
                className="h-11 w-11 shrink-0 touch-manipulation p-0"
                onClick={() => {
                  addRule(draft);
                  setDraft('');
                }}
                aria-label="Add rule"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exam-notes">Notes</Label>
            <Textarea id="exam-notes" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Topics covered, reporting instructions..." rows={3} maxLength={1000} />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-11 touch-manipulation" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" className="h-11 touch-manipulation" disabled={saving}>
              {saving ? 'Saving...' : exam ? 'Save Changes' : 'Add Exam'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
