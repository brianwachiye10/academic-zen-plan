import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Layout } from '@/components/Layout';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, Download, Loader2, User, GraduationCap, BookOpen, Trash2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { getUserProfile, updateUserProfile, uploadAvatar, UserProfile } from '@/services/profileService';
import { clearUserSavedData, downloadUserDataExport } from '@/services/dataPrivacyService';
import type { QuietHoursPreferences } from '@/services/notificationService';
import { supabase } from '@/integrations/supabase/client';
import { featureSupabase } from '@/integrations/supabase/featureClient';

const emptyProfileForm: Partial<UserProfile> = {
  full_name: '',
  student_id: '',
  institution: '',
  year_of_study: '',
  phone: '',
  bio: '',
  avatar_url: '',
  default_study_duration: 25,
  preferences: {},
};

const defaultQuietHours = (): QuietHoursPreferences => ({
  quiet_hours_enabled: false,
  quiet_hours_start: '22:00',
  quiet_hours_end: '07:00',
  quiet_hours_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
});

const isQuietHoursSchemaUnavailable = (error: unknown) => {
  if (!error || typeof error !== 'object' || !('code' in error)) return false;
  return ['42703', '42P01', 'PGRST204', 'PGRST205'].includes(String(error.code));
};

async function saveQuietHoursPreferences(preferences: QuietHoursPreferences): Promise<void> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('You must be signed in to save notification settings.');

  const { error } = await featureSupabase
    .from('notification_preferences')
    .upsert({
      user_id: user.id,
      ...preferences,
      quiet_hours_timezone:
        preferences.quiet_hours_timezone ||
        Intl.DateTimeFormat().resolvedOptions().timeZone ||
        null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

  if (error) throw error;
}

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [clearingData, setClearingData] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [quietHours, setQuietHours] = useState<QuietHoursPreferences>(defaultQuietHours);
  const [quietHoursLoading, setQuietHoursLoading] = useState(true);
  const [quietHoursSaving, setQuietHoursSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<Partial<UserProfile>>(emptyProfileForm);

  useEffect(() => {
    loadProfile();

    // Set up real-time sync
    const channel = supabase
      .channel('profile-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_profiles'
      }, () => {
        loadProfile();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const loadQuietHours = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user) throw new Error('You must be signed in to load notification settings.');

        let queryResult;
        try {
          queryResult = await featureSupabase
            .from('notification_preferences')
            .select('quiet_hours_enabled, quiet_hours_start, quiet_hours_end, quiet_hours_timezone')
            .eq('user_id', user.id)
            .maybeSingle();
        } catch (error) {
          console.warn('Quiet Hours preferences are unavailable; using defaults:', error);
          setQuietHours(defaultQuietHours());
          return;
        }

        if (queryResult.error) {
          console.warn('Quiet Hours preferences are unavailable; using defaults:', queryResult.error);
          setQuietHours(defaultQuietHours());
        } else if (queryResult.data) {
          setQuietHours({
            quiet_hours_enabled: queryResult.data.quiet_hours_enabled,
            quiet_hours_start: queryResult.data.quiet_hours_start,
            quiet_hours_end: queryResult.data.quiet_hours_end,
            quiet_hours_timezone: queryResult.data.quiet_hours_timezone,
          });
        } else {
          setQuietHours(defaultQuietHours());
        }
      } catch (error) {
        console.warn('Unable to load Quiet Hours preferences; using defaults:', error);
        setQuietHours(defaultQuietHours());
      } finally {
        setQuietHoursLoading(false);
      }
    };

    void loadQuietHours();
  }, []);

  const loadProfile = async () => {
    try {
      const profile = await getUserProfile();
      if (profile) {
        setFormData({
          full_name: profile.full_name || '',
          student_id: profile.student_id || '',
          institution: profile.institution || '',
          year_of_study: profile.year_of_study || '',
          phone: profile.phone || '',
          bio: profile.bio || '',
          avatar_url: profile.avatar_url || '',
          default_study_duration: profile.default_study_duration || 25,
          preferences: profile.preferences || {}
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast({ 
        title: "Error loading profile", 
        description: "Please refresh the page",
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await updateUserProfile(formData);
      try {
        await saveQuietHoursPreferences(quietHours);
      } catch (quietHoursError) {
        if (isQuietHoursSchemaUnavailable(quietHoursError)) {
          console.warn('Quiet Hours preferences cannot be saved until the database migration is applied:', quietHoursError);
          toast({
            title: 'Quiet hours preferences will be enabled once the database migration finishes applying.',
            description: 'Your profile settings were saved.',
          });
          return;
        }
        throw quietHoursError;
      }
      toast({ title: "Settings saved successfully!" });
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({ 
        title: "Error saving settings", 
        variant: "destructive" 
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuietHoursToggle = async (enabled: boolean) => {
    const previousPreferences = quietHours;
    const nextPreferences = { ...quietHours, quiet_hours_enabled: enabled };
    setQuietHours(nextPreferences);
    setQuietHoursSaving(true);

    try {
      await saveQuietHoursPreferences(nextPreferences);
      toast({
        title: `Quiet Hours ${enabled ? 'enabled' : 'disabled'}`,
        description: 'Your preference has been saved.',
      });
    } catch (error) {
      if (isQuietHoursSchemaUnavailable(error)) {
        console.warn('Quiet Hours preferences cannot be saved until the database migration is applied:', error);
        toast({
          title: 'Quiet hours preferences will be enabled once the database migration finishes applying.',
        });
      } else {
        setQuietHours(previousPreferences);
        console.error('Error saving Quiet Hours preference:', error);
        toast({
          title: 'Unable to save Quiet Hours settings',
          description: error instanceof Error ? error.message : 'Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setQuietHoursSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({ 
        title: "Invalid file type", 
        description: "Please upload an image file",
        variant: "destructive" 
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({ 
        title: "File too large", 
        description: "Please upload an image smaller than 2MB",
        variant: "destructive" 
      });
      return;
    }

    setUploading(true);
    try {
      const avatarUrl = await uploadAvatar(file);
      setFormData(prev => ({ ...prev, avatar_url: avatarUrl }));
      await updateUserProfile({ avatar_url: avatarUrl });
      toast({ title: "Avatar updated successfully!" });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({ 
        title: "Error uploading avatar", 
        variant: "destructive" 
      });
    } finally {
      setUploading(false);
    }
  };

  const handleExportMyData = async () => {
    setExporting(true);
    try {
      await downloadUserDataExport();
      toast({
        title: "Your data export is ready",
        description: "The JSON file has been downloaded.",
      });
    } catch (error) {
      console.error('Error exporting user data:', error);
      toast({
        title: "Unable to export your data",
        description: "Please try again. Your saved data has not been changed.",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleClearSavedData = async () => {
    setClearingData(true);
    try {
      await clearUserSavedData();
      setFormData(emptyProfileForm);
      setClearDialogOpen(false);
      toast({
        title: "Saved data cleared",
        description: "Your account is still active. You can start fresh anytime.",
      });
    } catch (error) {
      console.error('Error clearing saved data:', error);
      toast({
        title: "Unable to clear all saved data",
        description: error instanceof Error
          ? error.message
          : "Please try again. Your account remains active.",
        variant: "destructive",
      });
    } finally {
      await queryClient.invalidateQueries();
      queryClient.clear();
      setClearingData(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin" size={48} />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2">Settings</h1>
            <p className="text-muted-foreground">
              Manage your profile and preferences
            </p>
          </div>

          {/* Profile Picture */}
          <Card className="glass-strong p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={formData.avatar_url || ''} />
                  <AvatarFallback className="text-2xl">
                    {formData.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="absolute -bottom-2 -right-2 rounded-full"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? <Loader2 className="animate-spin" size={16} /> : <Camera size={16} />}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
              <div className="text-center sm:text-left">
                <h3 className="font-semibold text-lg">{formData.full_name || 'Your Name'}</h3>
                <p className="text-sm text-muted-foreground">{formData.student_id || 'Student ID'}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Click the camera icon to upload a new avatar (max 2MB)
                </p>
              </div>
            </div>
          </Card>

          {/* Settings Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <User className="text-primary" size={20} />
                <h3 className="text-lg font-semibold">Personal Information</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name || ''}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <Label htmlFor="student_id">Student ID</Label>
                  <Input
                    id="student_id"
                    value={formData.student_id || ''}
                    onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                    placeholder="2024001234"
                  />
                </div>

                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+254 700 000 000"
                  />
                </div>

                <div>
                  <Label htmlFor="institution">Institution</Label>
                  <Input
                    id="institution"
                    value={formData.institution || ''}
                    onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                    placeholder="University Name"
                  />
                </div>
              </div>

              <div className="mt-4">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio || ''}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Tell us about yourself..."
                  rows={3}
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.bio?.length || 0}/500 characters
                </p>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <GraduationCap className="text-primary" size={20} />
                <h3 className="text-lg font-semibold">Academic Information</h3>
              </div>
              
              <div>
                <Label htmlFor="year_of_study">Year of Study</Label>
                <Select 
                  value={formData.year_of_study || ''} 
                  onValueChange={(value) => setFormData({ ...formData, year_of_study: value })}
                >
                  <SelectTrigger id="year_of_study">
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1st Year">1st Year</SelectItem>
                    <SelectItem value="2nd Year">2nd Year</SelectItem>
                    <SelectItem value="3rd Year">3rd Year</SelectItem>
                    <SelectItem value="4th Year">4th Year</SelectItem>
                    <SelectItem value="5th Year">5th Year</SelectItem>
                    <SelectItem value="Graduate">Graduate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="text-primary" size={20} />
                <h3 className="text-lg font-semibold">Study Preferences</h3>
              </div>
              
              <div>
                <Label htmlFor="default_study_duration">Default Study Session (minutes)</Label>
                <Input
                  id="default_study_duration"
                  type="number"
                  min="5"
                  max="120"
                  value={formData.default_study_duration || 25}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    default_study_duration: parseInt(e.target.value) || 25 
                  })}
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Recommended: 25 minutes (Pomodoro technique)
                </p>
              </div>
            </Card>

          <Card className="glass-strong p-6">
            <div className="mb-5">
              <h3 className="text-lg font-semibold">Notifications</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose when reminder notifications should be silenced.
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="quiet-hours-enabled" className="font-medium">
                    Quiet Hours
                  </Label>
                  <p className="mt-1 text-sm text-muted-foreground">
                    During quiet hours, reminder alerts and sound notifications are silenced.
                  </p>
                </div>
                <Switch
                  id="quiet-hours-enabled"
                  checked={quietHours.quiet_hours_enabled}
                  onCheckedChange={(enabled) => void handleQuietHoursToggle(enabled)}
                  disabled={quietHoursLoading || quietHoursSaving || saving}
                  aria-label="Enable Quiet Hours"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="quiet-hours-start">Start Time</Label>
                  <Input
                    id="quiet-hours-start"
                    type="time"
                    value={quietHours.quiet_hours_start}
                    onChange={(event) =>
                      setQuietHours((current) => ({
                        ...current,
                        quiet_hours_start: event.target.value,
                      }))
                    }
                    disabled={quietHoursLoading || quietHoursSaving || saving}
                    className="min-h-11 touch-manipulation"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quiet-hours-end">End Time</Label>
                  <Input
                    id="quiet-hours-end"
                    type="time"
                    value={quietHours.quiet_hours_end}
                    onChange={(event) =>
                      setQuietHours((current) => ({
                        ...current,
                        quiet_hours_end: event.target.value,
                      }))
                    }
                    disabled={quietHoursLoading || quietHoursSaving || saving}
                    className="min-h-11 touch-manipulation"
                  />
                </div>
              </div>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={saving || quietHoursLoading}>
              {saving ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={18} />
                  Saving...
                </>
              ) : (
                'Save Settings'
              )}
            </Button>
          </div>
          </form>

          <Card className="glass-strong border-destructive/30 p-6">
            <div className="mb-5">
              <h3 className="text-lg font-semibold">Data &amp; Privacy</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Export a copy of your saved information or permanently clear your app data.
                Your AcademicHub account stays active.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="font-medium">Export My Data</h4>
                <p className="text-sm text-muted-foreground">
                  Download your saved information as a JSON file.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="min-h-11 w-full touch-manipulation sm:w-auto"
                onClick={handleExportMyData}
                disabled={exporting || clearingData}
              >
                {exporting ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <Download size={18} />
                )}
                {exporting ? "Exporting..." : "Export My Data"}
              </Button>
            </div>

            <div className="my-5 border-t border-border" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="font-medium text-destructive">Danger Zone</h4>
                <p className="text-sm text-muted-foreground">
                  Permanently remove your saved app data without closing your account.
                </p>
              </div>
              <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="destructive"
                    size="lg"
                    className="min-h-11 w-full touch-manipulation sm:w-auto"
                    disabled={exporting || clearingData}
                  >
                    {clearingData ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <Trash2 size={18} />
                    )}
                    {clearingData ? "Clearing..." : "Clear Saved Data"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="w-[calc(100%-2rem)]">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear all saved data?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes your saved academic, financial, profile, and
                      preference data from this app and this device. Your sign-in account will
                      remain active.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={clearingData}>
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={clearingData}
                        onClick={() => void handleClearSavedData()}
                      >
                        {clearingData ? "Clearing..." : "Clear saved data"}
                      </Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">About AcademicHub</h3>
            <p className="text-muted-foreground mb-4">
              A comprehensive academic management system designed to help university students
              organize their courses, track assignments, manage budgets, and stay productive.
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Version 1.0.0</span>
              <span>•</span>
              <span>All data syncs automatically</span>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
