import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { getSettings, saveSettings } from '@/lib/storage';
import { toast } from 'sonner';

export default function Settings() {
  const [formData, setFormData] = useState({
    name: '',
    studentId: '',
    defaultStudyDuration: 25,
  });

  useEffect(() => {
    const settings = getSettings();
    setFormData({
      name: settings.name || '',
      studentId: settings.studentId || '',
      defaultStudyDuration: settings.defaultStudyDuration || 25,
    });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    saveSettings({
      ...formData,
      theme: 'light',
    });
    
    toast.success('Settings saved successfully!');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Customize your academic management experience
        </p>
      </div>

      {/* Settings Form */}
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                />
              </div>

              <div>
                <Label htmlFor="studentId">Student ID</Label>
                <Input
                  id="studentId"
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  placeholder="2024001234"
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">Study Preferences</h3>
            
            <div>
              <Label htmlFor="studyDuration">Default Study Session (minutes)</Label>
              <Input
                id="studyDuration"
                type="number"
                min="5"
                max="120"
                value={formData.defaultStudyDuration}
                onChange={(e) => setFormData({ ...formData, defaultStudyDuration: parseInt(e.target.value) })}
              />
              <p className="text-sm text-muted-foreground mt-1">
                Recommended: 25 minutes (Pomodoro technique)
              </p>
            </div>
          </div>

          <Button type="submit" size="lg">
            Save Settings
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">About AcademicHub</h3>
        <p className="text-muted-foreground mb-4">
          A comprehensive academic management system designed to help university students
          organize their courses, track assignments, and stay productive.
        </p>
        <p className="text-sm text-muted-foreground">
          Version 1.0.0
        </p>
      </Card>
    </div>
  );
}
