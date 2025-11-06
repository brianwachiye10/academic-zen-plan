import { supabase } from '@/integrations/supabase/client';
import { Roommate, ExpenseSplit, SplitParticipant, Settlement } from '@/types';

// Roommates
export async function getRoommates(): Promise<Roommate[]> {
  const { data, error } = await supabase
    .from('roommates')
    .select('*')
    .order('is_active', { ascending: false })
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

  const { data, error } = await supabase
    .from('roommates')
    .insert({
      user_id: user.id,
      name: roommate.name,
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
