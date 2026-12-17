import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Trophy, Sparkles } from 'lucide-react';
import { AchievementCard } from './AchievementCard';
import { achievementsService, Achievement, UserAchievement } from '@/services/achievementsService';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export const AchievementsSection = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);

  const loadAchievements = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Check and award any new achievements first
      await achievementsService.checkAndAwardAchievements(user.id);
      
      // Then fetch all data
      const [allAchievements, userProgress] = await Promise.all([
        achievementsService.getAllAchievements(),
        achievementsService.getUserAchievements(user.id)
      ]);

      setAchievements(allAchievements);
      setUserAchievements(userProgress);
    } catch (error: any) {
      console.error('Error loading achievements:', error);
      toast({
        title: 'Error loading achievements',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  useEffect(() => {
    if (user) {
      loadAchievements();
    }
  }, [loadAchievements, user]);

  const getUserAchievement = (achievementId: string) => {
    return userAchievements.find(ua => ua.achievement_id === achievementId);
  };

  const getAchievementsByCategory = (category: string) => {
    return achievements.filter(a => a.category === category);
  };

  const earnedCount = userAchievements.filter(ua => 
    ua.progress >= (achievements.find(a => a.id === ua.achievement_id)?.required_count || 0)
  ).length;

  const categories = [
    { value: 'all', label: 'All', icon: Trophy },
    { value: 'assignments', label: 'Assignments', icon: Sparkles },
    { value: 'hours', label: 'Study Hours', icon: Sparkles },
    { value: 'courses', label: 'Courses', icon: Sparkles },
    { value: 'locations', label: 'Locations', icon: Sparkles },
    { value: 'special', label: 'Special', icon: Sparkles },
  ];

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Achievements & Badges
            </CardTitle>
            <CardDescription>
              Track your learning milestones and earn rewards
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-lg px-4 py-2">
            {earnedCount}/{achievements.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid grid-cols-3 md:grid-cols-6 mb-4">
            {categories.map(category => (
              <TabsTrigger key={category.value} value={category.value}>
                {category.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {achievements.map(achievement => (
                <AchievementCard
                  key={achievement.id}
                  achievement={achievement}
                  userAchievement={getUserAchievement(achievement.id)}
                />
              ))}
            </div>
          </TabsContent>

          {categories.slice(1).map(category => (
            <TabsContent key={category.value} value={category.value} className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {getAchievementsByCategory(category.value).map(achievement => (
                  <AchievementCard
                    key={achievement.id}
                    achievement={achievement}
                    userAchievement={getUserAchievement(achievement.id)}
                  />
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
};
