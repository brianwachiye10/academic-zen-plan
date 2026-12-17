import { Card } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { DebtSummary } from '@/services/debtService';

import { formatKES } from '@/lib/currency';
interface DebtDashboardProps {
  summary: DebtSummary;
}

export const DebtDashboard = ({ summary }: DebtDashboardProps) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
      <Card className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs md:text-sm text-muted-foreground">Owed to Me</p>
          <TrendingUp className="text-success" size={18} />
        </div>
        <p className="text-xl md:text-2xl font-bold text-success">
          {formatKES(summary.totalOwedToMe)}
        </p>
      </Card>

      <Card className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs md:text-sm text-muted-foreground">I Owe</p>
          <TrendingDown className="text-destructive" size={18} />
        </div>
        <p className="text-xl md:text-2xl font-bold text-destructive">
          {formatKES(summary.totalIOwe)}
        </p>
      </Card>

      <Card className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs md:text-sm text-muted-foreground">Net Balance</p>
          <DollarSign 
            className={summary.netBalance >= 0 ? "text-success" : "text-destructive"} 
            size={18} 
          />
        </div>
        <p className={`text-xl md:text-2xl font-bold ${summary.netBalance >= 0 ? "text-success" : "text-destructive"}`}>
          {formatKES(Math.abs(summary.netBalance))}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {summary.netBalance >= 0 ? 'In your favor' : 'You owe more'}
        </p>
      </Card>

      <Card className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs md:text-sm text-muted-foreground">Pending</p>
          <Clock className="text-warning" size={18} />
        </div>
        <p className="text-xl md:text-2xl font-bold">
          {summary.pendingDebts}
        </p>
        <p className="text-xs text-muted-foreground mt-1">Active debts</p>
      </Card>

      <Card className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs md:text-sm text-muted-foreground">Settled</p>
          <CheckCircle className="text-success" size={18} />
        </div>
        <p className="text-xl md:text-2xl font-bold">
          {summary.settledDebts}
        </p>
        <p className="text-xs text-muted-foreground mt-1">Completed</p>
      </Card>
    </div>
  );
};
