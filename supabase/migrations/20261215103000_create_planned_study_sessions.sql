-- 1. Quiet Hours columns on notification_preferences
ALTER TABLE public.notification_preferences
ADD COLUMN IF NOT EXISTS quiet_hours_enabled BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS quiet_hours_start TEXT NOT NULL DEFAULT '22:00',
ADD COLUMN IF NOT EXISTS quiet_hours_end TEXT NOT NULL DEFAULT '07:00',
ADD COLUMN IF NOT EXISTS quiet_hours_timezone TEXT DEFAULT NULL;

-- 2. Planned study sessions table
CREATE TABLE IF NOT EXISTS public.planned_study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  assignment_id UUID REFERENCES public.assignments(id) ON DELETE SET NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 15 AND 180),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'missed')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'auto_suggested')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT planned_study_sessions_valid_time CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS planned_study_sessions_user_start_idx
  ON public.planned_study_sessions (user_id, start_time);

ALTER TABLE public.planned_study_sessions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'planned_study_sessions'
    AND policyname = 'Users can manage their own planned study sessions'
  ) THEN
    CREATE POLICY "Users can manage their own planned study sessions"
      ON public.planned_study_sessions
      FOR ALL
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

GRANT ALL ON TABLE public.planned_study_sessions TO authenticated;
