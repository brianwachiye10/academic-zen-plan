import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type QuietHoursColumns = {
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  quiet_hours_timezone: string | null;
};

type NotificationPreferencesTable =
  Database["public"]["Tables"]["notification_preferences"] & {
    Row: Database["public"]["Tables"]["notification_preferences"]["Row"] & QuietHoursColumns;
    Insert: Database["public"]["Tables"]["notification_preferences"]["Insert"] &
      Partial<QuietHoursColumns>;
    Update: Database["public"]["Tables"]["notification_preferences"]["Update"] &
      Partial<QuietHoursColumns>;
  };

type PlannedStudySessionsTable = {
  Row: {
    id: string;
    user_id: string;
    title: string;
    course_id: string | null;
    assignment_id: string | null;
    start_time: string;
    end_time: string;
    duration_minutes: number;
    status: "pending" | "completed" | "missed";
    source: "manual" | "auto_suggested";
    created_at: string;
  };
  Insert: {
    id?: string;
    user_id: string;
    title: string;
    course_id?: string | null;
    assignment_id?: string | null;
    start_time: string;
    end_time: string;
    duration_minutes: number;
    status?: "pending" | "completed" | "missed";
    source?: "manual" | "auto_suggested";
    created_at?: string;
  };
  Update: {
    id?: string;
    user_id?: string;
    title?: string;
    course_id?: string | null;
    assignment_id?: string | null;
    start_time?: string;
    end_time?: string;
    duration_minutes?: number;
    status?: "pending" | "completed" | "missed";
    source?: "manual" | "auto_suggested";
    created_at?: string;
  };
  Relationships: [];
};

type FeatureDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      notification_preferences: NotificationPreferencesTable;
      planned_study_sessions: PlannedStudySessionsTable;
    };
  };
};

export const featureSupabase =
  supabase as unknown as SupabaseClient<FeatureDatabase>;
