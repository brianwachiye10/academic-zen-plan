import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { User, Building, GraduationCap, Mail, Camera, BookOpen, CheckCircle2, Clock, TrendingUp, Award, Calendar } from 'lucide-react';
import { AchievementsSection } from '@/components/achievements/AchievementsSection';

interface UserStats {
  coursesCount: number;
  assignmentsCount: number;
  completedAssignments: number;
  totalStudyHours: number;
  locationsCount: number;
}

const Profile = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState({
    full_name: '',
    institution: '',
    year_of_study: '',
    avatar_url: ''
  });
  const [stats, setStats] = useState<UserStats>({
    coursesCount: 0,
    assignmentsCount: 0,
    completedAssignments: 0,
    totalStudyHours: 0,
    locationsCount: 0
  });

  const fetchProfile = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setProfile({
          full_name: data.full_name || '',
          institution: data.institution || '',
          year_of_study: data.year_of_study || '',
          avatar_url: data.avatar_url || ''
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error loading profile',
        description: error.message,
        variant: 'destructive'
      });
    }
  }, [toast, user]);

  const fetchUserStats = useCallback(async () => {
    if (!user) return;

    try {
      const [coursesResult, assignmentsResult, studySessionsResult, locationsResult] = await Promise.all([
        supabase.from('courses').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('assignments').select('id, status', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('study_sessions').select('duration').eq('user_id', user.id),
        supabase.from('locations').select('id', { count: 'exact' }).eq('user_id', user.id)
      ]);

      const completedCount = assignmentsResult.data?.filter(a => a.status === 'completed').length || 0;
      const totalHours = studySessionsResult.data?.reduce((sum, session) => sum + (session.duration || 0), 0) || 0;

      setStats({
        coursesCount: coursesResult.count || 0,
        assignmentsCount: assignmentsResult.count || 0,
        completedAssignments: completedCount,
        totalStudyHours: Math.round(totalHours / 60),
        locationsCount: locationsResult.count || 0
      });
    } catch (error: any) {
      console.error('Error fetching stats:', error);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchUserStats();
    }
  }, [fetchProfile, fetchUserStats, user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      
      if (!e.target.files || e.target.files.length === 0) {
        return;
      }

      const file = e.target.files[0];
      const fileExt = file.name.split('.').pop();
      const filePath = `${user?.id}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('user_profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', user?.id);

      if (updateError) throw updateError;

      setProfile({ ...profile, avatar_url: publicUrl });
      toast({
        title: 'Avatar updated',
        description: 'Your profile picture has been updated successfully.'
      });
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({
          full_name: profile.full_name,
          institution: profile.institution,
          year_of_study: profile.year_of_study
        })
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: 'Profile updated',
        description: 'Your profile has been successfully updated.'
      });
    } catch (error: any) {
      toast({
        title: 'Update failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: 'Signed out',
      description: 'You have been successfully signed out.'
    });
  };

  const getProfileCompletion = () => {
    const fields = [profile.full_name, profile.institution, profile.year_of_study, profile.avatar_url];
    const completed = fields.filter(field => field && field.trim() !== '').length;
    return Math.round((completed / fields.length) * 100);
  };

  const getInitials = () => {
    if (profile.full_name) {
      return profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return user?.email?.[0].toUpperCase() || 'U';
  };

  const completion = getProfileCompletion();

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-5xl space-y-6">
      {/* Header Card with Avatar */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_100%] animate-[gradient_8s_ease_infinite]" />
        <CardContent className="relative pt-0 pb-6">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-end -mt-12">
            <div className="relative group">
              <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              <label 
                htmlFor="avatar-upload" 
                className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <Camera className="h-6 w-6 text-foreground" />
              </label>
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
                disabled={uploading}
              />
            </div>
            
            <div className="flex-1 space-y-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">
                    {profile.full_name || 'Complete your profile'}
                  </h2>
                  <p className="text-muted-foreground">{user?.email}</p>
                </div>
                <Badge variant={completion === 100 ? "default" : "secondary"} className="w-fit">
                  {completion === 100 ? (
                    <><CheckCircle2 className="h-3 w-3 mr-1" /> Complete</>
                  ) : (
                    <>{completion}% Complete</>
                  )}
                </Badge>
              </div>
              
              {completion < 100 && (
                <div className="space-y-1">
                  <Progress value={completion} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    Complete your profile to unlock all features
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Achievements Section */}
      <AchievementsSection />

      <div className="grid md:grid-cols-2 gap-6">
        {/* Profile Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Profile Information
            </CardTitle>
            <CardDescription>Update your personal details</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="full_name"
                    type="text"
                    placeholder="John Doe"
                    className="pl-10"
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="institution">Institution</Label>
                <div className="relative">
                  <Building className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="institution"
                    type="text"
                    placeholder="University Name"
                    className="pl-10"
                    value={profile.institution}
                    onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="year_of_study">Year of Study</Label>
                <div className="relative">
                  <GraduationCap className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="year_of_study"
                    type="text"
                    placeholder="e.g., Year 2"
                    className="pl-10"
                    value={profile.year_of_study}
                    onChange={(e) => setProfile({ ...profile, year_of_study: e.target.value })}
                  />
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Updating...' : 'Update Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Activity Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Your Activity
            </CardTitle>
            <CardDescription>Overview of your academic journey</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2 mb-1">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <p className="text-xs text-muted-foreground">Courses</p>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.coursesCount}</p>
              </div>

              <div className="bg-gradient-to-br from-accent/10 to-accent/5 p-4 rounded-lg border border-accent/20">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-accent" />
                  <p className="text-xs text-muted-foreground">Assignments</p>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.assignmentsCount}</p>
              </div>

              <div className="bg-gradient-to-br from-success/10 to-success/5 p-4 rounded-lg border border-success/20">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.completedAssignments}</p>
              </div>

              <div className="bg-gradient-to-br from-warning/10 to-warning/5 p-4 rounded-lg border border-warning/20">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="h-4 w-4 text-warning" />
                  <p className="text-xs text-muted-foreground">Study Hours</p>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.totalStudyHours}h</p>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Completion Rate</span>
                <span className="text-sm font-medium">
                  {stats.assignmentsCount > 0 
                    ? Math.round((stats.completedAssignments / stats.assignmentsCount) * 100) 
                    : 0}%
                </span>
              </div>
              <Progress 
                value={stats.assignmentsCount > 0 
                  ? (stats.completedAssignments / stats.assignmentsCount) * 100 
                  : 0} 
                className="h-2"
              />
            </div>

            {stats.locationsCount > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <Award className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">
                  {stats.locationsCount} favorite study location{stats.locationsCount !== 1 ? 's' : ''}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Account Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Account Actions</CardTitle>
          <CardDescription>Manage your account settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                type="email"
                value={user?.email || ''}
                disabled
                className="pl-10 bg-muted"
              />
            </div>
            <p className="text-xs text-muted-foreground">Email cannot be changed</p>
          </div>

          <Separator />

          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="destructive" onClick={handleSignOut} className="flex-1">
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Profile;
