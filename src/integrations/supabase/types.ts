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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      mi_digest_prospects: {
        Row: {
          company_name: string
          contact_email: string | null
          contact_phone: string | null
          contact_source_url: string | null
          country: string
          created_at: string
          delivery_status: string
          evidence: NonNullable<Json>
          id: string
          normalized_domain: string | null
          normalized_name: string
          run_id: string
          source_title: string | null
          source_url: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          contact_email?: string | null
          contact_phone?: string | null
          contact_source_url?: string | null
          country: string
          created_at?: string
          delivery_status?: string
          evidence?: NonNullable<Json>
          id?: string
          normalized_domain?: string | null
          normalized_name: string
          run_id: string
          source_title?: string | null
          source_url?: string | null
          website?: string | null
        }
        Update: {
          company_name?: string
          contact_email?: string | null
          contact_phone?: string | null
          contact_source_url?: string | null
          country?: string
          created_at?: string
          delivery_status?: string
          evidence?: NonNullable<Json>
          id?: string
          normalized_domain?: string | null
          normalized_name?: string
          run_id?: string
          source_title?: string | null
          source_url?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mi_digest_prospects_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "mi_digest_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      mi_digest_runs: {
        Row: {
          candidates_reviewed: number
          error: string | null
          finished_at: string | null
          id: string
          prospects_sent: number
          recipient: string
          run_key: string | null
          started_at: string
          status: string
          trigger: string
        }
        ComputedFields: never
        Insert: {
          candidates_reviewed?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          prospects_sent?: number
          recipient: string
          run_key?: string | null
          started_at?: string
          status?: string
          trigger: string
        }
        Update: {
          candidates_reviewed?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          prospects_sent?: number
          recipient?: string
          run_key?: string | null
          started_at?: string
          status?: string
          trigger?: string
        }
        Relationships: []
      }
      mi_lead_activities: {
        Row: {
          activity_type: string
          author_email: string | null
          author_id: string
          content: string
          created_at: string
          id: string
          lead_id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          author_email?: string | null
          author_id: string
          content: string
          created_at?: string
          id?: string
          lead_id: string
          metadata?: NonNullable<Json>
        }
        Update: {
          activity_type?: string
          author_email?: string | null
          author_id?: string
          content?: string
          created_at?: string
          id?: string
          lead_id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "mi_lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "mi_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      mi_leads: {
        Row: {
          ai_priority: string
          approved_at: string | null
          approved_by_email: string | null
          approved_for_followup: boolean
          assigned_owner: string | null
          company_name: string
          contact_email: string | null
          contact_job_title: string | null
          contact_name: string | null
          contact_phone: string | null
          contact_source_url: string | null
          country: string
          created_at: string
          created_by: string
          discovery_date: string
          email_body: string | null
          email_subject: string | null
          follow_up_at: string | null
          id: string
          industry: string
          is_demo: boolean
          normalized_domain: string | null
          potential_opportunity: string | null
          qualification_summary: Json | null
          review_sent_at: string | null
          sales_status: string
          source_evidence: string | null
          source_published_date: string | null
          source_urls: NonNullable<Json>
          suggested_programme: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          ai_priority?: string
          approved_at?: string | null
          approved_by_email?: string | null
          approved_for_followup?: boolean
          assigned_owner?: string | null
          company_name: string
          contact_email?: string | null
          contact_job_title?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_source_url?: string | null
          country: string
          created_at?: string
          created_by: string
          discovery_date?: string
          email_body?: string | null
          email_subject?: string | null
          follow_up_at?: string | null
          id?: string
          industry: string
          is_demo?: boolean
          normalized_domain?: string | null
          potential_opportunity?: string | null
          qualification_summary?: Json | null
          review_sent_at?: string | null
          sales_status?: string
          source_evidence?: string | null
          source_published_date?: string | null
          source_urls?: NonNullable<Json>
          suggested_programme?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          ai_priority?: string
          approved_at?: string | null
          approved_by_email?: string | null
          approved_for_followup?: boolean
          assigned_owner?: string | null
          company_name?: string
          contact_email?: string | null
          contact_job_title?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_source_url?: string | null
          country?: string
          created_at?: string
          created_by?: string
          discovery_date?: string
          email_body?: string | null
          email_subject?: string | null
          follow_up_at?: string | null
          id?: string
          industry?: string
          is_demo?: boolean
          normalized_domain?: string | null
          potential_opportunity?: string | null
          qualification_summary?: Json | null
          review_sent_at?: string | null
          sales_status?: string
          source_evidence?: string | null
          source_published_date?: string | null
          source_urls?: NonNullable<Json>
          suggested_programme?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      mi_search_sessions: {
        Row: {
          created_at: string
          created_by: string
          id: string
          industries: NonNullable<Json>
          keyword: string | null
          market: string
          max_results: number
          mode: string
          programmes: NonNullable<Json>
          result_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          industries?: NonNullable<Json>
          keyword?: string | null
          market: string
          max_results?: number
          mode: string
          programmes?: NonNullable<Json>
          result_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          industries?: NonNullable<Json>
          keyword?: string | null
          market?: string
          max_results?: number
          mode?: string
          programmes?: NonNullable<Json>
          result_count?: number
        }
        Relationships: []
      }
      mi_settings: {
        Row: {
          id: string
          outreach_mode: string
          uk_business_details: string | null
          updated_at: string
          updated_by: string | null
          us_business_details: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          outreach_mode?: string
          uk_business_details?: string | null
          updated_at?: string
          updated_by?: string | null
          us_business_details?: string | null
        }
        Update: {
          id?: string
          outreach_mode?: string
          uk_business_details?: string | null
          updated_at?: string
          updated_by?: string | null
          us_business_details?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["mi_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["mi_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["mi_role"]
          user_id?: string
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          created_at: string
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_state: {
        Row: {
          state: NonNullable<Json>
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          state: NonNullable<Json>
          updated_at?: string
          workspace_id: string
        }
        Update: {
          state?: NonNullable<Json>
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_state_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_workspace: {
        Args: { _name: string; _state: Json }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["mi_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_workspace_member: {
        Args: { _user: string; _ws: string }
        Returns: boolean
      }
      is_workspace_owner: {
        Args: { _user: string; _ws: string }
        Returns: boolean
      }
      mi_begin_digest: {
        Args: { p_recipient: string; p_run_key: string; p_trigger: string }
        Returns: string
      }
      mi_digest_company_key: { Args: { company_name: string }; Returns: string }
      mi_known_digest_organisations: {
        Args: { p_domains: string[]; p_names: string[] }
        Returns: {
          company_name: string
          domain: string
        }[]
      }
    }
    Enums: {
      mi_role: "admin" | "sales_user"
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
    Enums: {
      mi_role: ["admin", "sales_user"],
    },
  },
} as const
