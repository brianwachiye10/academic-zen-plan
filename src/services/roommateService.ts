import { supabase } from '@/integrations/supabase/client';
import { Roommate, ExpenseSplit, SplitParticipant, Settlement, RecurringExpense, RecurringExpenseParticipant, RecurringFrequency, SplitMethod } from '@/types';

// Roommates
export async function getRoommates(): Promise<Roommate[]> {
  const { data, error } = await supabase
    .from('roommates')
    .select('*')
    .eq('is_active', true)
    .order('name');
  
  if (error) throw error;
  return (data || []).map(r => ({
    ...r,
    move_in_date: r.move_in_date ? new Date(r.move_in_date) : undefined,
    created_at: new Date(r.created_at),
    updated_at: new Date(r.updated_at)
  }));
}

export async function addRoommate(roommate: Omit<Roommate, 'id' | 'created_at' | 'updated_at'>): Promise<Roommate> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Check for duplicate active roommates with the same name
  const { data: existing } = await supabase
    .from('roommates')
    .select('id')
    .eq('user_id', user.id)
    .eq('name', roommate.name.trim())
    .eq('is_active', true)
    .maybeSingle();
  
  if (existing) {
    throw new Error('A roommate with this name already exists');
  }

  const { data, error } = await supabase
    .from('roommates')
    .insert({
      user_id: user.id,
      name: roommate.name.trim(),
      email: roommate.email,
      phone: roommate.phone,
      avatar_url: roommate.avatar_url,
      move_in_date: roommate.move_in_date?.toISOString(),
      is_active: roommate.is_active
    })
    .select()
    .single();
  
  if (error) throw error;
  return {
    ...data,
    move_in_date: data.move_in_date ? new Date(data.move_in_date) : undefined,
    created_at: new Date(data.created_at),
    updated_at: new Date(data.updated_at)
  };
}

export async function updateRoommate(id: string, updates: Partial<Roommate>): Promise<Roommate> {
  const updateData: any = { ...updates };
  if (updates.move_in_date) {
    updateData.move_in_date = updates.move_in_date.toISOString();
  }
  delete updateData.created_at;
  delete updateData.updated_at;
  delete updateData.id;
  
  const { data, error } = await supabase
    .from('roommates')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return {
    ...data,
    move_in_date: data.move_in_date ? new Date(data.move_in_date) : undefined,
    created_at: new Date(data.created_at),
    updated_at: new Date(data.updated_at)
  };
}

export async function deleteRoommate(id: string): Promise<void> {
  const { error } = await supabase
    .from('roommates')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// Expense Splits
export async function getExpenseSplits(): Promise<ExpenseSplit[]> {
  const { data: splits, error } = await supabase
    .from('expense_splits')
    .select(`
      *,
      participants:split_participants(*)
    `)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return (splits || []).map(split => ({
    ...split,
    split_method: split.split_method as 'equal' | 'percentage' | 'custom',
    created_at: new Date(split.created_at),
    participants: (split.participants || []).map((p: any) => ({
      ...p,
      settled_at: p.settled_at ? new Date(p.settled_at) : undefined,
      created_at: new Date(p.created_at)
    }))
  }));
}

export async function createExpenseSplit(
  transactionId: string,
  totalAmount: number,
  splitMethod: 'equal' | 'percentage' | 'custom',
  participants: Array<{ roommate_id?: string; participant_name: string; amount_owed: number }>
): Promise<ExpenseSplit> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: split, error: splitError } = await supabase
    .from('expense_splits')
    .insert({
      user_id: user.id,
      transaction_id: transactionId,
      is_shared: true,
      split_method: splitMethod,
      total_amount: totalAmount
    })
    .select()
    .single();
  
  if (splitError) throw splitError;

  const participantsData = participants.map(p => ({
    split_id: split.id,
    roommate_id: p.roommate_id,
    participant_name: p.participant_name,
    amount_owed: p.amount_owed,
    amount_paid: 0,
    is_settled: false
  }));

  const { data: participantsResult, error: participantsError } = await supabase
    .from('split_participants')
    .insert(participantsData)
    .select();
  
  if (participantsError) throw participantsError;

  return {
    ...split,
    split_method: split.split_method as 'equal' | 'percentage' | 'custom',
    created_at: new Date(split.created_at),
    participants: (participantsResult || []).map((p: any) => ({
      ...p,
      settled_at: p.settled_at ? new Date(p.settled_at) : undefined,
      created_at: new Date(p.created_at)
    }))
  };
}

export async function updateSplitParticipant(
  participantId: string,
  updates: Partial<SplitParticipant>
): Promise<SplitParticipant> {
  const updateData: any = { ...updates };
  if (updates.settled_at) {
    updateData.settled_at = updates.settled_at.toISOString();
  }
  delete updateData.created_at;
  delete updateData.id;
  delete updateData.split_id;
  
  const { data, error } = await supabase
    .from('split_participants')
    .update(updateData)
    .eq('id', participantId)
    .select()
    .single();
  
  if (error) throw error;
  return {
    ...data,
    settled_at: data.settled_at ? new Date(data.settled_at) : undefined,
    created_at: new Date(data.created_at)
  };
}

export async function markAsSettled(participantId: string, amountPaid: number): Promise<SplitParticipant> {
  return updateSplitParticipant(participantId, {
    amount_paid: amountPaid,
    is_settled: true,
    settled_at: new Date()
  });
}

// Settlements
export async function getSettlements(): Promise<Settlement[]> {
  const { data, error } = await supabase
    .from('settlements')
    .select('*')
    .order('settlement_date', { ascending: false });
  
  if (error) throw error;
  return (data || []).map(s => ({
    ...s,
    settlement_date: new Date(s.settlement_date),
    created_at: new Date(s.created_at)
  }));
}

export async function createSettlement(settlement: Omit<Settlement, 'id' | 'user_id' | 'created_at'>): Promise<Settlement> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('settlements')
    .insert({
      user_id: user.id,
      payer_name: settlement.payer_name,
      payee_name: settlement.payee_name,
      amount: settlement.amount,
      currency: settlement.currency,
      payment_method: settlement.payment_method,
      notes: settlement.notes,
      settlement_date: settlement.settlement_date.toISOString()
    })
    .select()
    .single();
  
  if (error) throw error;
  return {
    ...data,
    settlement_date: new Date(data.settlement_date),
    created_at: new Date(data.created_at)
  };
}

// Helper function to calculate balances between roommates
export function calculateBalances(splits: ExpenseSplit[]): Record<string, Record<string, number>> {
  const balances: Record<string, Record<string, number>> = {};
  
  splits.forEach(split => {
    split.participants.forEach(participant => {
      if (!participant.is_settled) {
        const owedAmount = participant.amount_owed - participant.amount_paid;
        if (owedAmount > 0) {
          if (!balances[participant.participant_name]) {
            balances[participant.participant_name] = {};
          }
          balances[participant.participant_name]['You'] = 
            (balances[participant.participant_name]['You'] || 0) + owedAmount;
        }
      }
    });
  });
  
  return balances;
}

// Recurring Expenses
export async function getRecurringExpenses(): Promise<RecurringExpense[]> {
  const { data: expenses, error } = await supabase
    .from('recurring_expenses')
    .select(`
      *,
      participants:recurring_expense_participants(*)
    `)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return (expenses || []).map(expense => ({
    ...expense,
    frequency: expense.frequency as RecurringFrequency,
    split_method: expense.split_method as SplitMethod,
    start_date: new Date(expense.start_date),
    end_date: expense.end_date ? new Date(expense.end_date) : undefined,
    next_occurrence: new Date(expense.next_occurrence),
    created_at: new Date(expense.created_at),
    updated_at: new Date(expense.updated_at),
    participants: (expense.participants || []).map((p: any) => ({
      ...p,
      created_at: new Date(p.created_at)
    }))
  }));
}

export async function createRecurringExpense(
  expense: Omit<RecurringExpense, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'participants'>,
  participants: Array<{ roommate_id?: string; participant_name: string; amount_owed: number }>
): Promise<RecurringExpense> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: recurringExpense, error: expenseError } = await supabase
    .from('recurring_expenses')
    .insert({
      user_id: user.id,
      name: expense.name,
      amount: expense.amount,
      currency: expense.currency,
      frequency: expense.frequency,
      start_date: expense.start_date.toISOString(),
      end_date: expense.end_date?.toISOString(),
      next_occurrence: expense.next_occurrence.toISOString(),
      split_method: expense.split_method,
      is_active: expense.is_active,
      category: expense.category,
      notes: expense.notes
    })
    .select()
    .single();
  
  if (expenseError) throw expenseError;

  const participantsData = participants.map(p => ({
    recurring_expense_id: recurringExpense.id,
    roommate_id: p.roommate_id,
    participant_name: p.participant_name,
    amount_owed: p.amount_owed
  }));

  const { data: participantsResult, error: participantsError } = await supabase
    .from('recurring_expense_participants')
    .insert(participantsData)
    .select();
  
  if (participantsError) throw participantsError;

  return {
    ...recurringExpense,
    frequency: recurringExpense.frequency as RecurringFrequency,
    split_method: recurringExpense.split_method as SplitMethod,
    start_date: new Date(recurringExpense.start_date),
    end_date: recurringExpense.end_date ? new Date(recurringExpense.end_date) : undefined,
    next_occurrence: new Date(recurringExpense.next_occurrence),
    created_at: new Date(recurringExpense.created_at),
    updated_at: new Date(recurringExpense.updated_at),
    participants: (participantsResult || []).map((p: any) => ({
      ...p,
      created_at: new Date(p.created_at)
    }))
  };
}

export async function updateRecurringExpense(
  id: string,
  updates: Partial<RecurringExpense>
): Promise<RecurringExpense> {
  const updateData: any = { ...updates };
  if (updates.start_date) updateData.start_date = updates.start_date.toISOString();
  if (updates.end_date) updateData.end_date = updates.end_date.toISOString();
  if (updates.next_occurrence) updateData.next_occurrence = updates.next_occurrence.toISOString();
  
  delete updateData.created_at;
  delete updateData.updated_at;
  delete updateData.id;
  delete updateData.user_id;
  delete updateData.participants;
  
  const { data, error } = await supabase
    .from('recurring_expenses')
    .update(updateData)
    .eq('id', id)
    .select(`
      *,
      participants:recurring_expense_participants(*)
    `)
    .single();
  
  if (error) throw error;
  return {
    ...data,
    frequency: data.frequency as RecurringFrequency,
    split_method: data.split_method as SplitMethod,
    start_date: new Date(data.start_date),
    end_date: data.end_date ? new Date(data.end_date) : undefined,
    next_occurrence: new Date(data.next_occurrence),
    created_at: new Date(data.created_at),
    updated_at: new Date(data.updated_at),
    participants: (data.participants || []).map((p: any) => ({
      ...p,
      created_at: new Date(p.created_at)
    }))
  };
}

export async function deleteRecurringExpense(id: string): Promise<void> {
  const { error } = await supabase
    .from('recurring_expenses')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

export async function toggleRecurringExpense(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('recurring_expenses')
    .update({ is_active: isActive })
    .eq('id', id);
  
  if (error) throw error;
}

// Bulk cleanup: Remove all inactive roommates and duplicates
export async function bulkCleanupRoommates(): Promise<{ 
  inactiveRemoved: number; 
  duplicatesRemoved: number; 
  totalRemoved: number 
}> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Get all roommates
  const { data: allRoommates, error: fetchError } = await supabase
    .from('roommates')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at');
  
  if (fetchError) throw fetchError;
  if (!allRoommates) return { inactiveRemoved: 0, duplicatesRemoved: 0, totalRemoved: 0 };

  const toDelete: string[] = [];
  
  // Find inactive roommates
  const inactiveIds = allRoommates
    .filter(r => !r.is_active)
    .map(r => r.id);
  
  toDelete.push(...inactiveIds);
  
  // Find duplicates among active roommates
  const activeRoommates = allRoommates.filter(r => r.is_active);
  const nameMap = new Map<string, string[]>();
  
  activeRoommates.forEach(roommate => {
    const normalizedName = roommate.name.trim().toLowerCase();
    if (!nameMap.has(normalizedName)) {
      nameMap.set(normalizedName, []);
    }
    nameMap.get(normalizedName)!.push(roommate.id);
  });
  
  // Keep only the first (oldest) roommate for each name, mark others as duplicates
  let duplicateCount = 0;
  nameMap.forEach((ids) => {
    if (ids.length > 1) {
      // Keep the first one (oldest), delete the rest
      const duplicates = ids.slice(1);
      toDelete.push(...duplicates);
      duplicateCount += duplicates.length;
    }
  });
  
  // Perform bulk delete
  if (toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('roommates')
      .delete()
      .in('id', toDelete);
    
    if (deleteError) throw deleteError;
  }
  
  return {
    inactiveRemoved: inactiveIds.length,
    duplicatesRemoved: duplicateCount,
    totalRemoved: toDelete.length
  };
}
