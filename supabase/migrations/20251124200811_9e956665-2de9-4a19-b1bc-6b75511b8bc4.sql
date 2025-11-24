-- Add paid_by field to expense_splits to track who paid
ALTER TABLE public.expense_splits ADD COLUMN IF NOT EXISTS paid_by text;
ALTER TABLE public.expense_splits ADD COLUMN IF NOT EXISTS paid_by_roommate_id uuid REFERENCES public.roommates(id) ON DELETE SET NULL;

-- Add created_by to expense_splits for better tracking
ALTER TABLE public.expense_splits ADD COLUMN IF NOT EXISTS notes text;

-- Create a view for balance calculations
CREATE OR REPLACE VIEW public.roommate_balances AS
SELECT 
  sp.roommate_id,
  r.name as roommate_name,
  r.user_id,
  COALESCE(SUM(sp.amount_owed - COALESCE(sp.amount_paid, 0)), 0) as total_owed,
  COUNT(CASE WHEN NOT sp.is_settled THEN 1 END) as pending_count,
  COUNT(CASE WHEN sp.is_settled THEN 1 END) as settled_count
FROM public.split_participants sp
JOIN public.roommates r ON r.id = sp.roommate_id
GROUP BY sp.roommate_id, r.name, r.user_id;

-- Create function to automatically create debts from expense splits
CREATE OR REPLACE FUNCTION public.create_debts_from_split()
RETURNS TRIGGER AS $$
DECLARE
  v_split RECORD;
  v_participant RECORD;
  v_paid_by_name text;
BEGIN
  -- Get split details
  SELECT * INTO v_split FROM public.expense_splits WHERE id = NEW.split_id;
  
  -- Only create debts for shared expenses
  IF v_split.is_shared THEN
    -- Get the name of who paid
    IF v_split.paid_by_roommate_id IS NOT NULL THEN
      SELECT name INTO v_paid_by_name FROM public.roommates WHERE id = v_split.paid_by_roommate_id;
    ELSE
      v_paid_by_name := COALESCE(v_split.paid_by, 'You');
    END IF;
    
    -- Create debt for this participant if they owe money and didn't pay
    IF NEW.amount_owed > 0 AND NEW.participant_name != v_paid_by_name THEN
      INSERT INTO public.debts (
        user_id,
        person_name,
        amount,
        original_amount,
        description,
        status,
        is_owed_to_me
      ) VALUES (
        v_split.user_id,
        NEW.participant_name,
        NEW.amount_owed,
        NEW.amount_owed,
        'From shared expense: ' || COALESCE(v_split.notes, 'Split expense'),
        'pending',
        v_paid_by_name = 'You' -- If you paid, they owe you
      )
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for automatic debt creation
DROP TRIGGER IF EXISTS trigger_create_debts_from_split ON public.split_participants;
CREATE TRIGGER trigger_create_debts_from_split
  AFTER INSERT ON public.split_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.create_debts_from_split();

-- Create function to update split participant when payment is made
CREATE OR REPLACE FUNCTION public.update_split_on_payment()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the split participant record
  UPDATE public.split_participants
  SET 
    amount_paid = COALESCE(amount_paid, 0) + NEW.amount,
    is_settled = (COALESCE(amount_paid, 0) + NEW.amount >= amount_owed),
    settled_at = CASE 
      WHEN (COALESCE(amount_paid, 0) + NEW.amount >= amount_owed) THEN now()
      ELSE settled_at
    END
  WHERE split_id IN (
    SELECT es.id 
    FROM public.expense_splits es
    JOIN public.debts d ON d.description LIKE '%Split expense%'
    WHERE d.id = NEW.debt_id
  )
  AND participant_name = (SELECT person_name FROM public.debts WHERE id = NEW.debt_id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger to sync debt settlements with split participants
DROP TRIGGER IF EXISTS trigger_update_split_on_payment ON public.debt_settlements;
CREATE TRIGGER trigger_update_split_on_payment
  AFTER INSERT ON public.debt_settlements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_split_on_payment();

-- Create function to get user financial summary
CREATE OR REPLACE FUNCTION public.get_financial_summary(p_user_id uuid)
RETURNS TABLE (
  total_owed_to_me numeric,
  total_i_owe numeric,
  net_balance numeric,
  pending_debts bigint,
  settled_debts bigint,
  total_expenses numeric,
  shared_expenses numeric,
  personal_expenses numeric
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(SUM(CASE WHEN d.is_owed_to_me AND d.status != 'settled' THEN d.amount ELSE 0 END), 0) as total_owed_to_me,
    COALESCE(SUM(CASE WHEN NOT d.is_owed_to_me AND d.status != 'settled' THEN d.amount ELSE 0 END), 0) as total_i_owe,
    COALESCE(SUM(CASE WHEN d.is_owed_to_me AND d.status != 'settled' THEN d.amount 
                      WHEN NOT d.is_owed_to_me AND d.status != 'settled' THEN -d.amount 
                      ELSE 0 END), 0) as net_balance,
    COUNT(CASE WHEN d.status IN ('pending', 'partially_paid') THEN 1 END) as pending_debts,
    COUNT(CASE WHEN d.status = 'settled' THEN 1 END) as settled_debts,
    COALESCE((SELECT SUM(amount) FROM public.transactions WHERE user_id = p_user_id AND type = 'expense'), 0) as total_expenses,
    COALESCE((SELECT SUM(total_amount) FROM public.expense_splits WHERE user_id = p_user_id AND is_shared = true), 0) as shared_expenses,
    COALESCE((SELECT SUM(amount) FROM public.transactions t 
              WHERE user_id = p_user_id AND type = 'expense' 
              AND NOT EXISTS (SELECT 1 FROM public.expense_splits es WHERE es.transaction_id = t.id::text)), 0) as personal_expenses
  FROM public.debts d
  WHERE d.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.debts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.debt_settlements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.expense_splits;
ALTER PUBLICATION supabase_realtime ADD TABLE public.split_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;