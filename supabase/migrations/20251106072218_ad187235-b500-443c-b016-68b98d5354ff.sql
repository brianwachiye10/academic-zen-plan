-- Create roommates table
CREATE TABLE IF NOT EXISTS public.roommates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  move_in_date TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create expense_splits table for tracking shared expenses
CREATE TABLE IF NOT EXISTS public.expense_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_id TEXT NOT NULL,
  is_shared BOOLEAN DEFAULT false,
  split_method TEXT DEFAULT 'equal', -- equal, percentage, custom
  total_amount DECIMAL(12, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create split_participants table for tracking who participates in each split
CREATE TABLE IF NOT EXISTS public.split_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  split_id UUID NOT NULL REFERENCES public.expense_splits(id) ON DELETE CASCADE,
  roommate_id UUID REFERENCES public.roommates(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL,
  amount_owed DECIMAL(12, 2) NOT NULL,
  amount_paid DECIMAL(12, 2) DEFAULT 0,
  is_settled BOOLEAN DEFAULT false,
  settled_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create settlements table for tracking payment history
CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payer_name TEXT NOT NULL,
  payee_name TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  currency TEXT DEFAULT 'KES',
  payment_method TEXT,
  notes TEXT,
  settlement_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.roommates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.split_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;

-- RLS Policies for roommates
CREATE POLICY "Users can manage their own roommates"
  ON public.roommates
  FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies for expense_splits
CREATE POLICY "Users can manage their own expense splits"
  ON public.expense_splits
  FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies for split_participants
CREATE POLICY "Users can view split participants for their splits"
  ON public.split_participants
  FOR SELECT
  USING (
    split_id IN (
      SELECT id FROM public.expense_splits WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage split participants for their splits"
  ON public.split_participants
  FOR INSERT
  WITH CHECK (
    split_id IN (
      SELECT id FROM public.expense_splits WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update split participants for their splits"
  ON public.split_participants
  FOR UPDATE
  USING (
    split_id IN (
      SELECT id FROM public.expense_splits WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete split participants for their splits"
  ON public.split_participants
  FOR DELETE
  USING (
    split_id IN (
      SELECT id FROM public.expense_splits WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for settlements
CREATE POLICY "Users can manage their own settlements"
  ON public.settlements
  FOR ALL
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_roommates_user_id ON public.roommates(user_id);
CREATE INDEX IF NOT EXISTS idx_roommates_is_active ON public.roommates(is_active);
CREATE INDEX IF NOT EXISTS idx_expense_splits_user_id ON public.expense_splits(user_id);
CREATE INDEX IF NOT EXISTS idx_expense_splits_transaction_id ON public.expense_splits(transaction_id);
CREATE INDEX IF NOT EXISTS idx_split_participants_split_id ON public.split_participants(split_id);
CREATE INDEX IF NOT EXISTS idx_split_participants_roommate_id ON public.split_participants(roommate_id);
CREATE INDEX IF NOT EXISTS idx_settlements_user_id ON public.settlements(user_id);

-- Add triggers for updated_at
CREATE TRIGGER update_roommates_updated_at
  BEFORE UPDATE ON public.roommates
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();