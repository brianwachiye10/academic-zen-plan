import { supabase } from '@/integrations/supabase/client';

export interface TimetableEntry {
  id: string;
  user_id: string;
  course_id?: string;
  title: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  venue?: string;
  color: string;
  is_recurring: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface TimetableEntryInput {
  course_id?: string;
  title: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  venue?: string;
  color: string;
  is_recurring?: boolean;
  notes?: string;
}

export const TimetableService = {
  async getTimetableEntries(): Promise<TimetableEntry[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('timetable_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('day_of_week', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) {
      console.error('Error fetching timetable entries:', error);
      return [];
    }

    return data || [];
  },

  async getTodaysClasses(): Promise<TimetableEntry[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const today = new Date().getDay();

    const { data, error } = await supabase
      .from('timetable_entries')
      .select('*')
      .eq('user_id', user.id)
      .eq('day_of_week', today)
      .order('start_time', { ascending: true });

    if (error) {
      console.error('Error fetching today\'s classes:', error);
      return [];
    }

    return data || [];
  },

  async saveTimetableEntry(entry: TimetableEntryInput, id?: string): Promise<TimetableEntry | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    if (id) {
      const { data, error } = await supabase
        .from('timetable_entries')
        .update(entry)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating timetable entry:', error);
        return null;
      }
      return data;
    } else {
      const { data, error } = await supabase
        .from('timetable_entries')
        .insert({ ...entry, user_id: user.id })
        .select()
        .single();

      if (error) {
        console.error('Error creating timetable entry:', error);
        return null;
      }
      return data;
    }
  },

  async deleteTimetableEntry(id: string): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { error } = await supabase
      .from('timetable_entries')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error deleting timetable entry:', error);
      return false;
    }
    return true;
  },

  getEntriesForDay(entries: TimetableEntry[], dayOfWeek: number): TimetableEntry[] {
    return entries
      .filter(e => e.day_of_week === dayOfWeek)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }
};
