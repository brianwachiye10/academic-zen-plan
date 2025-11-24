import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { achievementsService } from '@/services/achievementsService';
import { useToast } from '@/hooks/use-toast';

/**
 * Hook to automatically check and award achievements for the current user
 * Call this in components where achievement-worthy actions occur
 */
export const useAchievements = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const checkAchievements = async (showNotification: boolean = false) => {
    if (!user) return;

    try {
      await achievementsService.checkAndAwardAchievements(user.id);
      
      if (showNotification) {
        // Optionally show a notification when achievements are checked
        // You can enhance this to show specific newly earned achievements
        toast({
          title: 'Achievements updated',
          description: 'Your progress has been recorded!',
        });
      }
    } catch (error) {
      console.error('Error checking achievements:', error);
    }
  };

  return { checkAchievements };
};
