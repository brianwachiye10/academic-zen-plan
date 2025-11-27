import { Card } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign, Activity, Receipt, Users } from 'lucide-react';
import { useFinancialData } from '@/hooks/useFinancialData';

export const FinancialDashboard = () => {
  const { summary, loading } = useFinancialData();

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="p-4 md:p-6 animate-pulse">
            <div className="h-20 bg-muted rounded" />
          </Card>
        ))}
      </div>
    );
  }

  const stats = [
    {
      label: 'Owed to Me',
      value: summary.totalOwedToMe,
      icon: TrendingUp,
      color: 'text-success',
      format: true
    },
    {
      label: 'I Owe',
      value: summary.totalIOwe,
      icon: TrendingDown,
      color: 'text-destructive',
      format: true
    },
    {
      label: 'Net Balance',
      value: Math.abs(summary.netBalance),
      icon: DollarSign,
      color: summary.netBalance >= 0 ? 'text-success' : 'text-destructive',
      subtitle: summary.netBalance >= 0 ? 'In your favor' : 'You owe more',
      format: true
    },
    {
      label: 'Pending Debts',
      value: summary.pendingDebts,
      icon: Activity,
      color: 'text-warning',
      format: false
    },
    {
      label: 'Total Expenses',
      value: summary.totalExpenses,
      icon: Receipt,
      color: 'text-primary',
      format: true
    },
    {
      label: 'Shared Expenses',
      value: summary.sharedExpenses,
      icon: Users,
      color: 'text-accent',
      format: true
    },
    {
      label: 'Personal Expenses',
      value: summary.personalExpenses,
      icon: Receipt,
      color: 'text-muted-foreground',
      format: true
    },
    {
      label: 'Settled Debts',
      value: summary.settledDebts,
      icon: Activity,
      color: 'text-success',
      format: false
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      {stats.map((stat, index) => (
        <Card key={index} className="p-4 md:p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs md:text-sm text-muted-foreground">{stat.label}</p>
            <stat.icon className={stat.color} size={18} />
          </div>
          <p className={`text-xl md:text-2xl font-bold ${stat.color}`}>
            {stat.format ? `KES ${stat.value.toFixed(2)}` : stat.value}
          </p>
          {stat.subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>
          )}
        </Card>
      ))}
    </div>
  );
};
