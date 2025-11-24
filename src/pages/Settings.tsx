import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Layout } from '@/components/Layout';
import { Camera, Loader2, User, GraduationCap, Phone, BookOpen } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { getUserProfile, updateUserProfile, uploadAvatar, UserProfile } from '@/services/profileService';
import { supabase } from '@/integrations/supabase/client';

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    full_name: '',
    student_id: '',
    institution: '',
    year_of_study: '',
    phone: '',
    bio: '',
    avatar_url: '',
    default_study_duration: 25,
    preferences: {}
  });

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
          <Card className="p-6">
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

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={saving}>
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
