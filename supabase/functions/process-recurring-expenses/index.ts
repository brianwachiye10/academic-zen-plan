import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RecurringExpense {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  currency: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  next_occurrence: string;
  split_method: string;
  category: string;
  notes: string;
}

interface RecurringExpenseParticipant {
  id: string;
  recurring_expense_id: string;
  roommate_id: string | null;
  participant_name: string;
  amount_owed: number;
}

function calculateNextOccurrence(currentDate: Date, frequency: string): Date {
  const next = new Date(currentDate);
  
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
  }
  
  return next;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting recurring expense processing...');

    // Get all active recurring expenses that are due
    const now = new Date().toISOString();
    const { data: recurringExpenses, error: fetchError } = await supabase
      .from('recurring_expenses')
      .select('*')
      .eq('is_active', true)
      .lte('next_occurrence', now);

    if (fetchError) {
      console.error('Error fetching recurring expenses:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${recurringExpenses?.length || 0} recurring expenses to process`);

    let processedCount = 0;
    let errorCount = 0;

    for (const expense of (recurringExpenses || [])) {
      try {
        console.log(`Processing recurring expense: ${expense.name} (${expense.id})`);

        // Get participants for this recurring expense
        const { data: participants, error: participantsError } = await supabase
          .from('recurring_expense_participants')
          .select('*')
          .eq('recurring_expense_id', expense.id);

        if (participantsError) {
          console.error(`Error fetching participants for ${expense.id}:`, participantsError);
          errorCount++;
          continue;
        }

        // Create a transaction ID (you might want to link this to an actual transaction in your transactions table)
        const transactionId = `recurring-${expense.id}-${Date.now()}`;

        // Create expense split
        const { data: expenseSplit, error: splitError } = await supabase
          .from('expense_splits')
          .insert({
            user_id: expense.user_id,
            transaction_id: transactionId,
            is_shared: true,
            split_method: expense.split_method,
            total_amount: expense.amount
          })
          .select()
          .single();

        if (splitError) {
          console.error(`Error creating expense split for ${expense.id}:`, splitError);
          errorCount++;
          continue;
        }

        // Create split participants
        const splitParticipants = (participants || []).map(p => ({
          split_id: expenseSplit.id,
          roommate_id: p.roommate_id,
          participant_name: p.participant_name,
          amount_owed: p.amount_owed,
          amount_paid: 0,
          is_settled: false
        }));

        const { error: participantsInsertError } = await supabase
          .from('split_participants')
          .insert(splitParticipants);

        if (participantsInsertError) {
          console.error(`Error creating split participants for ${expense.id}:`, participantsInsertError);
          errorCount++;
          continue;
        }

        // Update next occurrence
        const nextOccurrence = calculateNextOccurrence(
          new Date(expense.next_occurrence),
          expense.frequency
        );

        const { error: updateError } = await supabase
          .from('recurring_expenses')
          .update({ next_occurrence: nextOccurrence.toISOString() })
          .eq('id', expense.id);

        if (updateError) {
          console.error(`Error updating next occurrence for ${expense.id}:`, updateError);
          errorCount++;
          continue;
        }

        console.log(`Successfully processed recurring expense: ${expense.name}`);
        processedCount++;

      } catch (error) {
        console.error(`Error processing recurring expense ${expense.id}:`, error);
        errorCount++;
      }
    }

    const result = {
      success: true,
      message: `Processed ${processedCount} recurring expenses, ${errorCount} errors`,
      processedCount,
      errorCount,
      timestamp: new Date().toISOString()
    };

    console.log('Processing complete:', result);

    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Fatal error in recurring expense processing:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});
