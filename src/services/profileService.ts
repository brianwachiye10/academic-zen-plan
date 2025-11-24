import { supabase } from '@/integrations/supabase/client';

export interface UserProfile {
  id?: string;
  user_id: string;
  full_name: string | null;
  student_id: string | null;
  institution: string | null;
  year_of_study: string | null;
  phone: string | null;
  bio: string | null;
  avatar_url: string | null;
  default_study_duration: number;
  preferences: Record<string, any>;
}

export const getUserProfile = async (): Promise<UserProfile | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) throw error;
  
  if (!data) return null;
  
  return {
    ...data,
    preferences: typeof data.preferences === 'string' 
      ? JSON.parse(data.preferences) 
      : (data.preferences as Record<string, any>) || {}
  };
};

export const updateUserProfile = async (profile: Partial<UserProfile>): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('user_profiles')
    .upsert({
      user_id: user.id,
      ...profile,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'user_id'
    });

  if (error) throw error;
};

export const uploadAvatar = async (file: File): Promise<string> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}-${Date.now()}.${fileExt}`;
  const filePath = `${user.id}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from('avatars')
    .getPublicUrl(filePath);

  return data.publicUrl;
};
