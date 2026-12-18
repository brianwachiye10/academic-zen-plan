import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ExamType } from '@/lib/examUtils';
import { Course } from '@/types';

/** Semantic-token styling per exam type (no hard-coded palette). */
export const EXAM_TYPE_STYLES: Record<ExamType, string> = {
  final: 'bg-destructive/10 text-destructive border-destructive/30',
  midterm: 'bg-warning/10 text-warning border-warning/30',
  practical: 'bg-primary/10 text-primary border-primary/30',
  oral: 'bg-accent/10 text-accent border-accent/30',
};

export const ExamTypeChip = ({ type, label, className }: { type: ExamType; label: string; className?: string }) => (
  <Badge variant="outline" className={cn('font-medium', EXAM_TYPE_STYLES[type], className)}>
    {label}
  </Badge>
);

const HEX = /^#[0-9a-f]{6}$/i;

/** Course badge: the user's own course colour is data, shown as a dot; text keeps theme contrast. */
export const CourseBadge = ({ course, fallback }: { course?: Course; fallback?: string }) => {
  const label = course?.code || fallback;
  if (!label) return null;
  return (
    <Badge variant="outline" className="gap-1.5 bg-background/60 font-medium text-foreground">
      <span
        aria-hidden="true"
        className="inline-block h-2.5 w-2.5 rounded-full bg-primary"
        style={course?.color && HEX.test(course.color) ? { backgroundColor: course.color } : undefined}
      />
      {label}
    </Badge>
  );
};

export const courseAccentStyle = (course?: Course): React.CSSProperties | undefined =>
  course?.color && HEX.test(course.color) ? { borderLeftColor: course.color } : undefined;
