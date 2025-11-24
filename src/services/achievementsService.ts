import { supabase } from '@/integrations/supabase/client';

export interface Achievement {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  required_count: number;
  created_at: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  earned_at: string;
  progress: number;
  created_at: string;
  achievement?: Achievement;
}

export const achievementsService = {
  // Get all available achievements
  async getAllAchievements(): Promise<Achievement[]> {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .order('category', { ascending: true })
      .order('required_count', { ascending: true });

    if (error) throw error;
    return (data || []) as Achievement[];
  },

  // Get user's achievements with progress
  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    const { data, error } = await supabase
      .from('user_achievements')
      .select('*, achievement:achievements(*)')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });

    if (error) throw error;
    return (data || []) as UserAchievement[];
  },

  // Check and award achievements for a user
  async checkAndAwardAchievements(userId: string): Promise<void> {
    const { error } = await supabase.rpc('check_and_award_achievements', {
      _user_id: userId
    });

    if (error) throw error;
  },

  // Get earned achievements count
  async getEarnedCount(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('user_achievements')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('progress', 1);

    if (error) throw error;
    return count || 0;
  },

  // Get achievement by category
  async getAchievementsByCategory(category: string): Promise<Achievement[]> {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .eq('category', category)
      .order('required_count', { ascending: true });

    if (error) throw error;
    return (data || []) as Achievement[];
  }
};
