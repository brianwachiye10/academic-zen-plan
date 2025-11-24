import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Flame, CheckCircle2, Clock, BookOpen, MapPin, 
  Sunrise, Moon, Star, UserCheck, Trophy, Lock 
} from 'lucide-react';
import { Achievement, UserAchievement } from '@/services/achievementsService';

interface AchievementCardProps {
  achievement: Achievement;
  userAchievement?: UserAchievement;
}

const iconMap: Record<string, any> = {
  'flame': Flame,
  'check-circle': CheckCircle2,
  'clock': Clock,
  'book-open': BookOpen,
  'map-pin': MapPin,
  'sunrise': Sunrise,
  'moon': Moon,
  'star': Star,
  'user-check': UserCheck,
};

const tierColors = {
  bronze: 'from-amber-700 to-amber-900 border-amber-700/50',
  silver: 'from-slate-400 to-slate-600 border-slate-400/50',
  gold: 'from-yellow-400 to-yellow-600 border-yellow-400/50',
  platinum: 'from-purple-400 to-purple-600 border-purple-400/50',
};

const tierBadgeColors = {
  bronze: 'bg-amber-700 text-white',
  silver: 'bg-slate-400 text-slate-900',
  gold: 'bg-yellow-400 text-yellow-900',
  platinum: 'bg-purple-400 text-purple-900',
};

export const AchievementCard = ({ achievement, userAchievement }: AchievementCardProps) => {
  const Icon = iconMap[achievement.icon] || Trophy;
  const progress = userAchievement?.progress || 0;
  const isEarned = progress >= achievement.required_count;
  const progressPercent = Math.min((progress / achievement.required_count) * 100, 100);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Card 
            className={`p-4 transition-all duration-300 hover:scale-105 cursor-pointer ${
              isEarned 
                ? `bg-gradient-to-br ${tierColors[achievement.tier]} shadow-lg` 
                : 'bg-muted/50 opacity-60 hover:opacity-80'
            }`}
          >
            <div className="flex flex-col items-center text-center space-y-2">
              <div className={`relative ${isEarned ? 'animate-scale-in' : ''}`}>
                {isEarned ? (
                  <Icon className={`h-12 w-12 ${
                    achievement.tier === 'gold' ? 'text-yellow-100' :
                    achievement.tier === 'platinum' ? 'text-purple-100' :
                    achievement.tier === 'silver' ? 'text-slate-100' :
                    'text-amber-100'
                  }`} />
                ) : (
                  <Lock className="h-12 w-12 text-muted-foreground" />
                )}
              </div>
              
              <div className="space-y-1">
                <h3 className={`font-semibold text-sm ${
                  isEarned ? 'text-white' : 'text-foreground'
                }`}>
                  {achievement.name}
                </h3>
                
                {isEarned && (
                  <Badge 
                    variant="secondary" 
                    className={`text-xs ${tierBadgeColors[achievement.tier]}`}
                  >
                    {achievement.tier.charAt(0).toUpperCase() + achievement.tier.slice(1)}
                  </Badge>
                )}
              </div>

              {!isEarned && (
                <div className="w-full space-y-1">
                  <Progress value={progressPercent} className="h-1.5" />
                  <p className="text-xs text-muted-foreground">
                    {progress}/{achievement.required_count}
                  </p>
                </div>
              )}
            </div>
          </Card>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <div className="space-y-1">
            <p className="font-semibold">{achievement.name}</p>
            <p className="text-sm text-muted-foreground">{achievement.description}</p>
            {!isEarned && (
              <p className="text-xs text-muted-foreground pt-1">
                Progress: {progress}/{achievement.required_count}
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
