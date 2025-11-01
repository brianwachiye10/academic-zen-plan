-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create user_profiles table
create table public.user_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  full_name text,
  avatar_url text,
  institution text,
  year_of_study text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Enable RLS on user_profiles
alter table public.user_profiles enable row level security;

-- RLS policies for user_profiles
create policy "Users can view own profile"
  on public.user_profiles for select
  using (auth.uid() = user_id);

create policy "Users can insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = user_id);

create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = user_id);

-- Create courses table
create table public.courses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_code text not null,
  course_name text not null,
  instructor text,
  instructor_email text,
  credit_hours integer,
  venue text,
  color text,
  schedule text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Enable RLS on courses
alter table public.courses enable row level security;

-- RLS policies for courses
create policy "Users can manage own courses"
  on public.courses for all
  using (auth.uid() = user_id);

-- Create assignments table
create table public.assignments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  description text,
  due_date timestamp with time zone not null,
  priority text check (priority in ('low', 'medium', 'high')) default 'medium',
  status text check (status in ('todo', 'in-progress', 'completed')) default 'todo',
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Enable RLS on assignments
alter table public.assignments enable row level security;

-- RLS policies for assignments
create policy "Users can manage own assignments"
  on public.assignments for all
  using (auth.uid() = user_id);

-- Create study_sessions table
create table public.study_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references public.courses(id) on delete set null,
  session_date timestamp with time zone not null,
  duration integer not null,
  notes text,
  created_at timestamp with time zone default now() not null
);

-- Enable RLS on study_sessions
alter table public.study_sessions enable row level security;

-- RLS policies for study_sessions
create policy "Users can manage own study sessions"
  on public.study_sessions for all
  using (auth.uid() = user_id);

-- Create calendar_events table
create table public.calendar_events (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  event_type text,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone not null,
  location text,
  priority text check (priority in ('low', 'medium', 'high')) default 'medium',
  category text,
  course_id uuid references public.courses(id) on delete set null,
  created_at timestamp with time zone default now() not null
);

-- Enable RLS on calendar_events
alter table public.calendar_events enable row level security;

-- RLS policies for calendar_events
create policy "Users can manage own calendar events"
  on public.calendar_events for all
  using (auth.uid() = user_id);

-- Create notes table
create table public.notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  content text,
  tags text[],
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Enable RLS on notes
alter table public.notes enable row level security;

-- RLS policies for notes
create policy "Users can manage own notes"
  on public.notes for all
  using (auth.uid() = user_id);

-- Create trigger function for updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql security definer;

-- Add updated_at triggers
create trigger handle_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.handle_updated_at();

create trigger handle_courses_updated_at
  before update on public.courses
  for each row execute function public.handle_updated_at();

create trigger handle_assignments_updated_at
  before update on public.assignments
  for each row execute function public.handle_updated_at();

create trigger handle_notes_updated_at
  before update on public.notes
  for each row execute function public.handle_updated_at();

-- Create function to handle new user profile creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_profiles (user_id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- Trigger to create profile on user signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();