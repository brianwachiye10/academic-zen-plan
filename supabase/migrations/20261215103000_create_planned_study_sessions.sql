CREATE TABLE public.planned_study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  assignment_id UUID REFERENCES public.assignments(id) ON DELETE SET NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 15 AND 180),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'missed')),
  source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual', 'auto_suggested')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT planned_study_sessions_valid_time CHECK (end_time > start_time)
);

CREATE INDEX planned_study_sessions_user_start_idx
  ON public.planned_study_sessions (user_id, start_time);

ALTER TABLE public.planned_study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own planned study sessions"
  ON public.planned_study_sessions
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
