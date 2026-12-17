import { Card } from '@/components/ui/card';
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

const DashboardView = ({ s, periodLabel, loading }: { s: DashboardSummary; periodLabel?: string; loading: boolean }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
        {[...Array(10)].map((_, i) => (
          <Card key={i} className="p-4 md:p-6 animate-pulse">
            <div className="h-20 bg-muted rounded" />
          </Card>
        ))}
      </div>
    );
  }

  const period = periodLabel ? ` · ${periodLabel}` : '';

  const stats = [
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
    { label: `Income${period}`, value: s.totalIncome, icon: Wallet, color: 'text-success', format: true },
    { label: `Total Expenses${period}`, value: s.totalExpenses, icon: Receipt, color: 'text-primary', format: true },
    { label: `Shared Expenses${period}`, value: s.sharedExpenses, icon: Users, color: 'text-accent', format: true },
    { label: `Personal Expenses${period}`, value: s.personalExpenses, icon: Receipt, color: 'text-muted-foreground', format: true },
    {
      label: `Net Savings${period}`,
      value: Math.abs(s.netSavings),
      icon: PiggyBank,
      color: s.netSavings >= 0 ? 'text-success' : 'text-destructive',
      subtitle: s.netSavings >= 0 ? 'Saved' : 'Overspent',
      format: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
      {stats.map((stat, index) => (
        <Card key={index} className="p-4 md:p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-2 gap-2">
            <p className="text-xs md:text-sm text-muted-foreground truncate">{stat.label}</p>
            <stat.icon className={`${stat.color} shrink-0`} size={18} />
          </div>
          <p className={`text-lg md:text-xl font-bold break-words ${stat.color}`}>
            {stat.format ? formatKES(stat.value) : stat.value}
          </p>
          {stat.subtitle && <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>}
        </Card>
      ))}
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
