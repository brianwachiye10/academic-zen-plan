import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  Receipt,
  Users,
  Wallet,
  PiggyBank,
  CheckCircle,
  type LucideIcon,
} from 'lucide-react';
import { useFinancialData } from '@/hooks/useFinancialData';
import { formatKES } from '@/lib/currency';

export interface DashboardSummary {
  totalOwedToMe: number;
  totalIOwe: number;
  netBalance: number;
  pendingDebts: number;
  settledDebts: number;
  totalIncome: number;
  totalExpenses: number;
  sharedExpenses: number;
  personalExpenses: number;
  netSavings: number;
}

interface FinancialDashboardProps {
  /** Unified figures computed by the Budget page (single source of truth). */
  summary?: DashboardSummary;
  /** e.g. "December 2026" – shown beside period-based figures. */
  periodLabel?: string;
  loading?: boolean;
}

// Cards size themselves from the container width (not the viewport), so the sidebar,
// laptop widths and phones all get readable cards: at least ~13.5rem each, never truncated.
const GRID_CLASSES = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,13.5rem),1fr))] gap-3 md:gap-4';

interface StatItem {
  label: string;
  value: number;
  icon: LucideIcon;
  color: string;
  format: boolean;
  subtitle?: string;
}

const StatCard = ({ stat }: { stat: StatItem }) => (
  <div className="stat-card min-w-0">
    <div className="relative flex items-start justify-between gap-2 mb-2">
      {/* Wraps instead of truncating so long labels stay readable */}
      <p className="text-xs md:text-sm text-muted-foreground leading-tight">{stat.label}</p>
      <stat.icon className={`${stat.color} shrink-0`} size={18} />
    </div>
    <p className={`relative text-lg md:text-xl font-bold break-words tabular-nums ${stat.color}`}>
      {stat.format ? formatKES(stat.value) : stat.value}
    </p>
    {stat.subtitle && <p className="relative text-xs text-muted-foreground mt-1">{stat.subtitle}</p>}
  </div>
);

const DashboardView = ({ s, periodLabel, loading }: { s: DashboardSummary; periodLabel?: string; loading: boolean }) => {
  if (loading) {
    return (
      <div className="space-y-6">
        {[5, 5].map((count, group) => (
          <div key={group} className={GRID_CLASSES}>
            {[...Array(count)].map((_, i) => (
              <div key={i} className="stat-card animate-pulse">
                <div className="h-16 bg-muted rounded" />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  const balances: StatItem[] = [
    { label: 'Owed to Me', value: s.totalOwedToMe, icon: TrendingUp, color: 'text-success', format: true },
    { label: 'I Owe', value: s.totalIOwe, icon: TrendingDown, color: 'text-destructive', format: true },
    {
      label: 'Net Balance',
      value: Math.abs(s.netBalance),
      icon: DollarSign,
      color: s.netBalance >= 0 ? 'text-success' : 'text-destructive',
      subtitle: s.netBalance >= 0 ? 'In your favor' : 'You owe more',
      format: true,
    },
    { label: 'Pending Debts', value: s.pendingDebts, icon: Activity, color: 'text-warning', format: false },
    { label: 'Settled Debts', value: s.settledDebts, icon: CheckCircle, color: 'text-success', format: false },
  ];

  const month: StatItem[] = [
    { label: 'Income', value: s.totalIncome, icon: Wallet, color: 'text-success', format: true },
    { label: 'Total Expenses', value: s.totalExpenses, icon: Receipt, color: 'text-primary', format: true },
    { label: 'Shared Expenses', value: s.sharedExpenses, icon: Users, color: 'text-accent', format: true },
    { label: 'Personal Expenses', value: s.personalExpenses, icon: Receipt, color: 'text-muted-foreground', format: true },
    {
      label: 'Net Savings',
      value: Math.abs(s.netSavings),
      icon: PiggyBank,
      color: s.netSavings >= 0 ? 'text-success' : 'text-destructive',
      subtitle: s.netSavings >= 0 ? 'Saved' : 'Overspent',
      format: true,
    },
  ];

  return (
    <div className="space-y-6">
      <section aria-label="Balances" className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Balances</h3>
        <div className={GRID_CLASSES}>
          {balances.map(stat => <StatCard key={stat.label} stat={stat} />)}
        </div>
      </section>

      <section aria-label="This month" className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          {periodLabel ? `This Month · ${periodLabel}` : 'This Month'}
        </h3>
        <div className={GRID_CLASSES}>
          {month.map(stat => <StatCard key={stat.label} stat={stat} />)}
        </div>
      </section>
    </div>
  );
};

// Standalone use (no figures supplied): read from the realtime hook.
const ConnectedDashboard = ({ periodLabel }: { periodLabel?: string }) => {
  const { summary, loading } = useFinancialData();
  return <DashboardView s={{ ...summary, totalIncome: 0, netSavings: 0 }} periodLabel={periodLabel} loading={loading} />;
};

export const FinancialDashboard = ({ summary, periodLabel, loading }: FinancialDashboardProps) =>
  summary
    ? <DashboardView s={summary} periodLabel={periodLabel} loading={!!loading} />
    : <ConnectedDashboard periodLabel={periodLabel} />;
