export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          category: string
          code: string
          created_at: string
          description: string
          icon: string
          id: string
          name: string
          required_count: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          category: string
          code: string
          created_at?: string
          description: string
          icon: string
          id?: string
          name: string
          required_count?: number
          tier?: string
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          required_count?: number
          tier?: string
        }
        Relationships: []
      }
      assignments: {
        Row: {
          course_id: string | null
          created_at: string
          description: string | null
          due_date: string
          id: string
          priority: string | null
          status: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          description?: string | null
          due_date: string
          id?: string
          priority?: string | null
          status?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string
          id?: string
          priority?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          category: string | null
          course_id: string | null
          created_at: string
          description: string | null
          end_time: string
          event_type: string | null
          id: string
          location: string | null
          priority: string | null
          start_time: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          course_id?: string | null
          created_at?: string
          description?: string | null
          end_time: string
          event_type?: string | null
          id?: string
          location?: string | null
          priority?: string | null
          start_time: string
          title: string
          user_id: string
        }
        Update: {
          category?: string | null
          course_id?: string | null
          created_at?: string
          description?: string | null
          end_time?: string
          event_type?: string | null
          id?: string
          location?: string | null
          priority?: string | null
          start_time?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      check_ins: {
        Row: {
          created_at: string
          end_time: string | null
          id: string
          location_id: string
          notes: string | null
          start_time: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time?: string | null
          id?: string
          location_id: string
          notes?: string | null
          start_time: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_time?: string | null
          id?: string
          location_id?: string
          notes?: string | null
          start_time?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          color: string | null
          course_code: string
          course_name: string
          created_at: string
          credit_hours: number | null
          id: string
          instructor: string | null
          instructor_email: string | null
          schedule: string | null
          updated_at: string
          user_id: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          course_code: string
          course_name: string
          created_at?: string
          credit_hours?: number | null
          id?: string
          instructor?: string | null
          instructor_email?: string | null
          schedule?: string | null
          updated_at?: string
          user_id: string
          venue?: string | null
        }
        Update: {
          color?: string | null
          course_code?: string
          course_name?: string
          created_at?: string
          credit_hours?: number | null
          id?: string
          instructor?: string | null
          instructor_email?: string | null
          schedule?: string | null
          updated_at?: string
          user_id?: string
          venue?: string | null
        }
        Relationships: []
      }
      debt_settlements: {
        Row: {
          amount: number
          created_at: string
          debt_id: string
          id: string
          notes: string | null
          payment_method: string | null
          settled_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          debt_id: string
          id?: string
          notes?: string | null
          payment_method?: string | null
          settled_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          debt_id?: string
          id?: string
          notes?: string | null
          payment_method?: string | null
          settled_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "debt_settlements_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id"]
          },
        ]
      }
      debts: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          is_owed_to_me: boolean
          original_amount: number
          person_name: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          is_owed_to_me: boolean
          original_amount: number
          person_name: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          is_owed_to_me?: boolean
          original_amount?: number
          person_name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expense_splits: {
        Row: {
          created_at: string | null
          id: string
          is_shared: boolean | null
          notes: string | null
          paid_by: string | null
          paid_by_roommate_id: string | null
          split_method: string | null
          total_amount: number
          transaction_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_shared?: boolean | null
          notes?: string | null
          paid_by?: string | null
          paid_by_roommate_id?: string | null
          split_method?: string | null
          total_amount: number
          transaction_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_shared?: boolean | null
          notes?: string | null
          paid_by?: string | null
          paid_by_roommate_id?: string | null
          split_method?: string | null
          total_amount?: number
          transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_splits_paid_by_roommate_id_fkey"
            columns: ["paid_by_roommate_id"]
            isOneToOne: false
            referencedRelation: "roommates"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_goals: {
        Row: {
          category: string
          created_at: string
          current_amount: number
          deadline: string | null
          id: string
          name: string
          priority: string
          target_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          current_amount?: number
          deadline?: string | null
          id?: string
          name: string
          priority?: string
          target_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          current_amount?: number
          deadline?: string | null
          id?: string
          name?: string
          priority?: string
          target_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          address: string
          amenities: NonNullable<Json>
          best_for: string[] | null
          building: string | null
          capacity: string
          check_in_count: number
          created_at: string
          id: string
          is_favorite: boolean
          last_visited: string | null
          map_link: string | null
          name: string
          nickname: string | null
          noise_level: string
          operating_hours: string | null
          personal_notes: string | null
          photos: string[] | null
          productivity_score: number | null
          room_number: string | null
          total_study_hours: number
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          amenities?: NonNullable<Json>
          best_for?: string[] | null
          building?: string | null
          capacity?: string
          check_in_count?: number
          created_at?: string
          id?: string
          is_favorite?: boolean
          last_visited?: string | null
          map_link?: string | null
          name: string
          nickname?: string | null
          noise_level?: string
          operating_hours?: string | null
          personal_notes?: string | null
          photos?: string[] | null
          productivity_score?: number | null
          room_number?: string | null
          total_study_hours?: number
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          amenities?: NonNullable<Json>
          best_for?: string[] | null
          building?: string | null
          capacity?: string
          check_in_count?: number
          created_at?: string
          id?: string
          is_favorite?: boolean
          last_visited?: string | null
          map_link?: string | null
          name?: string
          nickname?: string | null
          noise_level?: string
          operating_hours?: string | null
          personal_notes?: string | null
          photos?: string[] | null
          productivity_score?: number | null
          room_number?: string | null
          total_study_hours?: number
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      monthly_budgets: {
        Row: {
          categories: NonNullable<Json>
          created_at: string
          id: string
          month: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: NonNullable<Json>
          created_at?: string
          id?: string
          month: string
          updated_at?: string
          user_id: string
        }
        Update: {
          categories?: NonNullable<Json>
          created_at?: string
          id?: string
          month?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          content: string | null
          course_id: string | null
          created_at: string
          id: string
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_history: {
        Row: {
          body: string
          clicked: boolean
          clicked_at: string | null
          id: string
          reference_id: string | null
          sent_at: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          clicked?: boolean
          clicked_at?: string | null
          id?: string
          reference_id?: string | null
          sent_at?: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          clicked?: boolean
          clicked_at?: string | null
          id?: string
          reference_id?: string | null
          sent_at?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          assignment_hours_before: number
          assignment_reminders: boolean
          budget_alerts: boolean
          budget_threshold_percent: number
          class_minutes_before: number
          class_reminders: boolean
          created_at: string
          daily_digest: boolean
          id: string
          quiet_hours_enabled: boolean
          quiet_hours_end: string
          quiet_hours_start: string
          quiet_hours_timezone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_hours_before?: number
          assignment_reminders?: boolean
          budget_alerts?: boolean
          budget_threshold_percent?: number
          class_minutes_before?: number
          class_reminders?: boolean
          created_at?: string
          daily_digest?: boolean
          id?: string
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string
          quiet_hours_start?: string
          quiet_hours_timezone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assignment_hours_before?: number
          assignment_reminders?: boolean
          budget_alerts?: boolean
          budget_threshold_percent?: number
          class_minutes_before?: number
          class_reminders?: boolean
          created_at?: string
          daily_digest?: boolean
          id?: string
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string
          quiet_hours_start?: string
          quiet_hours_timezone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      planned_study_sessions: {
        Row: {
          assignment_id: string | null
          course_id: string | null
          created_at: string
          duration_minutes: number
          end_time: string
          id: string
          source: string
          start_time: string
          status: string
          title: string
          user_id: string
        }
        Insert: {
          assignment_id?: string | null
          course_id?: string | null
          created_at?: string
          duration_minutes: number
          end_time: string
          id?: string
          source?: string
          start_time: string
          status?: string
          title: string
          user_id: string
        }
        Update: {
          assignment_id?: string | null
          course_id?: string | null
          created_at?: string
          duration_minutes?: number
          end_time?: string
          id?: string
          source?: string
          start_time?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "planned_study_sessions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planned_study_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_expense_participants: {
        Row: {
          amount_owed: number
          created_at: string | null
          id: string
          participant_name: string
          recurring_expense_id: string
          roommate_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_owed: number
          created_at?: string | null
          id?: string
          participant_name: string
          recurring_expense_id: string
          roommate_id?: string | null
        }
        Update: {
          amount_owed?: number
          created_at?: string | null
          id?: string
          participant_name?: string
          recurring_expense_id?: string
          roommate_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recurring_expense_participants_recurring_expense_id_fkey"
            columns: ["recurring_expense_id"]
            isOneToOne: false
            referencedRelation: "recurring_expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_expense_participants_roommate_id_fkey"
            columns: ["roommate_id"]
            isOneToOne: false
            referencedRelation: "roommates"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_expenses: {
        Row: {
          amount: number
          category: string | null
          created_at: string | null
          currency: string | null
          end_date: string | null
          frequency: string
          id: string
          is_active: boolean | null
          name: string
          next_occurrence: string
          notes: string | null
          split_method: string | null
          start_date: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string | null
          currency?: string | null
          end_date?: string | null
          frequency: string
          id?: string
          is_active?: boolean | null
          name: string
          next_occurrence: string
          notes?: string | null
          split_method?: string | null
          start_date?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string | null
          currency?: string | null
          end_date?: string | null
          frequency?: string
          id?: string
          is_active?: boolean | null
          name?: string
          next_occurrence?: string
          notes?: string | null
          split_method?: string | null
          start_date?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      roommates: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          move_in_date: string | null
          name: string
          phone: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          move_in_date?: string | null
          name: string
          phone?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          move_in_date?: string | null
          name?: string
          phone?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      settlements: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          notes: string | null
          payee_name: string
          payer_name: string
          payment_method: string | null
          settlement_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          id?: string
          notes?: string | null
          payee_name: string
          payer_name: string
          payment_method?: string | null
          settlement_date?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          id?: string
          notes?: string | null
          payee_name?: string
          payer_name?: string
          payment_method?: string | null
          settlement_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      split_participants: {
        Row: {
          amount_owed: number
          amount_paid: number | null
          created_at: string | null
          id: string
          is_settled: boolean | null
          participant_name: string
          roommate_id: string | null
          settled_at: string | null
          split_id: string
        }
        ComputedFields: never
        Insert: {
          amount_owed: number
          amount_paid?: number | null
          created_at?: string | null
          id?: string
          is_settled?: boolean | null
          participant_name: string
          roommate_id?: string | null
          settled_at?: string | null
          split_id: string
        }
        Update: {
          amount_owed?: number
          amount_paid?: number | null
          created_at?: string | null
          id?: string
          is_settled?: boolean | null
          participant_name?: string
          roommate_id?: string | null
          settled_at?: string | null
          split_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "split_participants_roommate_id_fkey"
            columns: ["roommate_id"]
            isOneToOne: false
            referencedRelation: "roommates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "split_participants_split_id_fkey"
            columns: ["split_id"]
            isOneToOne: false
            referencedRelation: "expense_splits"
            referencedColumns: ["id"]
          },
        ]
      }
      study_plans: {
        Row: {
          course_id: string | null
          created_at: string
          daily_schedule: NonNullable<Json>
          end_date: string | null
          goal_description: string | null
          id: string
          name: string
          start_date: string
          status: string
          total_estimated_hours: number
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          daily_schedule?: NonNullable<Json>
          end_date?: string | null
          goal_description?: string | null
          id?: string
          name: string
          start_date: string
          status?: string
          total_estimated_hours?: number
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          daily_schedule?: NonNullable<Json>
          end_date?: string | null
          goal_description?: string | null
          id?: string
          name?: string
          start_date?: string
          status?: string
          total_estimated_hours?: number
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_plans_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      study_session_logs: {
        Row: {
          created_at: string
          distractions: string[] | null
          duration: number
          end_time: string
          focus_quality: number | null
          id: string
          location: string | null
          notes: string | null
          start_time: string
          technique: string
          topic_id: string | null
          understanding_rating: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distractions?: string[] | null
          duration: number
          end_time: string
          focus_quality?: number | null
          id?: string
          location?: string | null
          notes?: string | null
          start_time: string
          technique: string
          topic_id?: string | null
          understanding_rating?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          distractions?: string[] | null
          duration?: number
          end_time?: string
          focus_quality?: number | null
          id?: string
          location?: string | null
          notes?: string | null
          start_time?: string
          technique?: string
          topic_id?: string | null
          understanding_rating?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_session_logs_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          course_id: string | null
          created_at: string
          duration: number
          id: string
          notes: string | null
          session_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          duration: number
          id?: string
          notes?: string | null
          session_date: string
          user_id: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          duration?: number
          id?: string
          notes?: string | null
          session_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      timetable_entries: {
        Row: {
          color: string
          course_id: string | null
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_recurring: boolean
          notes: string | null
          start_time: string
          title: string
          updated_at: string
          user_id: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string
          course_id?: string | null
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_recurring?: boolean
          notes?: string | null
          start_time: string
          title: string
          updated_at?: string
          user_id: string
          venue?: string | null
        }
        Update: {
          color?: string
          course_id?: string | null
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_recurring?: boolean
          notes?: string | null
          start_time?: string
          title?: string
          updated_at?: string
          user_id?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "timetable_entries_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          course_id: string | null
          created_at: string
          difficulty: string
          id: string
          last_reviewed: string | null
          mastery_level: number
          name: string
          next_review_date: string | null
          notes: string | null
          resources: string[] | null
          review_count: number
          time_spent: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          difficulty?: string
          id?: string
          last_reviewed?: string | null
          mastery_level?: number
          name: string
          next_review_date?: string | null
          notes?: string | null
          resources?: string[] | null
          review_count?: number
          time_spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          difficulty?: string
          id?: string
          last_reviewed?: string | null
          mastery_level?: number
          name?: string
          next_review_date?: string | null
          notes?: string | null
          resources?: string[] | null
          review_count?: number
          time_spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topics_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          description: string | null
          id: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          created_at: string
          earned_at: string
          id: string
          progress: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          created_at?: string
          earned_at?: string
          id?: string
          progress?: number
          user_id: string
        }
        Update: {
          achievement_id?: string
          created_at?: string
          earned_at?: string
          id?: string
          progress?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          default_study_duration: number | null
          full_name: string | null
          id: string
          institution: string | null
          phone: string | null
          preferences: Json | null
          student_id: string | null
          updated_at: string
          user_id: string
          year_of_study: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          default_study_duration?: number | null
          full_name?: string | null
          id?: string
          institution?: string | null
          phone?: string | null
          preferences?: Json | null
          student_id?: string | null
          updated_at?: string
          user_id: string
          year_of_study?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          default_study_duration?: number | null
          full_name?: string | null
          id?: string
          institution?: string | null
          phone?: string | null
          preferences?: Json | null
          student_id?: string | null
          updated_at?: string
          user_id?: string
          year_of_study?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      roommate_balances: {
        Row: {
          pending_count: number | null
          roommate_id: string | null
          roommate_name: string | null
          settled_count: number | null
          total_owed: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "split_participants_roommate_id_fkey"
            columns: ["roommate_id"]
            isOneToOne: false
            referencedRelation: "roommates"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      check_and_award_achievements: {
        Args: { _user_id: string }
        Returns: undefined
      }
      get_financial_summary: {
        Args: { p_user_id: string }
        Returns: {
          net_balance: number
          pending_debts: number
          personal_expenses: number
          settled_debts: number
          shared_expenses: number
          total_expenses: number
          total_i_owe: number
          total_owed_to_me: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
