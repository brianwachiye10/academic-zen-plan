import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface BudgetHealthScoreProps {
  totalIncome: number;
  totalExpenses: number;
  budgetUtilization: number;
  savingsRate: number;
}

export function BudgetHealthScore({
  totalIncome,
  totalExpenses,
  budgetUtilization,
  savingsRate
}: BudgetHealthScoreProps) {
  // Calculate health score (0-100)
  const calculateHealthScore = () => {
    let score = 100;
    
    // Penalize if expenses > income
    if (totalExpenses > totalIncome) {
      score -= 30;
    }
    
    // Penalize based on budget utilization
    if (budgetUtilization > 100) score -= 25;
    else if (budgetUtilization > 90) score -= 15;
    else if (budgetUtilization > 80) score -= 10;
    
    // Reward savings
    if (savingsRate > 30) score += 10;
    else if (savingsRate > 20) score += 5;
    else if (savingsRate < 10) score -= 15;
    
    return Math.max(0, Math.min(100, score));
  };

  const healthScore = calculateHealthScore();
  
  const getScoreStatus = () => {
    if (healthScore >= 80) return {
      label: "Excellent",
      color: "text-success",
      icon: CheckCircle,
      message: "Your finances are in great shape!"
    };
    if (healthScore >= 60) return {
      label: "Good",
      color: "text-primary",
      icon: TrendingUp,
      message: "You're managing well, keep it up!"
    };
    if (healthScore >= 40) return {
      label: "Fair",
      color: "text-warning",
      icon: AlertCircle,
      message: "Consider reviewing your spending habits"
    };
    return {
      label: "Needs Attention",
      color: "text-destructive",
      icon: TrendingDown,
      message: "Time to create a better budget plan"
    };
  };

  const status = getScoreStatus();
  const StatusIcon = status.icon;

  return (
    <Card className="p-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/10 to-accent/10 rounded-full blur-3xl"></div>
      
      <div className="relative space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">Budget Health Score</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={cn("text-4xl font-bold", status.color)}>{healthScore}</span>
              <span className="text-muted-foreground text-lg">/100</span>
            </div>
          </div>
          <StatusIcon className={cn("w-12 h-12", status.color)} />
        </div>

        <Progress value={healthScore} className="h-3" />
        
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={cn("text-sm font-semibold", status.color)}>{status.label}</span>
          </div>
          <p className="text-sm text-muted-foreground">{status.message}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <div>
            <p className="text-xs text-muted-foreground">Budget Used</p>
            <p className="text-lg font-semibold">{budgetUtilization.toFixed(0)}%</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Savings Rate</p>
            <p className="text-lg font-semibold">{savingsRate.toFixed(0)}%</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
