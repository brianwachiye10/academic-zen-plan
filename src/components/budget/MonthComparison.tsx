import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Transaction } from "@/types";
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";

interface MonthComparisonProps {
  transactions: Transaction[];
  currentMonth: Date;
}

export function MonthComparison({ transactions, currentMonth }: MonthComparisonProps) {
  const getMonthData = (month: Date) => {
    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);
    
    const monthTransactions = transactions.filter(t =>
      isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
    );
    
    const income = monthTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const expenses = monthTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    
    return { income, expenses, savings: income - expenses };
  };

  const currentData = getMonthData(currentMonth);
  const lastMonthData = getMonthData(subMonths(currentMonth, 1));
  const twoMonthsAgoData = getMonthData(subMonths(currentMonth, 2));

  const calculateChange = (current: number, previous: number) => {
    if (previous === 0) return { percentage: 0, isIncrease: false };
    const change = ((current - previous) / previous) * 100;
    return {
      percentage: Math.abs(change),
      isIncrease: change > 0
    };
  };

  const incomeChange = calculateChange(currentData.income, lastMonthData.income);
  const expenseChange = calculateChange(currentData.expenses, lastMonthData.expenses);
  const savingsChange = calculateChange(currentData.savings, lastMonthData.savings);

  const getTrendIcon = (isIncrease: boolean, isGoodTrend: boolean) => {
    if (isIncrease === isGoodTrend) {
      return <TrendingUp className="text-success" size={16} />;
    }
    if (!isIncrease && !isGoodTrend) {
      return <TrendingDown className="text-destructive" size={16} />;
    }
    return <Minus className="text-muted-foreground" size={16} />;
  };

  return (
    <Card className="p-6">
      <h3 className="text-xl font-semibold mb-4">Month-over-Month Trends</h3>

      <div className="space-y-4">
        {/* Income Trend */}
        <div className="p-4 rounded-lg bg-success/5 border border-success/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Income</span>
            <div className="flex items-center gap-1">
              {getTrendIcon(incomeChange.isIncrease, true)}
              <span className={`text-sm font-semibold ${incomeChange.isIncrease ? 'text-success' : 'text-destructive'}`}>
                {incomeChange.percentage.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">{format(subMonths(currentMonth, 2), 'MMM')}</p>
              <p className="font-semibold">KES {twoMonthsAgoData.income.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{format(subMonths(currentMonth, 1), 'MMM')}</p>
              <p className="font-semibold">KES {lastMonthData.income.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{format(currentMonth, 'MMM')}</p>
              <p className="font-semibold text-success">KES {currentData.income.toFixed(0)}</p>
            </div>
          </div>
        </div>

        {/* Expenses Trend */}
        <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Expenses</span>
            <div className="flex items-center gap-1">
              {getTrendIcon(expenseChange.isIncrease, false)}
              <span className={`text-sm font-semibold ${!expenseChange.isIncrease ? 'text-success' : 'text-destructive'}`}>
                {expenseChange.percentage.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">{format(subMonths(currentMonth, 2), 'MMM')}</p>
              <p className="font-semibold">KES {twoMonthsAgoData.expenses.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{format(subMonths(currentMonth, 1), 'MMM')}</p>
              <p className="font-semibold">KES {lastMonthData.expenses.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{format(currentMonth, 'MMM')}</p>
              <p className="font-semibold text-destructive">KES {currentData.expenses.toFixed(0)}</p>
            </div>
          </div>
        </div>

        {/* Savings Trend */}
        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Net Savings</span>
            <div className="flex items-center gap-1">
              {getTrendIcon(savingsChange.isIncrease, true)}
              <span className={`text-sm font-semibold ${savingsChange.isIncrease ? 'text-success' : 'text-destructive'}`}>
                {savingsChange.percentage.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">{format(subMonths(currentMonth, 2), 'MMM')}</p>
              <p className="font-semibold">KES {twoMonthsAgoData.savings.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{format(subMonths(currentMonth, 1), 'MMM')}</p>
              <p className="font-semibold">KES {lastMonthData.savings.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{format(currentMonth, 'MMM')}</p>
              <p className={`font-semibold ${currentData.savings >= 0 ? 'text-primary' : 'text-destructive'}`}>
                KES {currentData.savings.toFixed(0)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
