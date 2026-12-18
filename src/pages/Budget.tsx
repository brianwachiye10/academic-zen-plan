import { useCallback, useEffect, useMemo, useState } from 'react';
import { format, startOfMonth, endOfMonth, subMonths, addMonths, isWithinInterval, addDays, addWeeks, addYears } from 'date-fns';
import { DebtDashboard } from '@/components/debt/DebtDashboard';
import { AddDebtDialog } from '@/components/debt/AddDebtDialog';
import { DebtList } from '@/components/debt/DebtList';
import { DebtHistory } from '@/components/debt/DebtHistory';
import { DebtVisualization } from '@/components/debt/DebtVisualization';
import { getDebtsWithSettlements, Debt } from '@/services/debtService';
import { FinancialDashboard, DashboardSummary } from '@/components/budget/FinancialDashboard';
import { RecordExpenseDialog } from '@/components/budget/RecordExpenseDialog';
import { RecordSettlementDialog } from '@/components/budget/RecordSettlementDialog';
import { ExpenseHistory } from '@/components/budget/ExpenseHistory';
import { ExpenseChart } from '@/components/budget/ExpenseChart';
import {
  TrendingUp,
  Plus,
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
  Repeat,
  Power,
  PowerOff,
  Download,
  FileText,
  ChevronLeft,
  ChevronRight,
  WifiOff
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// localStorage is only an offline cache now; the backend is the source of truth.
import {
  getTransactions as getCachedTransactions,
  saveTransactions as cacheTransactions,
  getBudgets as getCachedBudgets,
  saveBudgets as cacheBudgets,
  getFinancialGoals as getCachedGoals,
  saveFinancialGoals as cacheGoals
} from '@/lib/storage';
import {
  getTransactions,
  saveTransaction,
  deleteTransaction,
  getBudgets,
  saveBudget,
  getFinancialGoals,
  saveFinancialGoal,
  deleteFinancialGoal
} from '@/services/dataService';
import { recordExpense, deleteExpenseSplit } from '@/services/expenseService';
import { buildUnifiedBalances, markParticipantPaid } from '@/services/balanceService';
import { formatKES } from '@/lib/currency';
import { Transaction, MonthlyBudget, FinancialGoal, TransactionType, Roommate, ExpenseSplit, RecurringExpense, RecurringFrequency } from '@/types';
import { toast } from '@/hooks/use-toast';
import { 
  getRoommates, 
  addRoommate, 
  deleteRoommate,
  getExpenseSplits,
  getSettlements,
  getRecurringExpenses,
  createRecurringExpense,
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

const LEGACY_MIGRATION_KEY = 'budget:legacy-local-migrated:v1';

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

/** Parse a yyyy-MM-dd form value at local noon so the day never shifts across time zones. */
const parseFormDate = (value: string): Date => new Date(`${value}T12:00:00`);

/**
 * One-time import of records that older versions of this page kept only in
 * localStorage, so they are not lost when the cache is replaced by backend data.
 */
async function migrateLegacyLocalData(): Promise<number> {
  if (localStorage.getItem(LEGACY_MIGRATION_KEY)) return 0;
  let imported = 0;
  const localTransactions = getCachedTransactions();
  const localBudgets = getCachedBudgets();
  const localGoals = getCachedGoals();

  for (const t of localTransactions) {
    await saveTransaction({ ...t, id: crypto.randomUUID() });
    imported++;
  }
  for (const b of localBudgets) {
    await saveBudget({ ...b, id: crypto.randomUUID() });
    imported++;
  }
  for (const g of localGoals) {
    await saveFinancialGoal({ ...g, id: crypto.randomUUID() });
    imported++;
  }
  localStorage.setItem(LEGACY_MIGRATION_KEY, new Date().toISOString());
  return imported;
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
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  // Bumped after every load so self-fetching widgets (chart, split history) remount with fresh data.
  const [dataVersion, setDataVersion] = useState(0);
  
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isSavingTransaction, setIsSavingTransaction] = useState(false);
  const [isBudgetDialogOpen, setIsBudgetDialogOpen] = useState(false);
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [isRoommateDialogOpen, setIsRoommateDialogOpen] = useState(false);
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

  /**
   * Loads everything from the backend. Transactions, budgets and goals fall back
   * to the local cache ONLY if the request fails (offline); on success the cache is refreshed.
   */
  const loadData = useCallback(async () => {
    try {
      await migrateLegacyLocalData().then(count => {
        if (count > 0) toast({ title: 'Local data synced', description: `${count} saved record(s) were moved to your account.` });
      });
    } catch (error) {
      console.error('Legacy local data migration failed (will retry next load):', error);
    }

    // Never overwrite the local copy until legacy local-only data has been imported.
    const canCache = !!localStorage.getItem(LEGACY_MIGRATION_KEY);

    const [txR, budgetR, goalR, roommateR, splitR, settlementR, recurringR, debtR] = await Promise.allSettled([
      getTransactions(),
      getBudgets(),
      getFinancialGoals(),
      getRoommates(),
      getExpenseSplits(),
      getSettlements(),
      getRecurringExpenses(),
      getDebtsWithSettlements()
    ]);

    let offline = false;

    if (txR.status === 'fulfilled') { setTransactions(txR.value); if (canCache) cacheTransactions(txR.value); }
    else { offline = true; setTransactions(getCachedTransactions()); }

    if (budgetR.status === 'fulfilled') { setBudgets(budgetR.value); if (canCache) cacheBudgets(budgetR.value); }
    else { offline = true; setBudgets(getCachedBudgets()); }

    if (goalR.status === 'fulfilled') { setGoals(goalR.value); if (canCache) cacheGoals(goalR.value); }
    else { offline = true; setGoals(getCachedGoals()); }

    if (roommateR.status === 'fulfilled') setRoommates(roommateR.value);
    if (splitR.status === 'fulfilled') setExpenseSplits(splitR.value);
    if (settlementR.status === 'fulfilled') setSettlements(settlementR.value);
    if (recurringR.status === 'fulfilled') setRecurringExpenses(recurringR.value);
    if (debtR.status === 'fulfilled') setDebts(debtR.value);

    const failed = [txR, budgetR, goalR, roommateR, splitR, settlementR, recurringR, debtR].filter(r => r.status === 'rejected');
    failed.forEach(r => console.error('Error loading data:', (r as PromiseRejectedResult).reason));

    setIsOffline(offline);
    if (failed.length > 0) {
      toast({
        title: offline ? 'You appear to be offline' : 'Error loading data',
        description: offline ? 'Showing your last saved data.' : 'Some data may not be available.',
        variant: 'destructive'
      });
    }
    setIsLoading(false);
    setDataVersion(v => v + 1);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  // A transaction is "shared" when a shared split points at it.
  const sharedTransactionIds = useMemo(
    () => new Set(expenseSplits.filter(s => s.is_shared !== false).map(s => String(s.transaction_id))),
    [expenseSplits]
  );

  const allTransactions = useMemo(
    () => transactions.map(t => ({ ...t, isShared: sharedTransactionIds.has(String(t.id)) })),
    [transactions, sharedTransactionIds]
  );

  const monthTransactions = allTransactions.filter(t =>
    isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
  );

  const filteredTransactions = monthTransactions.filter(t => {
    if (filterType === 'shared') return t.isShared;
    if (filterType === 'personal') return !t.isShared;
    if (filterType !== 'all' && filterType !== t.type) return false;
    if (filterCategory !== 'all' && t.category !== filterCategory) return false;
    return true;
  });

  const sumBy = (list: Transaction[], predicate: (t: Transaction) => boolean) =>
    list.filter(predicate).reduce((sum, t) => sum + t.amount, 0);

  const totalIncome = sumBy(monthTransactions, t => t.type === 'income');
  const totalExpenses = sumBy(monthTransactions, t => t.type === 'expense');
  const sharedExpenses = sumBy(monthTransactions, t => t.type === 'expense' && !!t.isShared);
  const personalExpenses = sumBy(monthTransactions, t => t.type === 'expense' && !t.isShared);
  const netSavings = totalIncome - totalExpenses;

  const currentBudget = budgets.find(b => 
    format(new Date(b.month), 'yyyy-MM') === format(currentMonth, 'yyyy-MM')
  );

  const expensesByCategory = ALL_EXPENSE_CATEGORIES.reduce((acc, category) => {
    acc[category] = sumBy(monthTransactions, t => t.type === 'expense' && t.category === category);
    return acc;
  }, {} as Record<string, number>);

  // Single, non-conflicting view of what people owe you / you owe (debts + split balances).
  const unified = useMemo(() => buildUnifiedBalances(debts, expenseSplits), [debts, expenseSplits]);
  const owedByName = useMemo(
    () => Object.fromEntries(unified.people.filter(p => p.net > 0).map(p => [p.name, p.net])),
    [unified]
  );

  const dashboardSummary: DashboardSummary = {
    totalOwedToMe: unified.owedToMe,
    totalIOwe: unified.iOwe,
    netBalance: unified.net,
    pendingDebts: unified.pendingCount,
    settledDebts: unified.settledCount,
    totalIncome,
    totalExpenses,
    sharedExpenses,
    personalExpenses,
    netSavings
  };

  // Month-over-month + 6 month trend (analytics)
  const trend = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const month = subMonths(currentMonth, 5 - i);
      const interval = { start: startOfMonth(month), end: endOfMonth(month) };
      const inMonth = allTransactions.filter(t => isWithinInterval(new Date(t.date), interval));
      return {
        label: format(month, 'MMM'),
        income: inMonth.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expenses: inMonth.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
      };
    });
  }, [allTransactions, currentMonth]);
  const maxTrend = Math.max(1, ...trend.map(t => Math.max(t.income, t.expenses)));
  const previousMonth = trend[trend.length - 2];
  const expenseChange = previousMonth && previousMonth.expenses > 0
    ? ((totalExpenses - previousMonth.expenses) / previousMonth.expenses) * 100
    : null;

  const handleAddTransaction = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSavingTransaction) return;
    const form = e.currentTarget;
    const formData = new FormData(form);
    
    const amount = parseFloat(formData.get('amount') as string);
    const type = formData.get('type') as TransactionType;
    const category = formData.get('category') as string;
    const description = formData.get('description') as string;
    const date = parseFormDate(formData.get('date') as string);

    if (!(amount > 0)) {
      toast({ title: "Enter an amount greater than zero", variant: "destructive" });
      return;
    }
    if (!category) {
      toast({ title: "Please choose a category", variant: "destructive" });
      return;
    }

    const shareWith = type === 'expense' && isSharedExpense ? roommates.filter(r => selectedRoommates.includes(r.id)) : [];
    if (isSharedExpense && type === 'expense' && shareWith.length === 0) {
      toast({ title: "Select at least one roommate to split with", variant: "destructive" });
      return;
    }
    if (shareWith.length > 0 && splitMethod === 'custom') {
      const customTotal = shareWith.reduce((sum, r) => sum + (customSplits[r.id] || 0), 0);
      if (customTotal > amount) {
        toast({ title: "Custom amounts exceed the total", description: `They add up to ${formatKES(customTotal)} but the expense is ${formatKES(amount)}.`, variant: "destructive" });
        return;
      }
    }

    setIsSavingTransaction(true);
    try {
      if (shareWith.length > 0) {
        const perPerson = amount / (shareWith.length + 1); // +1 for you
        await recordExpense({
          amount,
          description,
          category,
          date: date.toISOString(),
          paidBy: 'You',
          paidByRoommateId: null,
          isShared: true,
          splitMethod,
          participants: shareWith.map(r => ({
            name: r.name,
            roommateId: r.id,
            amount: splitMethod === 'equal' ? perPerson : (customSplits[r.id] || 0)
          }))
        });
        toast({ title: "Shared expense added successfully!" });
      } else {
        await saveTransaction({
          id: crypto.randomUUID(),
          type,
          amount,
          currency: 'KES',
          category,
          description,
          date,
          paymentMethod: 'cash',
          tags: []
        });
        toast({ title: "Transaction added successfully!" });
      }

      await loadData();
      setIsAddDialogOpen(false);
      setIsSharedExpense(false);
      setSelectedRoommates([]);
      setCustomSplits({});
      form.reset();
    } catch (error) {
      console.error('Error saving transaction:', error);
      toast({ title: "Could not save transaction", description: "Check your connection and try again.", variant: "destructive" });
    } finally {
      setIsSavingTransaction(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    try {
      const split = expenseSplits.find(s => String(s.transaction_id) === String(id));
      if (split) {
        await deleteExpenseSplit(split.id); // removes participants, split and the transaction
      } else {
        await deleteTransaction(id);
      }
      await loadData();
      toast({ title: "Transaction deleted" });
    } catch (error) {
      console.error('Error deleting transaction:', error);
      toast({ title: "Could not delete transaction", variant: "destructive" });
    }
  };

  const handleSetBudget = async (e: React.FormEvent<HTMLFormElement>) => {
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

    try {
      await saveBudget({
        id: crypto.randomUUID(),
        month: startOfMonth(currentMonth),
        categories,
        totalIncome,
        totalExpenses,
        netSavings
      });
      await loadData();
      setIsBudgetDialogOpen(false);
      toast({ title: "Budget saved!" });
    } catch (error) {
      console.error('Error saving budget:', error);
      toast({ title: "Could not save budget", variant: "destructive" });
    }
  };

  const handleAddGoal = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    
    try {
      await saveFinancialGoal({
        id: crypto.randomUUID(),
        name: formData.get('name') as string,
        targetAmount: parseFloat(formData.get('targetAmount') as string),
        currentAmount: parseFloat(formData.get('currentAmount') as string) || 0,
        deadline: parseFormDate(formData.get('deadline') as string),
        priority: formData.get('priority') as any,
        category: formData.get('category') as string
      });
      await loadData();
      setIsGoalDialogOpen(false);
      toast({ title: "Goal added successfully!" });
      form.reset();
    } catch (error) {
      console.error('Error saving goal:', error);
      toast({ title: "Could not save goal", variant: "destructive" });
    }
  };

  const handleDeleteGoal = async (id: string) => {
    if (!confirm('Delete this goal?')) return;
    try {
      await deleteFinancialGoal(id);
      await loadData();
      toast({ title: "Goal deleted" });
    } catch (error) {
      console.error('Error deleting goal:', error);
      toast({ title: "Could not delete goal", variant: "destructive" });
    }
  };

  const handleAddRoommate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isAddingRoommate) return;
    
    const form = e.currentTarget;
    const formData = new FormData(form);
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
      
      setRoommates(await getRoommates());
      
      setIsRoommateDialogOpen(false);
      toast({ title: "Roommate added successfully!" });
      form.reset();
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
      setRoommates(prev => prev.filter(r => r.id !== id));
      toast({ title: "Roommate removed successfully" });
    } catch (error) {
      console.error('Error removing roommate:', error);
      toast({ title: "Error removing roommate", variant: "destructive" });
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
      setRoommates(await getRoommates());
      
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

  const handleMarkSettled = async (participantId: string) => {
    try {
      await markParticipantPaid(participantId); // updates the split row and any matching open debt
      await loadData();
      toast({ title: "Payment marked as settled!" });
    } catch (error) {
      console.error('Error settling payment:', error);
      toast({ title: "Error settling payment", variant: "destructive" });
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
    if (percentage >= 90) return { color: 'bg-destructive/70', label: 'Approaching Limit' };
    if (percentage >= 70) return { color: 'bg-warning', label: 'Warning' };
    return { color: 'bg-success', label: 'On Track' };
  };


  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-4xl font-bold mb-2">Budget Tracker</h1>
          <p className="text-muted-foreground">
            Manage your finances for {format(currentMonth, 'MMMM yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 touch-manipulation">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          >
            <ChevronLeft size={20} />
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
            aria-label="Next month"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          >
            <ChevronRight size={20} />
          </Button>
        </div>
      </div>

      {isOffline && (
        <Card className="p-3 flex items-center gap-3 border-warning/50 bg-warning/10">
          <WifiOff size={18} className="text-warning shrink-0" />
          <p className="text-sm text-foreground">
            You appear to be offline. Showing your last saved transactions, budgets and goals; changes can&apos;t be saved until you reconnect.
          </p>
        </Card>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <div className="p-1 border border-border/50 bg-muted/40 rounded-xl">
        <TabsList className="flex w-full overflow-x-auto no-scrollbar justify-start sm:grid sm:grid-cols-6 h-auto p-0 gap-1 bg-transparent">
          <TabsTrigger value="overview" className="text-xs sm:text-sm touch-pan-x no-scrollbar shrink-0 px-3.5 py-1.5 touch-manipulation">Overview</TabsTrigger>
          <TabsTrigger value="expenses" className="text-xs sm:text-sm touch-pan-x no-scrollbar shrink-0 px-3.5 py-1.5 touch-manipulation">Expenses</TabsTrigger>
          <TabsTrigger value="debts" className="text-xs sm:text-sm touch-pan-x no-scrollbar shrink-0 px-3.5 py-1.5 touch-manipulation">Debts</TabsTrigger>
          <TabsTrigger value="budgets" className="text-xs sm:text-sm touch-pan-x no-scrollbar shrink-0 px-3.5 py-1.5 touch-manipulation">Budgets</TabsTrigger>
          <TabsTrigger value="recurring" className="text-xs sm:text-sm touch-pan-x no-scrollbar shrink-0 px-3.5 py-1.5 touch-manipulation">Recurring</TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs sm:text-sm touch-pan-x no-scrollbar shrink-0 px-3.5 py-1.5 touch-manipulation">Analytics</TabsTrigger>
        </TabsList>
        </div>

        {/* 1. Overview */}
        <TabsContent value="overview" className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-xl md:text-2xl font-bold">Financial Overview</h2>
              <p className="text-sm text-muted-foreground">Debts and shared balances combined into one net position</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <RecordExpenseDialog onSuccess={loadData} />
              <AddDebtDialog onSuccess={loadData} />
            </div>
          </div>

          <FinancialDashboard
            summary={dashboardSummary}
            periodLabel={format(currentMonth, 'MMM yyyy')}
            loading={isLoading}
          />
        </TabsContent>

        {/* 2. Expenses: logging, transaction history, filters, exports and splits */}
        <TabsContent value="expenses" className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-xl md:text-2xl font-bold">Expenses</h2>
              <p className="text-sm text-muted-foreground">Transactions for {format(currentMonth, 'MMMM yyyy')} and shared splits</p>
            </div>
            <RecordExpenseDialog onSuccess={loadData} />
          </div>

          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Transaction History</h3>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Select value={filterType} onValueChange={(v: any) => setFilterType(v)}>
                <SelectTrigger className="w-full sm:w-40">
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
                <SelectTrigger className="w-full sm:w-48">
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
                    Add Income / Transaction
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto touch-manipulation">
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

                  <Button type="submit" className="w-full" disabled={isSavingTransaction}>{isSavingTransaction ? 'Saving...' : 'Add Transaction'}</Button>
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
                [...filteredTransactions]
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map(transaction => (
                    <div
                      key={transaction.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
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
                          {format(new Date(transaction.date), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className={`text-xl font-bold ${transaction.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                          {transaction.type === 'income' ? '+' : '-'}{formatKES(transaction.amount)}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm('Delete this transaction?')) {
                              void handleDeleteTransaction(transaction.id);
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
        
          </section>

          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Shared Expense Splits</h3>
            <ExpenseHistory key={`history-${dataVersion}`} />
          </section>
        </TabsContent>

        {/* 3. Debts & balances (debts + roommate balances + settlements) */}
        <TabsContent value="debts" className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-xl md:text-2xl font-bold">Debts &amp; Balances</h2>
              <p className="text-sm text-muted-foreground">One net position across personal debts and roommate splits</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <AddDebtDialog onSuccess={loadData} />
              <RecordSettlementDialog roommates={roommates} owedByName={owedByName} onSuccess={loadData} />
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
            </div>
          </div>

          <DebtDashboard
            summary={{
              totalOwedToMe: unified.owedToMe,
              totalIOwe: unified.iOwe,
              netBalance: unified.net,
              pendingDebts: unified.pendingCount,
              settledDebts: unified.settledCount
            }}
          />

          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Balances by Person</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {unified.people.map(person => {
                const owesYou = person.net > 0;
                const openRows = expenseSplits
                  .filter(split => split.is_shared !== false && (!split.paid_by || split.paid_by.toLowerCase() === 'you'))
                  .flatMap(split => split.participants
                    .filter(p => p.participant_name === person.name && !p.is_settled && p.amount_owed - p.amount_paid > 0.005)
                    .map(p => ({ split, participant: p })));

                return (
                  <Card key={person.name} className="p-4 md:p-6">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-semibold text-lg">{person.name}</h4>
                        <p className="text-sm text-muted-foreground">{owesYou ? 'owes you' : 'you owe'}</p>
                      </div>
                      <Receipt size={20} className="text-muted-foreground" />
                    </div>
                    <p className={`text-2xl md:text-3xl font-bold mb-3 ${owesYou ? 'text-success' : 'text-destructive'}`}>
                      {formatKES(Math.abs(person.net))}
                    </p>
                    {Math.abs(person.fromDebts) > 0.005 && (
                      <p className="text-xs text-muted-foreground mb-2">
                        Includes {formatKES(Math.abs(person.fromDebts))} from direct IOUs
                      </p>
                    )}
                    {openRows.map(({ split, participant }) => (
                      <div key={participant.id} className="flex justify-between items-center gap-2 py-2 border-t border-border">
                        <p className="text-sm text-muted-foreground">
                          {formatKES(participant.amount_owed - participant.amount_paid)} owed
                          {split.notes ? ` · ${split.notes}` : ''}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="touch-manipulation shrink-0"
                          onClick={() => void handleMarkSettled(participant.id)}
                        >
                          Mark Paid
                        </Button>
                      </div>
                    ))}
                  </Card>
                );
              })}

              {unified.people.length === 0 && (
                <Card className="col-span-full p-12 text-center">
                  <CheckCircle size={48} className="mx-auto mb-4 text-success opacity-50" />
                  <p className="text-muted-foreground">All balances are settled!</p>
                </Card>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Direct Debts (IOUs)</h3>
            <Card>
              <div className="p-4">
                <DebtList debts={unified.standaloneDebts} onUpdate={loadData} />
              </div>
            </Card>
            <DebtVisualization debts={unified.standaloneDebts} />
          </section>

          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Payment History</h3>
            <Card>
              <div className="p-4">
                <DebtHistory debts={unified.standaloneDebts} />
              </div>
            </Card>
            {settlements.length > 0 && (
              <Card className="p-4 md:p-6">
                <h4 className="font-medium mb-3">Roommate Payments Received</h4>
                <div className="space-y-3">
                  {settlements.slice(0, 10).map(settlement => (
                    <div key={settlement.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{settlement.payer_name} → {settlement.payee_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(settlement.settlement_date), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <p className="text-lg font-bold text-success shrink-0">
                        +{formatKES(settlement.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </section>

          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Roommates</h3>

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
              <DialogContent className="max-h-[85vh] overflow-y-auto touch-manipulation">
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
                  
                  {(() => {
                    const person = unified.people.find(p => p.name === roommate.name);
                    if (!person || Math.abs(person.net) < 0.005) return null;
                    return (
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-sm text-muted-foreground mb-1">{person.net > 0 ? 'Owes you:' : 'You owe:'}</p>
                        <p className={`text-xl font-bold ${person.net > 0 ? 'text-success' : 'text-destructive'}`}>
                          {formatKES(Math.abs(person.net))}
                        </p>
                      </div>
                    );
                  })()}
                </Card>
              ))
            )}
          </div>
        
          </section>
        </TabsContent>

        {/* 4. Budgets: monthly limits + savings goals */}
        <TabsContent value="budgets" className="space-y-8">
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold">Monthly Budget Limits</h2>

          <div className="flex justify-end">
            <Dialog open={isBudgetDialogOpen} onOpenChange={setIsBudgetDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Edit size={20} className="mr-2" />
                  Set Budget
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto touch-manipulation">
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
                const savedLimit = currentBudget.categories[category];
                if (!savedLimit || savedLimit.budgeted === 0) return null;
                // Spent is computed live from this month's transactions, not the value saved with the limit.
                const spentNow = expensesByCategory[category] || 0;
                const categoryData = {
                  budgeted: savedLimit.budgeted,
                  spent: spentNow,
                  percentage: (spentNow / savedLimit.budgeted) * 100
                };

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
                          <span className="font-medium">{formatKES(categoryData.spent)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Budget</span>
                          <span className="font-medium">{formatKES(categoryData.budgeted)}</span>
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
        
          </section>

          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold">Savings Goals</h2>

          <div className="flex justify-end">
            <Dialog open={isGoalDialogOpen} onOpenChange={setIsGoalDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus size={20} className="mr-2" />
                  Add Goal
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[85vh] overflow-y-auto touch-manipulation">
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
                const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
                const remaining = goal.targetAmount - goal.currentAmount;
                
                return (
                  <Card key={goal.id} className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg mb-1">{goal.name}</h3>
                        <p className="text-sm text-muted-foreground">{goal.category}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge>{goal.priority}</Badge>
                        <Button variant="ghost" size="icon" onClick={() => void handleDeleteGoal(goal.id)} aria-label="Delete goal">
                          <Trash2 size={16} className="text-destructive" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Progress</span>
                        <span className="font-medium">{formatKES(goal.currentAmount)} / {formatKES(goal.targetAmount)}</span>
                      </div>
                      
                      <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                      
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{progress.toFixed(1)}% complete</span>
                        <span className="text-muted-foreground">{formatKES(remaining)} remaining</span>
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
        
          </section>
        </TabsContent>

        {/* 5. Recurring */}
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
              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto touch-manipulation">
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
                        {formatKES(expense.amount)}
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
                                {participant.participant_name}: {formatKES(participant.amount_owed)}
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

        {/* 6. Analytics */}
        <TabsContent value="analytics" className="space-y-6">
          <ExpenseChart key={`chart-${dataVersion}`} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <Card className="p-4 md:p-6">
              <h3 className="text-lg font-semibold mb-4">Month over Month</h3>
              <div className="space-y-3">
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">This month</span>
                  <span className="font-medium">{formatKES(totalExpenses)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Last month</span>
                  <span className="font-medium">{formatKES(previousMonth?.expenses ?? 0)}</span>
                </div>
                <div className="flex justify-between gap-3 pt-3 border-t border-border">
                  <span className="text-muted-foreground">Change</span>
                  <span className={`font-medium ${expenseChange === null ? 'text-muted-foreground' : expenseChange > 0 ? 'text-destructive' : 'text-success'}`}>
                    {expenseChange === null ? 'No earlier data' : `${expenseChange > 0 ? '+' : ''}${expenseChange.toFixed(1)}%`}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-4 md:p-6">
              <h3 className="text-lg font-semibold mb-4">6-Month Spending Trend</h3>
              <div className="space-y-3">
                {trend.map(point => (
                  <div key={point.label}>
                    <div className="flex justify-between text-sm mb-1 gap-3">
                      <span>{point.label}</span>
                      <span className="text-muted-foreground">{formatKES(point.expenses)}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${(point.expenses / maxTrend) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>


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
                          <span className="text-sm font-medium">{formatKES(amount)} ({percentage.toFixed(1)}%)</span>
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
                          <span className="text-sm font-medium">{formatKES(amount)} ({percentage.toFixed(1)}%)</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="h-full bg-warning rounded-full transition-all"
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
                  <span className="font-medium text-warning">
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
                      Great job! You saved {formatKES(netSavings)} this month.
                    </p>
                  </div>
                )}

                {unified.owedToMe > 0 && (
                  <div className="flex items-start gap-3 p-3 bg-warning/10 rounded-lg">
                    <Users className="text-warning flex-shrink-0 mt-0.5" size={20} />
                    <p className="text-sm">
                      Your roommates owe you {formatKES(unified.owedToMe)} in total.
                    </p>
                  </div>
                )}

                {sharedExpenses > personalExpenses && (
                  <div className="flex items-start gap-3 p-3 bg-primary/10 rounded-lg">
                    <PieChart className="text-primary flex-shrink-0 mt-0.5" size={20} />
                    <p className="text-sm">
                      Shared expenses ({formatKES(sharedExpenses)}) are higher than personal expenses this month.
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
