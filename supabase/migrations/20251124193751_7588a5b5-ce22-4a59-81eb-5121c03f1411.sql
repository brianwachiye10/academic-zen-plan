-- Create debts table for tracking money owed to/from user
CREATE TABLE public.debts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  person_name text NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  original_amount numeric NOT NULL CHECK (original_amount > 0),
  description text,
  due_date timestamp with time zone,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partially_paid', 'settled')),
  is_owed_to_me boolean NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create debt_settlements table for tracking payments
CREATE TABLE public.debt_settlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_id uuid NOT NULL REFERENCES public.debts(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  payment_method text,
  notes text,
  settled_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debt_settlements ENABLE ROW LEVEL SECURITY;

-- RLS Policies for debts
CREATE POLICY "Users can manage their own debts"
  ON public.debts
  FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies for debt_settlements
CREATE POLICY "Users can view settlements for their debts"
  ON public.debt_settlements
  FOR SELECT
  USING (debt_id IN (SELECT id FROM public.debts WHERE user_id = auth.uid()));

CREATE POLICY "Users can create settlements for their debts"
  ON public.debt_settlements
  FOR INSERT
  WITH CHECK (debt_id IN (SELECT id FROM public.debts WHERE user_id = auth.uid()));

-- Trigger to update debt status when settlements are added
CREATE OR REPLACE FUNCTION update_debt_on_settlement()
RETURNS TRIGGER AS $$
DECLARE
  v_debt RECORD;
  v_total_settled numeric;
BEGIN
  -- Get the debt record
  SELECT * INTO v_debt FROM public.debts WHERE id = NEW.debt_id;
  
  -- Calculate total settled amount
  SELECT COALESCE(SUM(amount), 0) INTO v_total_settled 
  FROM public.debt_settlements 
  WHERE debt_id = NEW.debt_id;
  
  -- Update debt amount and status
  UPDATE public.debts
  SET 
    amount = v_debt.original_amount - v_total_settled,
    status = CASE
      WHEN v_debt.original_amount - v_total_settled <= 0 THEN 'settled'
      WHEN v_total_settled > 0 THEN 'partially_paid'
      ELSE 'pending'
    END,
    updated_at = now()
  WHERE id = NEW.debt_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_debt_settlement_created
  AFTER INSERT ON public.debt_settlements
  FOR EACH ROW
  EXECUTE FUNCTION update_debt_on_settlement();

-- Trigger to update updated_at timestamp
CREATE TRIGGER update_debts_updated_at
  BEFORE UPDATE ON public.debts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();