import { supabase } from '@/integrations/supabase/client';

export interface Debt {
  id: string;
  user_id: string;
  person_name: string;
  amount: number;
  original_amount: number;
  description: string | null;
  due_date: string | null;
  status: string;
  is_owed_to_me: boolean;
  created_at: string;
  updated_at: string;
  settlements?: DebtSettlement[];
}

export interface DebtSettlement {
  id: string;
  debt_id: string;
  amount: number;
  payment_method: string | null;
  notes: string | null;
  settled_at: string;
  created_at: string;
}

export interface DebtSummary {
  totalOwedToMe: number;
  totalIOwe: number;
  netBalance: number;
  pendingDebts: number;
  settledDebts: number;
}

// Get all debts for the current user
export const getDebts = async (): Promise<Debt[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

// Get debts with settlements
export const getDebtsWithSettlements = async (): Promise<Debt[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: debts, error: debtsError } = await supabase
    .from('debts')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (debtsError) throw debtsError;

  const debtIds = debts?.map(d => d.id) || [];
  
  if (debtIds.length === 0) return [];

  const { data: settlements, error: settlementsError } = await supabase
    .from('debt_settlements')
    .select('*')
    .in('debt_id', debtIds)
    .order('settled_at', { ascending: false });

  if (settlementsError) throw settlementsError;

  return debts.map(debt => ({
    ...debt,
    settlements: settlements?.filter(s => s.debt_id === debt.id) || []
  }));
};

// Calculate debt summary
export const getDebtSummary = async (): Promise<DebtSummary> => {
  const debts = await getDebts();

  const totalOwedToMe = debts
    .filter(d => d.is_owed_to_me && d.status !== 'settled')
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const totalIOwe = debts
    .filter(d => !d.is_owed_to_me && d.status !== 'settled')
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const netBalance = totalOwedToMe - totalIOwe;

  const pendingDebts = debts.filter(d => d.status === 'pending' || d.status === 'partially_paid').length;
  const settledDebts = debts.filter(d => d.status === 'settled').length;

  return {
    totalOwedToMe,
    totalIOwe,
    netBalance,
    pendingDebts,
    settledDebts
  };
};

// Create a new debt
export const createDebt = async (debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'status' | 'amount'>): Promise<Debt> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('debts')
    .insert({
      user_id: user.id,
      person_name: debt.person_name,
      amount: debt.original_amount,
      original_amount: debt.original_amount,
      description: debt.description,
      due_date: debt.due_date,
      is_owed_to_me: debt.is_owed_to_me,
      status: 'pending'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

// Update a debt
export const updateDebt = async (id: string, updates: Partial<Debt>): Promise<Debt> => {
  const { settlements: _s, ...rest } = updates as any;
  const { data, error } = await supabase
    .from('debts')
    .update(rest)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

// Delete a debt
export const deleteDebt = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('debts')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

// Create a settlement
export const createSettlement = async (settlement: Omit<DebtSettlement, 'id' | 'created_at'>): Promise<DebtSettlement> => {
  const { data, error } = await supabase
    .from('debt_settlements')
    .insert(settlement)
    .select()
    .single();

  if (error) throw error;
  return data;
};

// Get settlements for a specific debt
export const getSettlements = async (debtId: string): Promise<DebtSettlement[]> => {
  const { data, error } = await supabase
    .from('debt_settlements')
    .select('*')
    .eq('debt_id', debtId)
    .order('settled_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

// Get all settlements
export const getAllSettlements = async (): Promise<DebtSettlement[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const debts = await getDebts();
  const debtIds = debts.map(d => d.id);

  if (debtIds.length === 0) return [];

  const { data, error } = await supabase
    .from('debt_settlements')
    .select('*')
    .in('debt_id', debtIds)
    .order('settled_at', { ascending: false });

  if (error) throw error;
  return data || [];
};
