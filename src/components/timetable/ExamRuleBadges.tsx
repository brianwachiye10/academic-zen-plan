import { Badge } from '@/components/ui/badge';
import { BookOpen, Calculator, IdCard, PhoneOff, Ruler, ScrollText, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const iconFor = (rule: string): LucideIcon => {
  const r = rule.toLowerCase();
  if (/calculator/.test(r)) return Calculator;
  if (/\bid\b|identification|student card/.test(r)) return IdCard;
  if (/phone|device|electronic/.test(r)) return PhoneOff;
  if (/ruler|geometry|instrument/.test(r)) return Ruler;
  if (/book|formula|dictionary|notes|sheet/.test(r)) return BookOpen;
  return ScrollText;
};

interface ExamRuleBadgesProps {
  rules: string[];
  /** Show at most this many, then a "+N more" badge. */
  max?: number;
  className?: string;
}

export const ExamRuleBadges = ({ rules, max, className }: ExamRuleBadgesProps) => {
  if (rules.length === 0) return null;
  const shown = typeof max === 'number' ? rules.slice(0, max) : rules;
  const hidden = rules.length - shown.length;

  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)} aria-label="Exam rules and allowed materials">
      {shown.map(rule => {
        const Icon = iconFor(rule);
        const prohibition = /^no\b/i.test(rule.trim());
        return (
          <li key={rule}>
            <Badge
              variant="secondary"
              className={cn(
                'gap-1 font-medium',
                prohibition && 'bg-destructive/10 text-destructive hover:bg-destructive/10'
              )}
            >
              <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
              {rule}
            </Badge>
          </li>
        );
      })}
      {hidden > 0 && (
        <li>
          <Badge variant="outline">+{hidden} more</Badge>
        </li>
      )}
    </ul>
  );
};
