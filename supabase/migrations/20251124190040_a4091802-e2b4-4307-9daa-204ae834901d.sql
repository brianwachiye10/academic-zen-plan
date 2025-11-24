-- Create achievements table
CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  category TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'bronze',
  required_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_achievements table
CREATE TABLE public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  progress INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

-- Enable RLS
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- RLS policies for achievements (public read)
CREATE POLICY "Anyone can view achievements"
ON public.achievements
FOR SELECT
USING (true);

-- RLS policies for user_achievements
CREATE POLICY "Users can view own achievements"
ON public.user_achievements
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own achievements"
ON public.user_achievements
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own achievements"
ON public.user_achievements
FOR UPDATE
USING (auth.uid() = user_id);

-- Insert achievement definitions
INSERT INTO public.achievements (code, name, description, icon, category, tier, required_count) VALUES
  -- Study streaks
  ('streak_3', 'Getting Started', 'Study for 3 days in a row', 'flame', 'streak', 'bronze', 3),
  ('streak_7', 'Week Warrior', 'Study for 7 days in a row', 'flame', 'streak', 'silver', 7),
  ('streak_30', 'Month Master', 'Study for 30 days in a row', 'flame', 'streak', 'gold', 30),
  ('streak_100', 'Century Scholar', 'Study for 100 days in a row', 'flame', 'streak', 'platinum', 100),
  
  -- Assignments
  ('assignments_5', 'Task Tackler', 'Complete 5 assignments', 'check-circle', 'assignments', 'bronze', 5),
  ('assignments_25', 'Assignment Ace', 'Complete 25 assignments', 'check-circle', 'assignments', 'silver', 25),
  ('assignments_50', 'Homework Hero', 'Complete 50 assignments', 'check-circle', 'assignments', 'gold', 50),
  ('assignments_100', 'Perfect Student', 'Complete 100 assignments', 'check-circle', 'assignments', 'platinum', 100),
  
  -- Study hours
  ('hours_10', 'Dedicated Learner', 'Study for 10 hours total', 'clock', 'hours', 'bronze', 10),
  ('hours_50', 'Study Enthusiast', 'Study for 50 hours total', 'clock', 'hours', 'silver', 50),
  ('hours_100', 'Knowledge Seeker', 'Study for 100 hours total', 'clock', 'hours', 'gold', 100),
  ('hours_500', 'Study Master', 'Study for 500 hours total', 'clock', 'hours', 'platinum', 500),
  
  -- Courses
  ('courses_3', 'Multi-tasker', 'Enroll in 3 courses', 'book-open', 'courses', 'bronze', 3),
  ('courses_5', 'Course Collector', 'Enroll in 5 courses', 'book-open', 'courses', 'silver', 5),
  ('courses_10', 'Academic Explorer', 'Enroll in 10 courses', 'book-open', 'courses', 'gold', 10),
  
  -- Locations
  ('locations_3', 'Study Spot Scout', 'Save 3 study locations', 'map-pin', 'locations', 'bronze', 3),
  ('locations_5', 'Location Lover', 'Save 5 study locations', 'map-pin', 'locations', 'silver', 5),
  ('locations_10', 'Place Pioneer', 'Save 10 study locations', 'map-pin', 'locations', 'gold', 10),
  
  -- Special achievements
  ('early_bird', 'Early Bird', 'Study before 7 AM', 'sunrise', 'special', 'silver', 1),
  ('night_owl', 'Night Owl', 'Study after 10 PM', 'moon', 'special', 'silver', 1),
  ('perfectionist', 'Perfectionist', 'Score 100% on an assignment', 'star', 'special', 'gold', 1),
  ('first_steps', 'First Steps', 'Complete your profile', 'user-check', 'special', 'bronze', 1);

-- Create function to check and award achievements
CREATE OR REPLACE FUNCTION public.check_and_award_achievements(_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _achievement RECORD;
  _user_progress INTEGER;
  _courses_count INTEGER;
  _assignments_count INTEGER;
  _completed_assignments INTEGER;
  _total_hours INTEGER;
  _locations_count INTEGER;
  _profile_complete BOOLEAN;
BEGIN
  -- Get user stats
  SELECT COUNT(*) INTO _courses_count FROM courses WHERE user_id = _user_id;
  SELECT COUNT(*) INTO _assignments_count FROM assignments WHERE user_id = _user_id;
  SELECT COUNT(*) INTO _completed_assignments FROM assignments WHERE user_id = _user_id AND status = 'completed';
  SELECT COALESCE(SUM(duration), 0) / 60 INTO _total_hours FROM study_sessions WHERE user_id = _user_id;
  SELECT COUNT(*) INTO _locations_count FROM locations WHERE user_id = _user_id;
  
  SELECT 
    (full_name IS NOT NULL AND full_name != '' AND 
     institution IS NOT NULL AND institution != '' AND
     year_of_study IS NOT NULL AND year_of_study != '' AND
     avatar_url IS NOT NULL AND avatar_url != '')
  INTO _profile_complete
  FROM user_profiles WHERE user_id = _user_id;

  -- Check and award achievements
  FOR _achievement IN SELECT * FROM achievements LOOP
    -- Skip if already earned
    IF EXISTS (
      SELECT 1 FROM user_achievements 
      WHERE user_id = _user_id 
      AND achievement_id = _achievement.id 
      AND progress >= _achievement.required_count
    ) THEN
      CONTINUE;
    END IF;

    _user_progress := 0;

    -- Calculate progress based on category
    CASE _achievement.category
      WHEN 'assignments' THEN
        _user_progress := _completed_assignments;
      WHEN 'hours' THEN
        _user_progress := _total_hours;
      WHEN 'courses' THEN
        _user_progress := _courses_count;
      WHEN 'locations' THEN
        _user_progress := _locations_count;
      WHEN 'special' THEN
        IF _achievement.code = 'first_steps' AND _profile_complete THEN
          _user_progress := 1;
        END IF;
      ELSE
        CONTINUE;
    END CASE;

    -- Insert or update achievement progress
    INSERT INTO user_achievements (user_id, achievement_id, progress)
    VALUES (_user_id, _achievement.id, _user_progress)
    ON CONFLICT (user_id, achievement_id) 
    DO UPDATE SET progress = EXCLUDED.progress;
  END LOOP;
END;
$$;

-- Create indexes
CREATE INDEX idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_earned ON user_achievements(user_id, earned_at) WHERE progress >= 1;