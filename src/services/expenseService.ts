import { supabase } from '@/integrations/supabase/client';

export interface ExpenseRecord {
  id?: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  paidBy: string;
  paidByRoommateId?: string | null;
  participants: Array<{
    name: string;
    roommateId?: string | null;
    amount: number;
  }>;
  isShared: boolean;
  splitMethod: 'equal' | 'custom';
  notes?: string;
}

export interface FinancialSummary {
  totalOwedToMe: number;
  totalIOwe: number;
  netBalance: number;
  pendingDebts: number;
  settledDebts: number;
  totalExpenses: number;
  sharedExpenses: number;
  personalExpenses: number;
}

// Record a new expense with automatic debt creation
export const recordExpense = async (expense: ExpenseRecord): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // 1. Create transaction record
  const { data: transaction, error: transactionError } = await supabase
    .from('transactions')
    .insert({
      user_id: user.id,
      amount: expense.amount,
      category: expense.category,
      type: 'expense',
      description: expense.description,
      date: expense.date
    })
    .select()
    .single();

  if (transactionError) throw transactionError;

  // 2. If it's a shared expense, create expense split and debts
  if (expense.isShared && expense.participants.length > 0) {
    const { data: split, error: splitError } = await supabase
      .from('expense_splits')
      .insert({
        user_id: user.id,
        transaction_id: transaction.id,
        total_amount: expense.amount,
        is_shared: true,
        split_method: expense.splitMethod,
        paid_by: expense.paidBy,
        paid_by_roommate_id: expense.paidByRoommateId,
        notes: expense.notes || expense.description
      })
      .select()
      .single();

    if (splitError) throw splitError;

    // 3. Create split participants
    const participants = expense.participants.map(p => ({
      split_id: split.id,
      participant_name: p.name,
      roommate_id: p.roommateId,
      amount_owed: p.amount,
      amount_paid: 0,
      is_settled: false
    }));

    const { error: participantsError } = await supabase
      .from('split_participants')
      .insert(participants);

    if (participantsError) throw participantsError;

    // 4. Create debts for each participant who owes money
    const paidByName = expense.paidBy || 'You';
    const debtsToCreate = expense.participants
      .filter(p => p.name !== paidByName && p.amount > 0)
      .map(p => ({
        user_id: user.id,
        person_name: p.name,
        amount: p.amount,
        original_amount: p.amount,
        description: `From shared expense: ${expense.description || expense.category}`,
        status: 'pending',
        is_owed_to_me: paidByName === 'You'
      }));

    if (debtsToCreate.length > 0) {
      const { error: debtsError } = await supabase
        .from('debts')
        .insert(debtsToCreate);

      if (debtsError) throw debtsError;
    }
  }
};

// Get financial summary with all key metrics
export const getFinancialSummary = async (): Promise<FinancialSummary> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .rpc('get_financial_summary', { p_user_id: user.id });

  if (error) throw error;

  const result = data?.[0];
  
  if (!result) {
    return {
      totalOwedToMe: 0,
      totalIOwe: 0,
      netBalance: 0,
      pendingDebts: 0,
      settledDebts: 0,
      totalExpenses: 0,
      sharedExpenses: 0,
      personalExpenses: 0
    };
  }

  return {
    totalOwedToMe: Number(result.total_owed_to_me || 0),
    totalIOwe: Number(result.total_i_owe || 0),
    netBalance: Number(result.net_balance || 0),
    pendingDebts: Number(result.pending_debts || 0),
    settledDebts: Number(result.settled_debts || 0),
    totalExpenses: Number(result.total_expenses || 0),
    sharedExpenses: Number(result.shared_expenses || 0),
    personalExpenses: Number(result.personal_expenses || 0)
  };
};

// Get expense history with participants
export const getExpenseHistory = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: splits, error } = await supabase
    .from('expense_splits')
    .select(`
      *,
      split_participants (
        id,
        participant_name,
        amount_owed,
        amount_paid,
        is_settled,
        settled_at
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return splits || [];
};

// Settle a shared expense
export const settleExpense = async (
  participantId: string,
  amount: number,
  paymentMethod?: string,
  notes?: string
) => {
  const { error } = await supabase
    .from('split_participants')
    .update({
      amount_paid: amount,
      is_settled: true,
      settled_at: new Date().toISOString()
    })
    .eq('id', participantId);

  if (error) throw error;
};

// Get roommate balances
// Delete an expense split and related data
export const deleteExpenseSplit = async (splitId: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // First, delete all participants (this will cascade through triggers)
  const { error: participantsError } = await supabase
    .from('split_participants')
    .delete()
    .eq('split_id', splitId);

  if (participantsError) throw participantsError;

  // Then delete the split itself
  const { error: splitError } = await supabase
    .from('expense_splits')
    .delete()
    .eq('id', splitId)
    .eq('user_id', user.id);

  if (splitError) throw splitError;

  // Optionally delete the transaction if it exists
  const { data: split } = await supabase
    .from('expense_splits')
    .select('transaction_id')
    .eq('id', splitId)
    .maybeSingle();

  if (split?.transaction_id) {
    await supabase
      .from('transactions')
      .delete()
      .eq('id', split.transaction_id)
      .eq('user_id', user.id);
  }
};

export const getRoommateBalances = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('split_participants')
    .select(`
      roommate_id,
      participant_name,
      amount_owed,
      amount_paid,
      is_settled,
      split_id,
      expense_splits!inner (
        user_id,
        paid_by,
        total_amount,
        notes,
        created_at
      )
    `)
    .eq('expense_splits.user_id', user.id)
    .order('expense_splits.created_at', { ascending: false });

  if (error) throw error;

  // Aggregate by participant
  const balanceMap = new Map();
  
  data?.forEach(item => {
    const key = item.roommate_id || item.participant_name;
    if (!balanceMap.has(key)) {
      balanceMap.set(key, {
        name: item.participant_name,
        roommateId: item.roommate_id,
        totalOwed: 0,
        totalPaid: 0,
        balance: 0,
        pendingCount: 0,
        settledCount: 0
      });
    }
    
    const balance = balanceMap.get(key);
    balance.totalOwed += Number(item.amount_owed);
    balance.totalPaid += Number(item.amount_paid || 0);
    balance.balance = balance.totalOwed - balance.totalPaid;
    
    if (item.is_settled) {
      balance.settledCount++;
    } else {
      balance.pendingCount++;
    }
  });

  return Array.from(balanceMap.values());
};
