import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Debt, DebtSettlement } from '@/services/debtService';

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

export interface RoommateBalance {
  roommate_id: string | null;
  roommate_name: string;
  total_owed: number;
  pending_count: number;
  settled_count: number;
}

export interface ExpenseSplitWithParticipants {
  id: string;
  total_amount: number;
  notes: string | null;
  paid_by: string | null;
  created_at: string;
  participants: Array<{
    id: string;
    participant_name: string;
    amount_owed: number;
    amount_paid: number;
    is_settled: boolean;
  }>;
}

export const useFinancialData = () => {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [summary, setSummary] = useState<FinancialSummary>({
    totalOwedToMe: 0,
    totalIOwe: 0,
    netBalance: 0,
    pendingDebts: 0,
    settledDebts: 0,
    totalExpenses: 0,
    sharedExpenses: 0,
    personalExpenses: 0
  });
  const [roommateBalances, setRoommateBalances] = useState<RoommateBalance[]>([]);
  const [expenseSplits, setExpenseSplits] = useState<ExpenseSplitWithParticipants[]>([]);
  const [loading, setLoading] = useState(true);

  // Load all financial data
  const loadFinancialData = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load summary using RPC function
      const { data: summaryData, error: summaryError } = await supabase
        .rpc('get_financial_summary', { p_user_id: user.id });

      if (summaryError) throw summaryError;
      if (summaryData && summaryData.length > 0) {
        const s = summaryData[0];
        setSummary({
          totalOwedToMe: Number(s.total_owed_to_me || 0),
          totalIOwe: Number(s.total_i_owe || 0),
          netBalance: Number(s.net_balance || 0),
          pendingDebts: Number(s.pending_debts || 0),
          settledDebts: Number(s.settled_debts || 0),
          totalExpenses: Number(s.total_expenses || 0),
          sharedExpenses: Number(s.shared_expenses || 0),
          personalExpenses: Number(s.personal_expenses || 0)
        });
      }

      // Load debts with settlements
      const { data: debtsData, error: debtsError } = await supabase
        .from('debts')
        .select(`
          *,
          settlements:debt_settlements(*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (debtsError) throw debtsError;
      setDebts(debtsData || []);

      // Load roommate balances from view
      const { data: balancesData, error: balancesError } = await supabase
        .from('roommate_balances')
        .select('*')
        .eq('user_id', user.id);

      if (balancesError) throw balancesError;
      setRoommateBalances(
        (balancesData || []).map((b: any) => ({
          roommate_id: b.roommate_id,
          roommate_name: b.roommate_name,
          total_owed: Number(b.total_owed || 0),
          pending_count: Number(b.pending_count || 0),
          settled_count: Number(b.settled_count || 0)
        }))
      );

      // Load expense splits with participants
      const { data: splitsData, error: splitsError } = await supabase
        .from('expense_splits')
        .select(`
          id,
          total_amount,
          notes,
          paid_by,
          created_at,
          participants:split_participants(
            id,
            participant_name,
            amount_owed,
            amount_paid,
            is_settled
          )
        `)
        .eq('user_id', user.id)
        .eq('is_shared', true)
        .order('created_at', { ascending: false });

      if (splitsError) throw splitsError;
      setExpenseSplits(splitsData || []);

    } catch (error) {
      console.error('Error loading financial data:', error);
      toast.error('Failed to load financial data');
    } finally {
      setLoading(false);
    }
  }, []);

  // Settle a debt and update related expense split participant
  const settleDebt = useCallback(async (
    debtId: string,
    amount: number,
    paymentMethod?: string,
    notes?: string
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get debt details to find related expense split
      const debt = debts.find(d => d.id === debtId);
      if (!debt) throw new Error('Debt not found');

      // Create settlement record
      const { error: settlementError } = await supabase
        .from('debt_settlements')
        .insert({
          debt_id: debtId,
          amount,
          payment_method: paymentMethod || null,
          notes: notes || null,
          settled_at: new Date().toISOString()
        });

      if (settlementError) throw settlementError;

      // If debt is from expense split, update the participant
      if (debt.description?.includes('From shared expense')) {
        const { data: participants, error: participantsError } = await supabase
          .from('split_participants')
          .select('id, amount_owed, amount_paid, split_id')
          .eq('participant_name', debt.person_name)
          .eq('is_settled', false);

        if (participantsError) throw participantsError;

        // Update the first matching unsettled participant
        if (participants && participants.length > 0) {
          const participant = participants[0];
          const newAmountPaid = Number(participant.amount_paid || 0) + amount;
          const isFullySettled = newAmountPaid >= Number(participant.amount_owed);

          await supabase
            .from('split_participants')
            .update({
              amount_paid: newAmountPaid,
              is_settled: isFullySettled,
              settled_at: isFullySettled ? new Date().toISOString() : null
            })
            .eq('id', participant.id);
        }
      }

      // Reload all data to reflect changes
      await loadFinancialData();
      toast.success('Payment recorded successfully');
    } catch (error) {
      console.error('Error settling debt:', error);
      toast.error('Failed to record payment');
      throw error;
    }
  }, [debts, loadFinancialData]);

  // Create a debt from expense split
  const createDebtFromExpense = useCallback(async (
    personName: string,
    amount: number,
    description: string,
    isOwedToMe: boolean
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('debts')
        .insert({
          user_id: user.id,
          person_name: personName,
          amount,
          original_amount: amount,
          description,
          status: 'pending',
          is_owed_to_me: isOwedToMe
        });

      if (error) throw error;
      await loadFinancialData();
    } catch (error) {
      console.error('Error creating debt:', error);
      throw error;
    }
  }, [loadFinancialData]);

  // Setup real-time subscriptions
  useEffect(() => {
    loadFinancialData();
    
    // Subscribe to debts changes
    const debtsChannel = supabase
      .channel('debts-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'debts' },
        () => {
          loadFinancialData();
        }
      )
      .subscribe();

    // Subscribe to debt settlements changes
    const settlementsChannel = supabase
      .channel('settlements-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'debt_settlements' },
        () => {
          loadFinancialData();
        }
      )
      .subscribe();

    // Subscribe to expense splits changes
    const splitsChannel = supabase
      .channel('splits-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expense_splits' },
        () => {
          loadFinancialData();
        }
      )
      .subscribe();

    // Subscribe to split participants changes
    const participantsChannel = supabase
      .channel('participants-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'split_participants' },
        () => {
          loadFinancialData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(debtsChannel);
      supabase.removeChannel(settlementsChannel);
      supabase.removeChannel(splitsChannel);
      supabase.removeChannel(participantsChannel);
    };
  }, [loadFinancialData]);

  return {
    debts,
    summary,
    roommateBalances,
    expenseSplits,
    loading,
    settleDebt,
    createDebtFromExpense,
    refresh: loadFinancialData
  };
};
