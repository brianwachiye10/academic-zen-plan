import { supabase } from '@/integrations/supabase/client';

export const deleteTransaction = async (transactionId: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Check if transaction has associated expense splits
  const { data: splits } = await supabase
    .from('expense_splits')
    .select('id')
    .eq('transaction_id', transactionId);

  // If there are splits, delete them first (this will cascade to participants)
  if (splits && splits.length > 0) {
    for (const split of splits) {
      // Delete participants first
      await supabase
        .from('split_participants')
        .delete()
        .eq('split_id', split.id);
      
      // Delete the split
      await supabase
        .from('expense_splits')
        .delete()
        .eq('id', split.id);
    }
  }

  // Delete the transaction
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', transactionId)
    .eq('user_id', user.id);

  if (error) throw error;
};

export const deleteSettlement = async (settlementId: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('settlements')
    .delete()
    .eq('id', settlementId)
    .eq('user_id', user.id);

  if (error) throw error;
};
