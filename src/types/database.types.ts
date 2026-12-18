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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          cancelled_at: string | null
          created_at: string
          created_by: string
          customer_name: string | null
          customer_phone: string | null
          end_date: string
          id: string
          lot_id: string | null
          notes: string | null
          source_type: Database["public"]["Enums"]["booking_source_type"]
          start_date: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          created_by: string
          customer_name?: string | null
          customer_phone?: string | null
          end_date: string
          id?: string
          lot_id?: string | null
          notes?: string | null
          source_type: Database["public"]["Enums"]["booking_source_type"]
          start_date: string
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          customer_name?: string | null
          customer_phone?: string | null
          end_date?: string
          id?: string
          lot_id?: string | null
          notes?: string | null
          source_type?: Database["public"]["Enums"]["booking_source_type"]
          start_date?: string
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "lots"
            referencedColumns: ["id"]
          },
        ]
      }
      lot_memberships: {
        Row: {
          id: string
          lot_id: string
          requested_at: string
          reviewed_at: string | null
          reviewed_by: string | null
          role: Database["public"]["Enums"]["lot_member_role"]
          status: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          lot_id: string
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          role?: Database["public"]["Enums"]["lot_member_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          user_id: string
        }
        Update: {
          id?: string
          lot_id?: string
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          role?: Database["public"]["Enums"]["lot_member_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lot_memberships_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lot_memberships_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lot_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lot_settings: {
        Row: {
          created_at: string
          lot_id: string
          owners_can_view_other_owner_identity: boolean
          owners_can_view_other_vehicle_availability: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lot_id: string
          owners_can_view_other_owner_identity?: boolean
          owners_can_view_other_vehicle_availability?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          lot_id?: string
          owners_can_view_other_owner_identity?: boolean
          owners_can_view_other_vehicle_availability?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lot_settings_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: true
            referencedRelation: "lots"
            referencedColumns: ["id"]
          },
        ]
      }
      lot_vehicles: {
        Row: {
          id: string
          lot_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["lot_vehicle_status"]
          submitted_at: string
          submitted_by: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          lot_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["lot_vehicle_status"]
          submitted_at?: string
          submitted_by: string
          vehicle_id: string
        }
        Update: {
          id?: string
          lot_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["lot_vehicle_status"]
          submitted_at?: string
          submitted_by?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lot_vehicles_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lot_vehicles_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lot_vehicles_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lot_vehicles_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      lots: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lots_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_permissions: {
        Row: {
          can_view_other_owner_identity: boolean | null
          can_view_other_vehicle_availability: boolean | null
          id: string
          lot_id: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_view_other_owner_identity?: boolean | null
          can_view_other_vehicle_availability?: boolean | null
          id?: string
          lot_id: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          can_view_other_owner_identity?: boolean | null
          can_view_other_vehicle_availability?: boolean | null
          id?: string
          lot_id?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_permissions_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_permissions_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          booking_id: string | null
          created_at: string
          id: string
          lot_id: string | null
          notification_type: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          booking_id?: string | null
          created_at?: string
          id?: string
          lot_id?: string | null
          notification_type: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          booking_id?: string | null
          created_at?: string
          id?: string
          lot_id?: string | null
          notification_type?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      vehicle_reservations: {
        Row: {
          booking_id: string
          booking_period: unknown
          created_at: string
          id: string
          status: Database["public"]["Enums"]["booking_status"]
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          booking_period: unknown
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["booking_status"]
          vehicle_id: string
        }
        Update: {
          booking_id?: string
          booking_period?: unknown
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["booking_status"]
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_reservations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_reservations_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          archived_at: string | null
          color: string | null
          created_at: string
          id: string
          is_active: boolean
          make: string | null
          model: string | null
          notes: string | null
          owner_id: string
          registration_number: string
          registration_number_normalized: string | null
          seat_count: number | null
          updated_at: string
          vehicle_type: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          color?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          make?: string | null
          model?: string | null
          notes?: string | null
          owner_id: string
          registration_number: string
          registration_number_normalized?: never
          seat_count?: number | null
          updated_at?: string
          vehicle_type: string
        }
        Update: {
          archived_at?: string | null
          color?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          make?: string | null
          model?: string | null
          notes?: string | null
          owner_id?: string
          registration_number?: string
          registration_number_normalized?: never
          seat_count?: number | null
          updated_at?: string
          vehicle_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      archive_vehicle: { Args: { p_vehicle_id: string }; Returns: undefined }
      cancel_booking: { Args: { p_booking_id: string }; Returns: undefined }
      create_independent_booking: {
        Args: {
          p_customer_name?: string
          p_customer_phone?: string
          p_end_date: string
          p_notes?: string
          p_start_date: string
          p_vehicle_id: string
        }
        Returns: string
      }
      create_lot: { Args: { p_name: string }; Returns: string }
      create_lot_booking: {
        Args: {
          p_customer_name?: string
          p_customer_phone?: string
          p_end_date: string
          p_lot_id: string
          p_notes?: string
          p_start_date: string
          p_vehicle_ids: string[]
        }
        Returns: string
      }
      create_owner_block: {
        Args: {
          p_end_date: string
          p_notes?: string
          p_start_date: string
          p_vehicle_id: string
        }
        Returns: string
      }
      get_owner_vehicle_lot_bookings: {
        Args: Record<PropertyKey, never>
        Returns: {
          booking_id: string
          cancelled_at: string | null
          created_at: string
          end_date: string
          lot_id: string | null
          lot_name: string | null
          make: string | null
          model: string | null
          registration_number: string
          start_date: string
          status: Database["public"]["Enums"]["booking_status"]
          vehicle_id: string
          vehicle_type: string
        }[]
      }
      get_vehicle_availability: {
        Args: { p_end_date: string; p_lot_id: string; p_start_date: string }
        Returns: {
          booking_end_inclusive: string
          booking_start: string
          reservation_status: Database["public"]["Enums"]["booking_status"]
          vehicle_id: string
        }[]
      }
      is_active_lot_member: { Args: { p_lot_id: string }; Returns: boolean }
      is_lot_manager: { Args: { p_lot_id: string }; Returns: boolean }
      is_vehicle_in_managed_lot: {
        Args: { p_vehicle_id: string }
        Returns: boolean
      }
      is_vehicle_owner: { Args: { p_vehicle_id: string }; Returns: boolean }
      reinstate_lot_member: {
        Args: { p_membership_id: string }
        Returns: undefined
      }
      remove_lot_member: {
        Args: { p_membership_id: string }
        Returns: undefined
      }
      request_to_join_lot: { Args: { p_lot_id: string }; Returns: string }
      review_lot_membership: {
        Args: { p_approve: boolean; p_membership_id: string }
        Returns: undefined
      }
      review_lot_vehicle: {
        Args: { p_approve: boolean; p_lot_vehicle_id: string }
        Returns: undefined
      }
      submit_vehicle_to_lot: {
        Args: { p_lot_id: string; p_vehicle_id: string }
        Returns: string
      }
    }
    Enums: {
      booking_source_type: "LOT" | "INDEPENDENT" | "OWNER_BLOCK"
      booking_status: "ACTIVE" | "CANCELLED"
      lot_member_role: "MANAGER" | "OWNER"
      lot_vehicle_status: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED"
      membership_status: "PENDING" | "ACTIVE" | "REJECTED" | "REMOVED"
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
      booking_source_type: ["LOT", "INDEPENDENT", "OWNER_BLOCK"],
      booking_status: ["ACTIVE", "CANCELLED"],
      lot_member_role: ["MANAGER", "OWNER"],
      lot_vehicle_status: ["PENDING", "APPROVED", "REJECTED", "REMOVED"],
      membership_status: ["PENDING", "ACTIVE", "REJECTED", "REMOVED"],
    },
  },
} as const
