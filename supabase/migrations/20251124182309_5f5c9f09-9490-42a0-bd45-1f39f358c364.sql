-- Create recurring expenses table
CREATE TABLE public.recurring_expenses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  currency TEXT DEFAULT 'KES',
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE,
  next_occurrence TIMESTAMP WITH TIME ZONE NOT NULL,
  split_method TEXT DEFAULT 'equal' CHECK (split_method IN ('equal', 'percentage', 'custom')),
  is_active BOOLEAN DEFAULT true,
  category TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.recurring_expenses ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can manage their own recurring expenses"
  ON public.recurring_expenses
  FOR ALL
  USING (auth.uid() = user_id);

-- Create recurring expense participants table
CREATE TABLE public.recurring_expense_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  recurring_expense_id UUID NOT NULL REFERENCES public.recurring_expenses(id) ON DELETE CASCADE,
  roommate_id UUID REFERENCES public.roommates(id) ON DELETE SET NULL,
  participant_name TEXT NOT NULL,
  amount_owed NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.recurring_expense_participants ENABLE ROW LEVEL SECURITY;

-- Create policies for participants
CREATE POLICY "Users can view recurring expense participants for their expenses"
  ON public.recurring_expense_participants
  FOR SELECT
  USING (recurring_expense_id IN (
    SELECT id FROM public.recurring_expenses WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can manage recurring expense participants for their expenses"
  ON public.recurring_expense_participants
  FOR INSERT
  WITH CHECK (recurring_expense_id IN (
    SELECT id FROM public.recurring_expenses WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update recurring expense participants for their expenses"
  ON public.recurring_expense_participants
  FOR UPDATE
  USING (recurring_expense_id IN (
    SELECT id FROM public.recurring_expenses WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete recurring expense participants for their expenses"
  ON public.recurring_expense_participants
  FOR DELETE
  USING (recurring_expense_id IN (
    SELECT id FROM public.recurring_expenses WHERE user_id = auth.uid()
  ));

-- Create trigger for updated_at
CREATE TRIGGER update_recurring_expenses_updated_at
  BEFORE UPDATE ON public.recurring_expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();