import { useEffect, useState } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, addMonths, isWithinInterval, addDays, addWeeks, addYears } from 'date-fns';
import { DebtDashboard } from '@/components/debt/DebtDashboard';
import { AddDebtDialog } from '@/components/debt/AddDebtDialog';
import { DebtList } from '@/components/debt/DebtList';
import { DebtHistory } from '@/components/debt/DebtHistory';
import { DebtVisualization } from '@/components/debt/DebtVisualization';
import { getDebtsWithSettlements, getDebtSummary, Debt, DebtSummary } from '@/services/debtService';
import { FinancialDashboard } from '@/components/budget/FinancialDashboard';
import { RecordExpenseDialog } from '@/components/budget/RecordExpenseDialog';
import { ExpenseHistory } from '@/components/budget/ExpenseHistory';
import { ExpenseChart } from '@/components/budget/ExpenseChart';
import { RoommateBalances } from '@/components/budget/RoommateBalances';
import { Layout } from '@/components/Layout';
import { 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Calendar as CalendarIcon,
  DollarSign,
  Target,
  AlertCircle,
  Edit,
  Trash2,
  PieChart,
  Users,
  CheckCircle,
  UserPlus,
  UserMinus,
  Receipt,
  TrendingDown as DebtIcon,
  Repeat,
  Power,
  PowerOff,
  Download,
  FileText
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getTransactions, saveTransactions, getBudgets, saveBudgets, getFinancialGoals, saveFinancialGoals } from '@/lib/storage';
import { Transaction, MonthlyBudget, FinancialGoal, TransactionType, PaymentMethod, Roommate, ExpenseSplit, RecurringExpense, RecurringFrequency } from '@/types';
import { toast } from '@/hooks/use-toast';
import { 
  getRoommates, 
  addRoommate, 
  updateRoommate, 
  deleteRoommate,
  getExpenseSplits,
  createExpenseSplit,
  markAsSettled,
  getSettlements,
  createSettlement,
  calculateBalances,
  getRecurringExpenses,
  createRecurringExpense,
  updateRecurringExpense,
  deleteRecurringExpense,
  toggleRecurringExpense,
  bulkCleanupRoommates
} from '@/services/roommateService';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  exportTransactionsToCSV,
  exportTransactionsToPDF,
  exportExpenseSplitsToCSV,
  exportExpenseSplitsToPDF,
  exportSettlementsToCSV,
  exportSettlementsToPDF,
  exportFullReportToPDF
} from '@/lib/exportUtils';

const SHARED_EXPENSE_CATEGORIES = ['Rent', 'Food', 'Water', 'WiFi', 'Gas', 'Electricity', 'Cleaning Supplies'];
const PERSONAL_EXPENSE_CATEGORIES = ['Academic', 'Personal Care', 'Transportation', 'Entertainment', 'Health', 'Technology', 'Savings', 'Other'];
const ALL_EXPENSE_CATEGORIES = [...SHARED_EXPENSE_CATEGORIES, ...PERSONAL_EXPENSE_CATEGORIES];

const INCOME_CATEGORIES = [
  'Allowance', 'Part-time Job', 'Scholarship', 'Family Support', 'Freelance', 'Other'
];

async function runPdfExport(exportFile: () => Promise<void>, label: string) {
  try {
    await exportFile();
    toast({ title: `${label} exported to PDF` });
  } catch (error) {
    console.error(`Unable to export ${label} as PDF:`, error);
    toast({
      title: `Unable to export ${label}`,
      description: 'Please try again.',
      variant: 'destructive',
    });
  }
}

export default function Budget() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [roommates, setRoommates] = useState<Roommate[]>([]);
  const [expenseSplits, setExpenseSplits] = useState<ExpenseSplit[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [debtSummary, setDebtSummary] = useState<DebtSummary>({
    totalOwedToMe: 0,
    totalIOwe: 0,
    netBalance: 0,
    pendingDebts: 0,
    settledDebts: 0
  });
  
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isBudgetDialogOpen, setIsBudgetDialogOpen] = useState(false);
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [isRoommateDialogOpen, setIsRoommateDialogOpen] = useState(false);
  const [isSettleDialogOpen, setIsSettleDialogOpen] = useState(false);
  const [isRecurringDialogOpen, setIsRecurringDialogOpen] = useState(false);
  const [isAddingRoommate, setIsAddingRoommate] = useState(false);
  const [removingRoommateId, setRemovingRoommateId] = useState<string | null>(null);
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'shared' | 'personal'>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  
  // Transaction form state
  const [isSharedExpense, setIsSharedExpense] = useState(false);
  const [selectedRoommates, setSelectedRoommates] = useState<string[]>([]);
  const [splitMethod, setSplitMethod] = useState<'equal' | 'custom'>('equal');
  const [customSplits, setCustomSplits] = useState<Record<string, number>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    // Load local storage data first (instant)
    const localTransactions = getTransactions();
    const localBudgets = getBudgets();
    const localGoals = getFinancialGoals();
    
    setTransactions(localTransactions);
    setBudgets(localBudgets);
    setGoals(localGoals);
    
    // Load backend data in parallel (optimized)
    try {
      const [roommatesData, splitsData, settlementsData, recurringData, debtsData, summaryData] = await Promise.all([
        getRoommates(),
        getExpenseSplits(),
        getSettlements(),
        getRecurringExpenses(),
        getDebtsWithSettlements(),
        getDebtSummary()
      ]);
      
      setRoommates(roommatesData);
      setExpenseSplits(splitsData);
      setSettlements(settlementsData);
      setRecurringExpenses(recurringData);
      setDebts(debtsData);
      setDebtSummary(summaryData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({ 
        title: "Error loading data", 
        description: "Some data may not be available.",
        variant: "destructive" 
      });
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const monthTransactions = transactions.filter(t =>
    isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
  );

  const filteredTransactions = monthTransactions.filter(t => {
    if (filterType === 'shared') return t.isShared;
    if (filterType === 'personal') return !t.isShared;
    if (filterType !== 'all' && filterType !== t.type) return false;
    if (filterCategory !== 'all' && t.category !== filterCategory) return false;
    return true;
  });

  const totalIncome = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const sharedExpenses = monthTransactions
    .filter(t => t.type === 'expense' && t.isShared)
    .reduce((sum, t) => sum + t.amount, 0);

  const personalExpenses = monthTransactions
    .filter(t => t.type === 'expense' && !t.isShared)
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavings = totalIncome - totalExpenses;

  const currentBudget = budgets.find(b => 
    format(new Date(b.month), 'yyyy-MM') === format(currentMonth, 'yyyy-MM')
  );

  const expensesByCategory = ALL_EXPENSE_CATEGORIES.reduce((acc, category) => {
    const total = monthTransactions
      .filter(t => t.type === 'expense' && t.category === category)
      .reduce((sum, t) => sum + t.amount, 0);
    acc[category] = total;
    return acc;
  }, {} as Record<string, number>);

  // Calculate balances
  const balances = calculateBalances(expenseSplits);
  const totalOwed = Object.values(balances).reduce((sum, debts) => 
    sum + Object.values(debts).reduce((s, amount) => s + amount, 0), 0
  );

  const handleAddTransaction = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const amount = parseFloat(formData.get('amount') as string);
    const transactionId = Date.now().toString();
    
    const newTransaction: Transaction = {
      id: transactionId,
      type: formData.get('type') as TransactionType,
      amount,
      currency: 'KES',
      category: formData.get('category') as string,
      description: formData.get('description') as string,
      date: new Date(formData.get('date') as string),
      paymentMethod: formData.get('paymentMethod') as PaymentMethod,
      tags: [],
      isShared: isSharedExpense
    };

    const updated = [...transactions, newTransaction];
    setTransactions(updated);
    saveTransactions(updated);

    // Create expense split if shared
    if (isSharedExpense && selectedRoommates.length > 0) {
      try {
        const activeRoommates = roommates.filter(r => selectedRoommates.includes(r.id));
        const totalPeople = activeRoommates.length + 1; // +1 for user
        
        let participants: Array<{ roommate_id?: string; participant_name: string; amount_owed: number }> = [];
        
        if (splitMethod === 'equal') {
          const perPersonAmount = amount / totalPeople;
          participants = activeRoommates.map(r => ({
            roommate_id: r.id,
            participant_name: r.name,
            amount_owed: perPersonAmount
          }));
        } else {
          participants = activeRoommates.map(r => ({
            roommate_id: r.id,
            participant_name: r.name,
            amount_owed: customSplits[r.id] || 0
          }));
        }

        await createExpenseSplit(transactionId, amount, splitMethod, participants);
        await loadData();
        toast({ title: "Shared expense added successfully!" });
      } catch (error) {
        console.error('Error creating split:', error);
        toast({ title: "Error creating expense split", variant: "destructive" });
      }
    } else {
      toast({ title: "Transaction added successfully!" });
    }

    setIsAddDialogOpen(false);
    setIsSharedExpense(false);
    setSelectedRoommates([]);
    setCustomSplits({});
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
    
    ALL_EXPENSE_CATEGORIES.forEach(category => {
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

  const handleAddRoommate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isAddingRoommate) return;
    
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    
    if (!name || !name.trim()) {
      toast({ title: "Please enter a name", variant: "destructive" });
      return;
    }
    
    setIsAddingRoommate(true);
    try {
      await addRoommate({
        user_id: '', // Will be set by service
        name: name.trim(),
        email: formData.get('email') as string || undefined,
        phone: formData.get('phone') as string || undefined,
        is_active: true
      });
      
      // Optimistically update local state
      const newRoommates = await getRoommates();
      setRoommates(newRoommates);
      
      setIsRoommateDialogOpen(false);
      toast({ title: "Roommate added successfully!" });
      e.currentTarget.reset();
    } catch (error: any) {
      console.error('Error adding roommate:', error);
      const message = error.message || "Error adding roommate";
      toast({ title: message, variant: "destructive" });
    } finally {
      setIsAddingRoommate(false);
    }
  };

  const handleRemoveRoommate = async (id: string) => {
    if (removingRoommateId === id) return;
    if (!confirm('Are you sure you want to remove this roommate?')) return;
    
    setRemovingRoommateId(id);
    try {
      await deleteRoommate(id);
      
      // Optimistically update local state
      setRoommates(prev => prev.filter(r => r.id !== id));
      
      toast({ title: "Roommate removed successfully" });
    } catch (error) {
      console.error('Error removing roommate:', error);
      toast({ title: "Error removing roommate", variant: "destructive" });
      // Reload data on error
      await loadData();
    } finally {
      setRemovingRoommateId(null);
    }
  };

  const handleBulkCleanup = async () => {
    if (!confirm('This will remove all inactive roommates and duplicate entries. Continue?')) return;
    
    setIsCleaningUp(true);
    try {
      const result = await bulkCleanupRoommates();
      
      // Refresh roommate list
      const newRoommates = await getRoommates();
      setRoommates(newRoommates);
      
      toast({ 
        title: "Cleanup Complete!",
        description: `Removed ${result.totalRemoved} roommate(s): ${result.inactiveRemoved} inactive, ${result.duplicatesRemoved} duplicates`
      });
    } catch (error) {
      console.error('Error during cleanup:', error);
      toast({ 
        title: "Cleanup failed", 
        description: "Could not complete the cleanup operation",
        variant: "destructive" 
      });
    } finally {
      setIsCleaningUp(false);
    }
  };

  const handleMarkSettled = async (participantId: string, amountOwed: number) => {
    try {
      await markAsSettled(participantId, amountOwed);
      await loadData();
      toast({ title: "Payment marked as settled!" });
    } catch (error) {
      console.error('Error settling payment:', error);
      toast({ title: "Error settling payment", variant: "destructive" });
    }
  };

  const handleRecordSettlement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    try {
      await createSettlement({
        payer_name: formData.get('payer') as string,
        payee_name: 'You',
        amount: parseFloat(formData.get('amount') as string),
        currency: 'KES',
        payment_method: formData.get('paymentMethod') as string,
        notes: formData.get('notes') as string,
        settlement_date: new Date()
      });
      await loadData();
      setIsSettleDialogOpen(false);
      toast({ title: "Settlement recorded!" });
      e.currentTarget.reset();
    } catch (error) {
      console.error('Error recording settlement:', error);
      toast({ title: "Error recording settlement", variant: "destructive" });
    }
  };

  const handleAddRecurringExpense = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    try {
      const amount = parseFloat(formData.get('amount') as string);
      const frequency = formData.get('frequency') as RecurringFrequency;
      const startDate = new Date(formData.get('startDate') as string);
      const splitMethod = formData.get('splitMethod') as 'equal' | 'custom';
      
      // Get selected roommate checkboxes
      const form = e.currentTarget;
      const checkboxes = form.querySelectorAll('input[name="participants"]:checked');
      const selectedRoommateIds = Array.from(checkboxes).map((cb: any) => cb.value);
      
      if (selectedRoommateIds.length === 0) {
        toast({ title: "Please select at least one roommate", variant: "destructive" });
        return;
      }
      
      // Calculate next occurrence
      let nextOccurrence = new Date(startDate);
      if (frequency === 'daily') nextOccurrence = addDays(startDate, 1);
      else if (frequency === 'weekly') nextOccurrence = addWeeks(startDate, 1);
      else if (frequency === 'monthly') nextOccurrence = addMonths(startDate, 1);
      else if (frequency === 'yearly') nextOccurrence = addYears(startDate, 1);
      
      // Create participants
      const participantRoommates = roommates.filter(r => selectedRoommateIds.includes(r.id));
      const amountPerPerson = splitMethod === 'equal' ? amount / participantRoommates.length : 0;
      
      const participants = participantRoommates.map(roommate => ({
        roommate_id: roommate.id,
        participant_name: roommate.name,
        amount_owed: amountPerPerson
      }));
      
      await createRecurringExpense({
        name: formData.get('name') as string,
        amount,
        currency: 'KES',
        frequency,
        start_date: startDate,
        next_occurrence: nextOccurrence,
        split_method: splitMethod,
        is_active: true,
        category: formData.get('category') as string,
        notes: formData.get('notes') as string || undefined
      }, participants);
      
      await loadData();
      setIsRecurringDialogOpen(false);
      toast({ title: "Recurring expense created successfully!" });
      e.currentTarget.reset();
    } catch (error) {
      console.error('Error creating recurring expense:', error);
      toast({ title: "Failed to create recurring expense", variant: "destructive" });
    }
  };

  const handleToggleRecurring = async (id: string, isActive: boolean) => {
    try {
      await toggleRecurringExpense(id, !isActive);
      await loadData();
      toast({ title: `Recurring expense ${!isActive ? 'activated' : 'paused'} successfully!` });
    } catch (error) {
      console.error('Error toggling recurring expense:', error);
      toast({ title: "Failed to toggle recurring expense", variant: "destructive" });
    }
  };

  const handleDeleteRecurringExpense = async (id: string) => {
    try {
      await deleteRecurringExpense(id);
      await loadData();
      toast({ title: "Recurring expense deleted successfully!" });
    } catch (error) {
      console.error('Error deleting recurring expense:', error);
      toast({ title: "Failed to delete recurring expense", variant: "destructive" });
    }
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Total Income</p>
            <TrendingUp className="text-success" size={20} />
          </div>
          <p className="text-2xl font-bold text-success">KES {totalIncome.toFixed(2)}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Shared Expenses</p>
            <Users className="text-primary" size={20} />
          </div>
          <p className="text-2xl font-bold text-primary">KES {sharedExpenses.toFixed(2)}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Personal Expenses</p>
            <TrendingDown className="text-orange-500" size={20} />
          </div>
          <p className="text-2xl font-bold text-orange-500">KES {personalExpenses.toFixed(2)}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Net Savings</p>
            <DollarSign className={netSavings >= 0 ? "text-success" : "text-destructive"} size={20} />
          </div>
          <p className={`text-2xl font-bold ${netSavings >= 0 ? 'text-success' : 'text-destructive'}`}>
            KES {Math.abs(netSavings).toFixed(2)}
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Amount Owed</p>
            <DebtIcon className="text-destructive" size={20} />
          </div>
          <p className="text-2xl font-bold text-destructive">KES {totalOwed.toFixed(2)}</p>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto gap-1">
          <TabsTrigger value="overview" className="text-xs sm:text-sm">Overview</TabsTrigger>
          <TabsTrigger value="expenses" className="text-xs sm:text-sm">Expenses</TabsTrigger>
          <TabsTrigger value="debts" className="text-xs sm:text-sm">Debts</TabsTrigger>
          <TabsTrigger value="balances" className="text-xs sm:text-sm">Balances</TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs sm:text-sm">Analytics</TabsTrigger>
          <TabsTrigger value="roommates" className="text-xs sm:text-sm">Roommates</TabsTrigger>
        </TabsList>

        {/* Overview Tab - NEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
            <div>
              <h2 className="text-xl md:text-2xl font-bold">Financial Overview</h2>
              <p className="text-sm text-muted-foreground">Real-time financial dashboard</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <RecordExpenseDialog onSuccess={loadData} />
              <AddDebtDialog onSuccess={loadData} />
            </div>
          </div>

          <FinancialDashboard />
          <ExpenseChart />
        </TabsContent>

        {/* Expenses Tab - NEW */}
        <TabsContent value="expenses" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Expense History</h2>
            <RecordExpenseDialog onSuccess={loadData} />
          </div>
          <ExpenseHistory />
        </TabsContent>

        {/* Balances Tab - NEW */}
        <TabsContent value="balances" className="space-y-4">
          <h2 className="text-xl font-bold mb-4">Roommate Balances</h2>
          <RoommateBalances />
        </TabsContent>

        {/* Analytics Tab - NEW */}
        <TabsContent value="analytics" className="space-y-6">
          <h2 className="text-xl font-bold">Spending Analytics</h2>
          <ExpenseChart />
          <DebtVisualization debts={debts} />
        </TabsContent>

        {/* Debt Tracking Tab */}
        <TabsContent value="debts" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Debt Management</h2>
              <p className="text-muted-foreground">Track money owed to you and debts you owe</p>
            </div>
            <AddDebtDialog onSuccess={loadData} />
          </div>

          <DebtDashboard summary={debtSummary} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <div className="p-4 border-b">
                <h3 className="font-semibold">All Debts</h3>
              </div>
              <div className="p-4">
                <DebtList debts={debts} onUpdate={loadData} />
              </div>
            </Card>

            <Card>
              <div className="p-4 border-b">
                <h3 className="font-semibold">Quick Summary</h3>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Active Debts</p>
                  <p className="text-2xl font-bold">{debtSummary.pendingDebts}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold">{debtSummary.settledDebts}</p>
                </div>
                <div className="pt-3 border-t">
                  <p className="text-sm text-muted-foreground mb-2">Status</p>
                  {debtSummary.netBalance >= 0 ? (
                    <Badge className="bg-success text-white">
                      You're owed KES {Math.abs(debtSummary.netBalance).toFixed(2)} more
                    </Badge>
                  ) : (
                    <Badge variant="destructive">
                      You owe KES {Math.abs(debtSummary.netBalance).toFixed(2)} more
                    </Badge>
                  )}
                </div>
              </div>
            </Card>
          </div>

          <DebtVisualization debts={debts} />

          <Card>
            <div className="p-4 border-b">
              <h3 className="font-semibold">Payment History</h3>
            </div>
            <div className="p-4">
              <DebtHistory debts={debts} />
            </div>
          </Card>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Select value={filterType} onValueChange={(v: any) => setFilterType(v)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-background z-50">
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="shared">Shared Only</SelectItem>
                  <SelectItem value="personal">Personal Only</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-background z-50">
                  <SelectItem value="all">All Categories</SelectItem>
                  {[...INCOME_CATEGORIES, ...ALL_EXPENSE_CATEGORIES].map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <Download size={20} className="mr-2" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => {
                    exportTransactionsToCSV(filteredTransactions, `transactions-${format(new Date(), 'yyyy-MM-dd')}.csv`);
                    toast({ title: "Transactions exported to CSV" });
                  }}>
                    <FileText size={16} className="mr-2" />
                    Export as CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void runPdfExport(
                    () => exportTransactionsToPDF(filteredTransactions, `transactions-${format(new Date(), 'yyyy-MM-dd')}.pdf`),
                    'Transactions',
                  )}>
                    <FileText size={16} className="mr-2" />
                    Export as PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus size={20} className="mr-2" />
                    Add Transaction
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add Transaction</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddTransaction} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Type</Label>
                      <Select name="type" defaultValue="expense" required>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          <SelectItem value="income">Income</SelectItem>
                          <SelectItem value="expense">Expense</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Amount (KES)</Label>
                      <Input name="amount" type="number" step="0.01" required />
                    </div>
                  </div>

                  <div>
                    <Label>Category</Label>
                    <Select name="category" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50 max-h-[300px] overflow-y-auto">
                        <SelectItem value="income-header" disabled className="font-semibold">Income Categories</SelectItem>
                        {INCOME_CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                        <SelectItem value="shared-header" disabled className="font-semibold">Shared Expense Categories</SelectItem>
                        {SHARED_EXPENSE_CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                        <SelectItem value="personal-header" disabled className="font-semibold">Personal Expense Categories</SelectItem>
                        {PERSONAL_EXPENSE_CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Description</Label>
                    <Input name="description" required />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Date</Label>
                      <Input name="date" type="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} required />
                    </div>

                    <div>
                      <Label>Payment Method</Label>
                      <Select name="paymentMethod" defaultValue="mobile_money">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                          <SelectItem value="mobile_money">M-Pesa</SelectItem>
                          <SelectItem value="card">Card</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Shared Expense Section */}
                  <div className="border-t pt-4">
                    <div className="flex items-center space-x-2 mb-4">
                      <Checkbox 
                        id="shared"
                        checked={isSharedExpense}
                        onCheckedChange={(checked) => setIsSharedExpense(checked as boolean)}
                      />
                      <Label htmlFor="shared" className="font-semibold">
                        This is a shared expense with roommates
                      </Label>
                    </div>

                    {isSharedExpense && roommates.filter(r => r.is_active).length > 0 && (
                      <div className="space-y-4 pl-6">
                        <div>
                          <Label className="mb-2">Split with:</Label>
                          <div className="space-y-2">
                            {roommates.filter(r => r.is_active).map(roommate => (
                              <div key={roommate.id} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`roommate-${roommate.id}`}
                                  checked={selectedRoommates.includes(roommate.id)}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      setSelectedRoommates([...selectedRoommates, roommate.id]);
                                    } else {
                                      setSelectedRoommates(selectedRoommates.filter(id => id !== roommate.id));
                                    }
                                  }}
                                />
                                <Label htmlFor={`roommate-${roommate.id}`}>{roommate.name}</Label>
                              </div>
                            ))}
                          </div>
                        </div>

                        {selectedRoommates.length > 0 && (
                          <div>
                            <Label>Split Method</Label>
                            <Select value={splitMethod} onValueChange={(v: any) => setSplitMethod(v)}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-background z-50">
                                <SelectItem value="equal">Equal Split</SelectItem>
                                <SelectItem value="custom">Custom Amounts</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {splitMethod === 'custom' && selectedRoommates.length > 0 && (
                          <div className="space-y-2">
                            <Label>Custom amounts for each person:</Label>
                            {roommates.filter(r => selectedRoommates.includes(r.id)).map(roommate => (
                              <div key={roommate.id} className="flex items-center gap-2">
                                <Label className="w-32">{roommate.name}</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  value={customSplits[roommate.id] || ''}
                                  onChange={(e) => setCustomSplits({
                                    ...customSplits,
                                    [roommate.id]: parseFloat(e.target.value) || 0
                                  })}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <Button type="submit" className="w-full">Add Transaction</Button>
                </form>
              </DialogContent>
              </Dialog>
            </div>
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
                        <div className="flex items-center gap-3 mb-1 flex-wrap">
                          <h3 className="font-semibold">{transaction.description}</h3>
                          <Badge variant="outline">{transaction.category}</Badge>
                          <Badge className={transaction.type === 'income' ? 'bg-success' : 'bg-destructive'}>
                            {transaction.type}
                          </Badge>
                          {transaction.isShared && <Badge className="bg-primary">Shared</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(transaction.date), 'MMM d, yyyy')} • {transaction.paymentMethod}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className={`text-xl font-bold ${transaction.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                          {transaction.type === 'income' ? '+' : '-'}KES {transaction.amount.toFixed(2)}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm('Delete this transaction?')) {
                              handleDeleteTransaction(transaction.id);
                            }
                          }}
                          className="hover:bg-destructive/10"
                        >
                          <Trash2 size={16} className="text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Roommates Tab */}
        <TabsContent value="roommates" className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <Button
              variant="outline"
              onClick={handleBulkCleanup}
              disabled={isCleaningUp}
              className="w-full sm:w-auto"
            >
              <Trash2 size={16} className="mr-2" />
              {isCleaningUp ? 'Cleaning...' : 'Clean Up Duplicates'}
            </Button>
            
            <Dialog open={isRoommateDialogOpen} onOpenChange={setIsRoommateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto">
                  <UserPlus size={20} className="mr-2" />
                  Add Roommate
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Roommate</DialogTitle>
                  <DialogDescription>
                    Add a roommate to start splitting expenses
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddRoommate} className="space-y-4">
                  <div>
                    <Label>Name *</Label>
                    <Input name="name" required placeholder="Full name" />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input name="email" type="email" placeholder="email@example.com" />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input name="phone" placeholder="+254..." />
                  </div>
                  <Button type="submit" className="w-full" disabled={isAddingRoommate}>
                    {isAddingRoommate ? 'Adding...' : 'Add Roommate'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {roommates.filter(r => r.is_active).length === 0 ? (
              <Card className="col-span-full p-12 text-center">
                <Users size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-4">No roommates added yet</p>
                <Button onClick={() => setIsRoommateDialogOpen(true)}>Add Your First Roommate</Button>
              </Card>
            ) : (
              roommates.filter(r => r.is_active).map(roommate => (
                <Card key={roommate.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-lg mb-1">{roommate.name}</h3>
                      {roommate.email && (
                        <p className="text-sm text-muted-foreground">{roommate.email}</p>
                      )}
                      {roommate.phone && (
                        <p className="text-sm text-muted-foreground">{roommate.phone}</p>
                      )}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => handleRemoveRoommate(roommate.id)}
                      disabled={removingRoommateId === roommate.id}
                    >
                      <UserMinus size={16} />
                    </Button>
                  </div>
                  
                  {/* Calculate owed amount for this roommate */}
                  {balances[roommate.name] && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm text-muted-foreground mb-1">Amount Owed:</p>
                      <p className="text-xl font-bold text-destructive">
                        KES {Object.values(balances[roommate.name]).reduce((sum, amt) => sum + amt, 0).toFixed(2)}
                      </p>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Recurring Expenses Tab */}
        <TabsContent value="recurring" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-1">Recurring Expenses</h2>
              <p className="text-sm text-muted-foreground">Automate monthly bills and shared costs</p>
            </div>
            <Dialog open={isRecurringDialogOpen} onOpenChange={setIsRecurringDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Repeat size={20} className="mr-2" />
                  Add Recurring Expense
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add Recurring Expense</DialogTitle>
                  <DialogDescription>
                    Set up automatic expense splits that repeat on a schedule
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddRecurringExpense} className="space-y-4">
                  <div>
                    <Label>Expense Name *</Label>
                    <Input name="name" required placeholder="e.g., Monthly Rent" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Amount (KES) *</Label>
                      <Input name="amount" type="number" step="0.01" required />
                    </div>
                    <div>
                      <Label>Category</Label>
                      <Select name="category" defaultValue="Rent">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          {SHARED_EXPENSE_CATEGORIES.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Frequency *</Label>
                      <Select name="frequency" defaultValue="monthly" required>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-background z-50">
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Start Date *</Label>
                      <Input name="startDate" type="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} required />
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2 block">Split With Roommates *</Label>
                    <div className="border rounded-lg p-4 space-y-2 max-h-48 overflow-y-auto">
                      {roommates.filter(r => r.is_active).length === 0 ? (
                        <p className="text-sm text-muted-foreground">No active roommates. Add roommates first.</p>
                      ) : (
                        roommates.filter(r => r.is_active).map(roommate => (
                          <div key={roommate.id} className="flex items-center space-x-2">
                            <Checkbox 
                              id={`recurring-${roommate.id}`}
                              value={roommate.id}
                              name="participants"
                            />
                            <Label htmlFor={`recurring-${roommate.id}`} className="cursor-pointer">
                              {roommate.name}
                            </Label>
                          </div>
                        ))
                      )}
                    </div>
                    <input 
                      type="hidden" 
                      name="selectedRoommates" 
                      value={JSON.stringify(
                        Array.from(document.querySelectorAll('input[name="participants"]:checked'))
                          .map((el: any) => el.value)
                      )}
                    />
                  </div>

                  <div>
                    <Label>Split Method</Label>
                    <Select name="splitMethod" defaultValue="equal">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        <SelectItem value="equal">Equal Split</SelectItem>
                        <SelectItem value="custom">Custom Amounts</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Notes (Optional)</Label>
                    <Textarea name="notes" placeholder="Additional details..." />
                  </div>

                  <Button type="submit" className="w-full">Create Recurring Expense</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recurringExpenses.length === 0 ? (
              <Card className="col-span-full p-12 text-center">
                <Repeat size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-4">No recurring expenses set up yet</p>
                <Button onClick={() => setIsRecurringDialogOpen(true)}>Add Your First Recurring Expense</Button>
              </Card>
            ) : (
              recurringExpenses.map(expense => (
                <Card key={expense.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-lg">{expense.name}</h3>
                        <Badge variant={expense.is_active ? "default" : "secondary"}>
                          {expense.is_active ? 'Active' : 'Paused'}
                        </Badge>
                      </div>
                      {expense.category && (
                        <Badge variant="outline" className="mr-2">{expense.category}</Badge>
                      )}
                      <Badge variant="outline">{expense.frequency}</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleToggleRecurring(expense.id, expense.is_active)}
                        title={expense.is_active ? 'Pause' : 'Activate'}
                      >
                        {expense.is_active ? <PowerOff size={16} /> : <Power size={16} />}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteRecurringExpense(expense.id)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-3xl font-bold text-primary mb-1">
                        KES {expense.amount.toFixed(2)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        per {expense.frequency === 'monthly' ? 'month' : expense.frequency === 'weekly' ? 'week' : expense.frequency === 'yearly' ? 'year' : 'day'}
                      </p>
                    </div>

                    <div className="pt-3 border-t">
                      <p className="text-sm text-muted-foreground mb-2">Next occurrence:</p>
                      <p className="font-medium">{format(new Date(expense.next_occurrence), 'MMM d, yyyy')}</p>
                    </div>

                    {expense.participants && expense.participants.length > 0 && (
                      <div className="pt-3 border-t">
                        <p className="text-sm text-muted-foreground mb-2">Split among:</p>
                        <div className="flex flex-wrap gap-2">
                          {expense.participants.map(participant => (
                            <div key={participant.id} className="flex items-center gap-1">
                              <Badge variant="secondary" className="text-xs">
                                {participant.participant_name}: KES {participant.amount_owed.toFixed(2)}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {expense.notes && (
                      <div className="pt-3 border-t">
                        <p className="text-sm text-muted-foreground">{expense.notes}</p>
                      </div>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>

          <Card className="p-6 bg-muted/50">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="text-primary mt-0.5" />
              <div>
                <h3 className="font-semibold mb-1">How Recurring Expenses Work</h3>
                <p className="text-sm text-muted-foreground">
                  Recurring expenses automatically create new expense splits based on your schedule. 
                  The system processes these expenses daily and creates transactions with splits for each roommate.
                  You can pause or delete recurring expenses at any time.
                </p>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Settlements Tab */}
        <TabsContent value="settlements" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-1">Outstanding Balances</h2>
              <p className="text-sm text-muted-foreground">Track and settle shared expenses</p>
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <Download size={20} className="mr-2" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => {
                    exportExpenseSplitsToCSV(expenseSplits, `expense-splits-${format(new Date(), 'yyyy-MM-dd')}.csv`);
                    toast({ title: "Expense splits exported to CSV" });
                  }}>
                    <FileText size={16} className="mr-2" />
                    Export Splits as CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void runPdfExport(
                    () => exportExpenseSplitsToPDF(expenseSplits, `expense-splits-${format(new Date(), 'yyyy-MM-dd')}.pdf`),
                    'Expense splits',
                  )}>
                    <FileText size={16} className="mr-2" />
                    Export Splits as PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => {
                    exportSettlementsToCSV(settlements, `settlements-${format(new Date(), 'yyyy-MM-dd')}.csv`);
                    toast({ title: "Settlements exported to CSV" });
                  }}>
                    <FileText size={16} className="mr-2" />
                    Export Payments as CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void runPdfExport(
                    () => exportSettlementsToPDF(settlements, `settlements-${format(new Date(), 'yyyy-MM-dd')}.pdf`),
                    'Settlements',
                  )}>
                    <FileText size={16} className="mr-2" />
                    Export Payments as PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void runPdfExport(
                    () => exportFullReportToPDF(transactions, expenseSplits, settlements, `financial-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`),
                    'Financial report',
                  )}>
                    <FileText size={16} className="mr-2" />
                    Full Financial Report
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Dialog open={isSettleDialogOpen} onOpenChange={setIsSettleDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <CheckCircle size={20} className="mr-2" />
                    Record Payment
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Record Payment</DialogTitle>
                  <DialogDescription>
                    Record a payment received from a roommate
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleRecordSettlement} className="space-y-4">
                  <div>
                    <Label>Who Paid</Label>
                    <Select name="payer" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select roommate" />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        {roommates.filter(r => r.is_active).map(r => (
                          <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Amount (KES)</Label>
                    <Input name="amount" type="number" step="0.01" required />
                  </div>
                  <div>
                    <Label>Payment Method</Label>
                    <Select name="paymentMethod" defaultValue="mobile_money">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="mobile_money">M-Pesa</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Notes (Optional)</Label>
                    <Textarea name="notes" placeholder="Add any notes..." />
                  </div>
                  <Button type="submit" className="w-full">Record Payment</Button>
                </form>
              </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Outstanding Balances */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(balances).map(([person, debts]) => (
              <Card key={person} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-lg mb-1">{person}</h3>
                    <p className="text-sm text-muted-foreground">owes you</p>
                  </div>
                  <Receipt size={20} className="text-muted-foreground" />
                </div>
                <p className="text-3xl font-bold text-destructive mb-4">
                  KES {Object.values(debts).reduce((sum, amt) => sum + amt, 0).toFixed(2)}
                </p>
                
                {/* Show breakdown of individual unpaid expenses */}
                {expenseSplits
                  .filter(split => split.participants.some(p => p.participant_name === person && !p.is_settled))
                  .map(split => (
                    <div key={split.id} className="mb-2 pb-2 border-b last:border-0">
                      {split.participants
                        .filter(p => p.participant_name === person && !p.is_settled)
                        .map(participant => (
                          <div key={participant.id} className="flex justify-between items-center">
                            <p className="text-sm text-muted-foreground">
                              KES {participant.amount_owed.toFixed(2)} owed
                            </p>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleMarkSettled(participant.id, participant.amount_owed)}
                            >
                              Mark Paid
                            </Button>
                          </div>
                        ))}
                    </div>
                  ))}
              </Card>
            ))}
            
            {Object.keys(balances).length === 0 && (
              <Card className="col-span-full p-12 text-center">
                <CheckCircle size={48} className="mx-auto mb-4 text-success opacity-50" />
                <p className="text-muted-foreground">All expenses are settled!</p>
              </Card>
            )}
          </div>

          {/* Settlement History */}
          {settlements.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Payment History</h3>
              <Card className="p-6">
                <div className="space-y-3">
                  {settlements.slice(0, 10).map(settlement => (
                    <div key={settlement.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="font-medium">{settlement.payer_name} → {settlement.payee_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(settlement.settlement_date), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <p className="text-lg font-bold text-success">
                        +KES {settlement.amount.toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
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
                  
                  <div>
                    <h4 className="font-semibold mb-2">Shared Expenses</h4>
                    {SHARED_EXPENSE_CATEGORIES.map(category => (
                      <div key={category} className="mb-3">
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
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-2">Personal Expenses</h4>
                    {PERSONAL_EXPENSE_CATEGORIES.map(category => (
                      <div key={category} className="mb-3">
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
                  </div>
                  <Button type="submit" className="w-full">Save Budget</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {currentBudget ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {ALL_EXPENSE_CATEGORIES.map(category => {
                const categoryData = currentBudget.categories[category];
                if (!categoryData || categoryData.budgeted === 0) return null;

                const status = getBudgetStatus(categoryData.percentage);
                const isShared = SHARED_EXPENSE_CATEGORIES.includes(category);
                
                return (
                  <Card key={category} className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{category}</h3>
                        {isShared && <Badge variant="outline" className="text-xs">Shared</Badge>}
                      </div>
                      <Badge className={status.color}>{status.label}</Badge>
                    </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Spent</span>
                          <span className="font-medium">KES {categoryData.spent.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Budget</span>
                          <span className="font-medium">KES {categoryData.budgeted.toFixed(2)}</span>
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
                    <Label>Target Amount (KES)</Label>
                    <Input name="targetAmount" type="number" step="0.01" required />
                  </div>
                  <div>
                    <Label>Current Amount (KES)</Label>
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
                      <SelectContent className="bg-background z-50">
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
                        <span className="font-medium">KES {goal.currentAmount.toFixed(2)} / KES {goal.targetAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                      
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{progress.toFixed(1)}% complete</span>
                        <span className="text-muted-foreground">KES {remaining.toFixed(2)} remaining</span>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3">Shared Expenses</h4>
                <div className="space-y-3">
                  {SHARED_EXPENSE_CATEGORIES.map(category => {
                    const amount = expensesByCategory[category] || 0;
                    if (amount === 0) return null;
                    
                    const percentage = sharedExpenses > 0 ? (amount / sharedExpenses) * 100 : 0;
                    
                    return (
                      <div key={category}>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">{category}</span>
                          <span className="text-sm font-medium">KES {amount.toFixed(2)} ({percentage.toFixed(1)}%)</span>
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
              </div>

              <div>
                <h4 className="font-medium mb-3">Personal Expenses</h4>
                <div className="space-y-3">
                  {PERSONAL_EXPENSE_CATEGORIES.map(category => {
                    const amount = expensesByCategory[category] || 0;
                    if (amount === 0) return null;
                    
                    const percentage = personalExpenses > 0 ? (amount / personalExpenses) * 100 : 0;
                    
                    return (
                      <div key={category}>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">{category}</span>
                          <span className="text-sm font-medium">KES {amount.toFixed(2)} ({percentage.toFixed(1)}%)</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="h-full bg-orange-500 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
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
                  <span className="text-muted-foreground">Shared Transactions</span>
                  <span className="font-medium text-primary">
                    {monthTransactions.filter(t => t.isShared).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Personal Transactions</span>
                  <span className="font-medium text-orange-500">
                    {monthTransactions.filter(t => !t.isShared && t.type === 'expense').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Active Roommates</span>
                  <span className="font-medium">
                    {roommates.filter(r => r.is_active).length}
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
                      Great job! You saved KES {netSavings.toFixed(2)} this month.
                    </p>
                  </div>
                )}

                {totalOwed > 0 && (
                  <div className="flex items-start gap-3 p-3 bg-orange-500/10 rounded-lg">
                    <Users className="text-orange-500 flex-shrink-0 mt-0.5" size={20} />
                    <p className="text-sm">
                      Your roommates owe you KES {totalOwed.toFixed(2)} in total.
                    </p>
                  </div>
                )}

                {sharedExpenses > personalExpenses && (
                  <div className="flex items-start gap-3 p-3 bg-primary/10 rounded-lg">
                    <PieChart className="text-primary flex-shrink-0 mt-0.5" size={20} />
                    <p className="text-sm">
                      Shared expenses (KES {sharedExpenses.toFixed(2)}) are higher than personal expenses this month.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
