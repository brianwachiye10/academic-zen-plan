import { useEffect, useState } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, addMonths, isWithinInterval, startOfDay } from 'date-fns';
import { 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Filter, 
  Calendar as CalendarIcon,
  DollarSign,
  Target,
  AlertCircle,
  Edit,
  Trash2,
  PieChart
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getTransactions, saveTransactions, getBudgets, saveBudgets, getFinancialGoals, saveFinancialGoals } from '@/lib/storage';
import { Transaction, MonthlyBudget, FinancialGoal, TransactionType, PaymentMethod } from '@/types';
import { toast } from '@/hooks/use-toast';

const EXPENSE_CATEGORIES = [
  'Academic', 'Housing', 'Food', 'Transportation', 'Personal Care',
  'Entertainment', 'Health', 'Technology', 'Savings', 'Other'
];

const INCOME_CATEGORIES = [
  'Allowance', 'Part-time Job', 'Scholarship', 'Family Support', 'Freelance', 'Other'
];

export default function Budget() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isBudgetDialogOpen, setIsBudgetDialogOpen] = useState(false);
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    setTransactions(getTransactions());
    setBudgets(getBudgets());
    setGoals(getFinancialGoals());
  }, []);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const monthTransactions = transactions.filter(t =>
    isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
  );

  const filteredTransactions = monthTransactions.filter(t => {
    const typeMatch = filterType === 'all' || t.type === filterType;
    const categoryMatch = filterCategory === 'all' || t.category === filterCategory;
    return typeMatch && categoryMatch;
  });

  const totalIncome = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavings = totalIncome - totalExpenses;

  const currentBudget = budgets.find(b => 
    format(new Date(b.month), 'yyyy-MM') === format(currentMonth, 'yyyy-MM')
  );

  const expensesByCategory = EXPENSE_CATEGORIES.reduce((acc, category) => {
    const total = monthTransactions
      .filter(t => t.type === 'expense' && t.category === category)
      .reduce((sum, t) => sum + t.amount, 0);
    acc[category] = total;
    return acc;
  }, {} as Record<string, number>);

  const handleAddTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      type: formData.get('type') as TransactionType,
      amount: parseFloat(formData.get('amount') as string),
      currency: formData.get('currency') as string || 'USD',
      category: formData.get('category') as string,
      description: formData.get('description') as string,
      date: new Date(formData.get('date') as string),
      paymentMethod: formData.get('paymentMethod') as PaymentMethod,
      tags: []
    };

    const updated = [...transactions, newTransaction];
    setTransactions(updated);
    saveTransactions(updated);
    setIsAddDialogOpen(false);
    toast({ title: "Transaction added successfully!" });
    e.currentTarget.reset();
  };

  const handleDeleteTransaction = (id: string) => {
    const updated = transactions.filter(t => t.id !== id);
    setTransactions(updated);
    saveTransactions(updated);
    toast({ title: "Transaction deleted" });
  };

  const handleSetBudget = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const categories: Record<string, { budgeted: number; spent: number; percentage: number }> = {};
    
    EXPENSE_CATEGORIES.forEach(category => {
      const budgeted = parseFloat(formData.get(`budget-${category}`) as string) || 0;
      const spent = expensesByCategory[category] || 0;
      categories[category] = {
        budgeted,
        spent,
        percentage: budgeted > 0 ? (spent / budgeted) * 100 : 0
      };
    });

    const newBudget: MonthlyBudget = {
      id: Date.now().toString(),
      month: currentMonth,
      categories,
      totalIncome,
      totalExpenses,
      netSavings
    };

    const existing = budgets.findIndex(b => 
      format(new Date(b.month), 'yyyy-MM') === format(currentMonth, 'yyyy-MM')
    );

    let updated;
    if (existing >= 0) {
      updated = [...budgets];
      updated[existing] = newBudget;
    } else {
      updated = [...budgets, newBudget];
    }

    setBudgets(updated);
    saveBudgets(updated);
    setIsBudgetDialogOpen(false);
    toast({ title: "Budget set successfully!" });
  };

  const handleAddGoal = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newGoal: FinancialGoal = {
      id: Date.now().toString(),
      name: formData.get('name') as string,
      targetAmount: parseFloat(formData.get('targetAmount') as string),
      currentAmount: parseFloat(formData.get('currentAmount') as string) || 0,
      deadline: new Date(formData.get('deadline') as string),
      priority: formData.get('priority') as any,
      category: formData.get('category') as string,
      description: formData.get('description') as string
    };

    const updated = [...goals, newGoal];
    setGoals(updated);
    saveFinancialGoals(updated);
    setIsGoalDialogOpen(false);
    toast({ title: "Goal added successfully!" });
    e.currentTarget.reset();
  };

  const getBudgetStatus = (percentage: number) => {
    if (percentage >= 100) return { color: 'bg-destructive', label: 'Over Budget' };
    if (percentage >= 90) return { color: 'bg-orange-500', label: 'Approaching Limit' };
    if (percentage >= 70) return { color: 'bg-warning', label: 'Warning' };
    return { color: 'bg-success', label: 'On Track' };
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Budget Tracker</h1>
          <p className="text-muted-foreground">
            Manage your finances for {format(currentMonth, 'MMMM yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          >
            <CalendarIcon size={20} />
          </Button>
          <Button
            variant="outline"
            onClick={() => setCurrentMonth(new Date())}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          >
            <CalendarIcon size={20} />
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Total Income</p>
            <TrendingUp className="text-success" size={20} />
          </div>
          <p className="text-3xl font-bold text-success">KSh {totalIncome.toFixed(2)}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Total Expenses</p>
            <TrendingDown className="text-destructive" size={20} />
          </div>
          <p className="text-3xl font-bold text-destructive">KSh {totalExpenses.toFixed(2)}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Net Savings</p>
            <DollarSign className={netSavings >= 0 ? "text-success" : "text-destructive"} size={20} />
          </div>
          <p className={`text-3xl font-bold ${netSavings >= 0 ? 'text-success' : 'text-destructive'}`}>
            KSh {Math.abs(netSavings).toFixed(2)}
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Budget Status</p>
            <PieChart className="text-primary" size={20} />
          </div>
          <p className="text-lg font-semibold">
            {currentBudget ? (
              <Badge className={getBudgetStatus(
                (totalExpenses / Object.values(currentBudget.categories).reduce((sum, c) => sum + c.budgeted, 0)) * 100
              ).color}>
                {getBudgetStatus(
                  (totalExpenses / Object.values(currentBudget.categories).reduce((sum, c) => sum + c.budgeted, 0)) * 100
                ).label}
              </Badge>
            ) : (
              <span className="text-muted-foreground text-sm">No budget set</span>
            )}
          </p>
        </Card>
      </div>

      <Tabs defaultValue="transactions" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="budget">Budget</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Select value={filterType} onValueChange={(v: any) => setFilterType(v)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {[...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus size={20} className="mr-2" />
                  Add Transaction
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add Transaction</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddTransaction} className="space-y-4">
                  <div>
                    <Label>Type</Label>
                    <Select name="type" defaultValue="expense" required>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="income">Income</SelectItem>
                        <SelectItem value="expense">Expense</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Amount</Label>
                    <Input name="amount" type="number" step="0.01" required />
                  </div>

                  <div>
                    <Label>Currency</Label>
                    <Input name="currency" defaultValue="KSH" required />
                  </div>

                  <div>
                    <Label>Category</Label>
                    <Select name="category" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="income-header" disabled>Income Categories</SelectItem>
                        {INCOME_CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                        <SelectItem value="expense-header" disabled>Expense Categories</SelectItem>
                        {EXPENSE_CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Description</Label>
                    <Input name="description" required />
                  </div>

                  <div>
                    <Label>Date</Label>
                    <Input name="date" type="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} required />
                  </div>

                  <div>
                    <Label>Payment Method</Label>
                    <Select name="paymentMethod" defaultValue="cash">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="mobile_money">Mobile Money</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button type="submit" className="w-full">Add Transaction</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="p-6">
            <div className="space-y-3">
              {filteredTransactions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <DollarSign size={48} className="mx-auto mb-3 opacity-50" />
                  <p>No transactions for this period</p>
                </div>
              ) : (
                filteredTransactions
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map(transaction => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-semibold">{transaction.description}</h3>
                          <Badge variant="outline">{transaction.category}</Badge>
                          <Badge className={transaction.type === 'income' ? 'bg-success' : 'bg-destructive'}>
                            {transaction.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(transaction.date), 'MMM d, yyyy')} • {transaction.paymentMethod}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className={`text-xl font-bold ${transaction.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                          {transaction.type === 'income' ? '+' : '-'}KSh {transaction.amount.toFixed(2)}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteTransaction(transaction.id)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Budget Tab */}
        <TabsContent value="budget" className="space-y-6">
          <div className="flex justify-end">
            <Dialog open={isBudgetDialogOpen} onOpenChange={setIsBudgetDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Edit size={20} className="mr-2" />
                  Set Budget
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Set Monthly Budget</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSetBudget} className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Set budget limits for each expense category
                  </p>
                  {EXPENSE_CATEGORIES.map(category => (
                    <div key={category}>
                      <Label>{category}</Label>
                      <Input
                        name={`budget-${category}`}
                        type="number"
                        step="0.01"
                        defaultValue={currentBudget?.categories[category]?.budgeted || 0}
                        placeholder="0.00"
                      />
                    </div>
                  ))}
                  <Button type="submit" className="w-full">Save Budget</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {currentBudget ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {EXPENSE_CATEGORIES.map(category => {
                const categoryData = currentBudget.categories[category];
                if (!categoryData || categoryData.budgeted === 0) return null;

                const status = getBudgetStatus(categoryData.percentage);
                
                return (
                  <Card key={category} className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold">{category}</h3>
                      <Badge className={status.color}>{status.label}</Badge>
                    </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Spent</span>
                          <span className="font-medium">KSh {categoryData.spent.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Budget</span>
                          <span className="font-medium">KSh {categoryData.budgeted.toFixed(2)}</span>
                        </div>
                      <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full transition-all ${status.color}`}
                          style={{ width: `${Math.min(categoryData.percentage, 100)}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground text-right">
                        {categoryData.percentage.toFixed(1)}% used
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="p-12 text-center">
              <AlertCircle size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">No budget set for this month</p>
              <Button onClick={() => setIsBudgetDialogOpen(true)}>Set Budget Now</Button>
            </Card>
          )}
        </TabsContent>

        {/* Goals Tab */}
        <TabsContent value="goals" className="space-y-6">
          <div className="flex justify-end">
            <Dialog open={isGoalDialogOpen} onOpenChange={setIsGoalDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus size={20} className="mr-2" />
                  Add Goal
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Financial Goal</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddGoal} className="space-y-4">
                  <div>
                    <Label>Goal Name</Label>
                    <Input name="name" required placeholder="e.g., New Laptop" />
                  </div>
                  <div>
                    <Label>Target Amount</Label>
                    <Input name="targetAmount" type="number" step="0.01" required />
                  </div>
                  <div>
                    <Label>Current Amount</Label>
                    <Input name="currentAmount" type="number" step="0.01" defaultValue="0" />
                  </div>
                  <div>
                    <Label>Deadline</Label>
                    <Input name="deadline" type="date" required />
                  </div>
                  <div>
                    <Label>Priority</Label>
                    <Select name="priority" defaultValue="medium">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Category</Label>
                    <Input name="category" required placeholder="e.g., Technology" />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Input name="description" placeholder="Optional details" />
                  </div>
                  <Button type="submit" className="w-full">Add Goal</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {goals.length === 0 ? (
              <Card className="col-span-2 p-12 text-center">
                <Target size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-4">No financial goals yet</p>
                <Button onClick={() => setIsGoalDialogOpen(true)}>Create Your First Goal</Button>
              </Card>
            ) : (
              goals.map(goal => {
                const progress = (goal.currentAmount / goal.targetAmount) * 100;
                const remaining = goal.targetAmount - goal.currentAmount;
                
                return (
                  <Card key={goal.id} className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg mb-1">{goal.name}</h3>
                        <p className="text-sm text-muted-foreground">{goal.category}</p>
                      </div>
                      <Badge>{goal.priority}</Badge>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Progress</span>
                        <span className="font-medium">KSh {goal.currentAmount.toFixed(2)} / KSh {goal.targetAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                      
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{progress.toFixed(1)}% complete</span>
                        <span className="text-muted-foreground">KSh {remaining.toFixed(2)} remaining</span>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        Deadline: {format(new Date(goal.deadline), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Spending by Category</h3>
            <div className="space-y-3">
              {EXPENSE_CATEGORIES.map(category => {
                const amount = expensesByCategory[category] || 0;
                if (amount === 0) return null;
                
                const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
                
                return (
                  <div key={category}>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">{category}</span>
                      <span className="text-sm font-medium">KSh {amount.toFixed(2)} ({percentage.toFixed(1)}%)</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Monthly Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Transactions</span>
                  <span className="font-medium">{monthTransactions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Income Transactions</span>
                  <span className="font-medium text-success">
                    {monthTransactions.filter(t => t.type === 'income').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expense Transactions</span>
                  <span className="font-medium text-destructive">
                    {monthTransactions.filter(t => t.type === 'expense').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average Expense</span>
                  <span className="font-medium">
                    KSh {monthTransactions.filter(t => t.type === 'expense').length > 0
                      ? (totalExpenses / monthTransactions.filter(t => t.type === 'expense').length).toFixed(2)
                      : '0.00'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Savings Rate</span>
                  <span className="font-medium">
                    {totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) : '0'}%
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Insights</h3>
              <div className="space-y-3">
                {totalExpenses > totalIncome && (
                  <div className="flex items-start gap-3 p-3 bg-destructive/10 rounded-lg">
                    <AlertCircle className="text-destructive flex-shrink-0 mt-0.5" size={20} />
                    <p className="text-sm">
                      You're spending more than you earn this month. Consider reducing expenses.
                    </p>
                  </div>
                )}
                
                {netSavings > 0 && (
                  <div className="flex items-start gap-3 p-3 bg-success/10 rounded-lg">
                    <Target className="text-success flex-shrink-0 mt-0.5" size={20} />
                    <p className="text-sm">
                      Great job! You saved KSh {netSavings.toFixed(2)} this month.
                    </p>
                  </div>
                )}

                {Object.entries(expensesByCategory)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 1)
                  .map(([category, amount]) => (
                    amount > 0 && (
                      <div key={category} className="flex items-start gap-3 p-3 bg-primary/10 rounded-lg">
                        <PieChart className="text-primary flex-shrink-0 mt-0.5" size={20} />
                        <p className="text-sm">
                          Your largest expense is {category} at KSh {amount.toFixed(2)}.
                        </p>
                      </div>
                    )
                  ))}
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
