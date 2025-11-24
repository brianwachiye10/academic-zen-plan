import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, TrendingUp, AlertTriangle, Target } from "lucide-react";
import { Transaction } from "@/types";

interface SmartInsightsProps {
  transactions: Transaction[];
  totalIncome: number;
  totalExpenses: number;
  currentBudget?: any;
}

export function SmartInsights({ transactions, totalIncome, totalExpenses, currentBudget }: SmartInsightsProps) {
  const generateInsights = () => {
    const insights: Array<{ type: 'tip' | 'warning' | 'achievement'; message: string; icon: any }> = [];

    // Expense to Income Ratio
    const expenseRatio = totalIncome > 0 ? (totalExpenses / totalIncome) * 100 : 0;
    if (expenseRatio > 95) {
      insights.push({
        type: 'warning',
        message: `You're spending ${expenseRatio.toFixed(0)}% of your income. Consider reducing non-essential expenses.`,
        icon: AlertTriangle
      });
    } else if (expenseRatio < 70) {
      insights.push({
        type: 'achievement',
        message: `Great job! You're only spending ${expenseRatio.toFixed(0)}% of your income.`,
        icon: Target
      });
    }

    // Spending patterns
    const categorySpending = transactions.reduce((acc, t) => {
      if (t.type === 'expense') {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
      }
      return acc;
    }, {} as Record<string, number>);

    const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0];
    if (topCategory && topCategory[1] > totalExpenses * 0.3) {
      insights.push({
        type: 'tip',
        message: `${topCategory[0]} is your biggest expense (${((topCategory[1] / totalExpenses) * 100).toFixed(0)}%). Look for savings opportunities here.`,
        icon: Lightbulb
      });
    }

    // Budget adherence
    if (currentBudget) {
      const overBudgetCategories = Object.entries(currentBudget.categories || {})
        .filter(([_, data]: any) => data.percentage > 100)
        .length;
      
      if (overBudgetCategories > 0) {
        insights.push({
          type: 'warning',
          message: `You're over budget in ${overBudgetCategories} ${overBudgetCategories === 1 ? 'category' : 'categories'}. Review and adjust your spending.`,
          icon: AlertTriangle
        });
      }
    }

    // Savings potential
    const savingsAmount = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? (savingsAmount / totalIncome) * 100 : 0;
    if (savingsRate > 0 && savingsRate < 15) {
      insights.push({
        type: 'tip',
        message: `Try to save at least 20% of your income. You could save KES ${(totalIncome * 0.20 - savingsAmount).toFixed(2)} more.`,
        icon: TrendingUp
      });
    }

    // Transaction frequency
    const avgDailySpend = totalExpenses / 30;
    insights.push({
      type: 'tip',
      message: `Your average daily spending is KES ${avgDailySpend.toFixed(2)}. Try meal prepping to reduce food costs.`,
      icon: Lightbulb
    });

    return insights.slice(0, 4); // Return top 4 insights
  };

  const insights = generateInsights();

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'warning': return 'border-l-warning bg-warning/5';
      case 'achievement': return 'border-l-success bg-success/5';
      default: return 'border-l-primary bg-primary/5';
    }
  };

  const getIconColor = (type: string) => {
    switch (type) {
      case 'warning': return 'text-warning';
      case 'achievement': return 'text-success';
      default: return 'text-primary';
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb className="text-accent" size={24} />
        <h3 className="text-xl font-semibold">Smart Insights</h3>
        <Badge variant="secondary" className="ml-auto">AI-Powered</Badge>
      </div>

      <div className="space-y-3">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <div
              key={index}
              className={`p-4 rounded-lg border-l-4 transition-all hover:shadow-md ${getInsightColor(insight.type)}`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`flex-shrink-0 mt-0.5 ${getIconColor(insight.type)}`} size={18} />
                <p className="text-sm leading-relaxed">{insight.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
