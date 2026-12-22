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
      accommodation_secrets: {
        Row: {
          company_id: string
          created_at: string
          ical_url: string | null
          lock_code: string | null
          service_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          ical_url?: string | null
          lock_code?: string | null
          service_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          ical_url?: string | null
          lock_code?: string | null
          service_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_secrets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accommodation_secrets_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: true
            referencedRelation: "service"
            referencedColumns: ["id"]
          },
        ]
      }
      app_config: {
        Row: {
          app_name: string
          created_at: string
          id: string
          super_admin_emails: string[]
          system_settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app_name?: string
          created_at?: string
          id?: string
          super_admin_emails?: string[]
          system_settings?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          app_name?: string
          created_at?: string
          id?: string
          super_admin_emails?: string[]
          system_settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      appointment: {
        Row: {
          arrival_time: string | null
          check_in: string | null
          check_out: string | null
          checkin_completed_at: string | null
          checkin_dados: NonNullable<Json>
          checkin_token: string
          company_id: string
          completed_at: string | null
          created_at: string
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          guest_document: string | null
          guests: number | null
          id: string
          is_block: boolean
          nights: number | null
          notes: string | null
          price: number | null
          professional_id: string | null
          professional_name: string | null
          scheduled_at: string
          service_id: string
          service_name: string | null
          source: Database["public"]["Enums"]["appointment_source"]
          status: Database["public"]["Enums"]["appointment_status"]
          updated_at: string
          vehicle_declined: boolean
          vehicle_plate: string | null
        }
        ComputedFields: never
        Insert: {
          arrival_time?: string | null
          check_in?: string | null
          check_out?: string | null
          checkin_completed_at?: string | null
          checkin_dados?: NonNullable<Json>
          checkin_token?: string
          company_id: string
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          guest_document?: string | null
          guests?: number | null
          id?: string
          is_block?: boolean
          nights?: number | null
          notes?: string | null
          price?: number | null
          professional_id?: string | null
          professional_name?: string | null
          scheduled_at?: string
          service_id: string
          service_name?: string | null
          source?: Database["public"]["Enums"]["appointment_source"]
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
          vehicle_declined?: boolean
          vehicle_plate?: string | null
        }
        Update: {
          arrival_time?: string | null
          check_in?: string | null
          check_out?: string | null
          checkin_completed_at?: string | null
          checkin_dados?: NonNullable<Json>
          checkin_token?: string
          company_id?: string
          completed_at?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          guest_document?: string | null
          guests?: number | null
          id?: string
          is_block?: boolean
          nights?: number | null
          notes?: string | null
          price?: number | null
          professional_id?: string | null
          professional_name?: string | null
          scheduled_at?: string
          service_id?: string
          service_name?: string | null
          source?: Database["public"]["Enums"]["appointment_source"]
          status?: Database["public"]["Enums"]["appointment_status"]
          updated_at?: string
          vehicle_declined?: boolean
          vehicle_plate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointment_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_message: {
        Row: {
          appointment_id: string
          company_id: string
          content: string
          created_at: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          company_id: string
          content: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          appointment_id?: string
          company_id?: string
          content?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_message_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_message_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
        ]
      }
      company: {
        Row: {
          business_hours: Json | null
          ciclo: Database["public"]["Enums"]["ciclo_type"]
          cnpj: string | null
          created_at: string
          created_by: string | null
          email_contato: string | null
          endereco: Json | null
          id: string
          landing: NonNullable<Json>
          logo_url: string | null
          name: string
          nome_fantasia: string | null
          onboarding_concluido: boolean
          onboarding_step: number
          pix_holder: string | null
          pix_key: string | null
          plano: Database["public"]["Enums"]["plano_type"]
          primary_color: string | null
          proximo_vencimento: string | null
          razao_social: string | null
          slug: string | null
          status_cobranca: Database["public"]["Enums"]["status_cobranca"]
          telefone_comercial: string | null
          trial_ate: string | null
          ultimo_acesso_at: string | null
          updated_at: string
          valor_mensal: number
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          business_hours?: Json | null
          ciclo?: Database["public"]["Enums"]["ciclo_type"]
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          email_contato?: string | null
          endereco?: Json | null
          id?: string
          landing?: NonNullable<Json>
          logo_url?: string | null
          name: string
          nome_fantasia?: string | null
          onboarding_concluido?: boolean
          onboarding_step?: number
          pix_holder?: string | null
          pix_key?: string | null
          plano?: Database["public"]["Enums"]["plano_type"]
          primary_color?: string | null
          proximo_vencimento?: string | null
          razao_social?: string | null
          slug?: string | null
          status_cobranca?: Database["public"]["Enums"]["status_cobranca"]
          telefone_comercial?: string | null
          trial_ate?: string | null
          ultimo_acesso_at?: string | null
          updated_at?: string
          valor_mensal?: number
          whatsapp?: string | null
        }
        Update: {
          business_hours?: Json | null
          ciclo?: Database["public"]["Enums"]["ciclo_type"]
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          email_contato?: string | null
          endereco?: Json | null
          id?: string
          landing?: NonNullable<Json>
          logo_url?: string | null
          name?: string
          nome_fantasia?: string | null
          onboarding_concluido?: boolean
          onboarding_step?: number
          pix_holder?: string | null
          pix_key?: string | null
          plano?: Database["public"]["Enums"]["plano_type"]
          primary_color?: string | null
          proximo_vencimento?: string | null
          razao_social?: string | null
          slug?: string | null
          status_cobranca?: Database["public"]["Enums"]["status_cobranca"]
          telefone_comercial?: string | null
          trial_ate?: string | null
          ultimo_acesso_at?: string | null
          updated_at?: string
          valor_mensal?: number
          whatsapp?: string | null
        }
        Relationships: []
      }
      company_user: {
        Row: {
          ativo: boolean
          company_id: string
          convite_aceito: boolean
          convite_token: string | null
          created_at: string
          email: string
          forcar_troca_senha: boolean
          id: string
          nome: string | null
          role: Database["public"]["Enums"]["tenant_role"]
          ultimo_login: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          company_id: string
          convite_aceito?: boolean
          convite_token?: string | null
          created_at?: string
          email: string
          forcar_troca_senha?: boolean
          id?: string
          nome?: string | null
          role?: Database["public"]["Enums"]["tenant_role"]
          ultimo_login?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          ativo?: boolean
          company_id?: string
          convite_aceito?: boolean
          convite_token?: string | null
          created_at?: string
          email?: string
          forcar_troca_senha?: boolean
          id?: string
          nome?: string | null
          role?: Database["public"]["Enums"]["tenant_role"]
          ultimo_login?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_user_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
        ]
      }
      customer: {
        Row: {
          company_id: string
          created_at: string
          document: string | null
          email: string | null
          id: string
          last_appointment_at: string | null
          name: string
          notes: string | null
          phone: string
          status: Database["public"]["Enums"]["customer_status"]
          tags: string[] | null
          total_appointments: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          last_appointment_at?: string | null
          name: string
          notes?: string | null
          phone: string
          status?: Database["public"]["Enums"]["customer_status"]
          tags?: string[] | null
          total_appointments?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          last_appointment_at?: string | null
          name?: string
          notes?: string | null
          phone?: string
          status?: Database["public"]["Enums"]["customer_status"]
          tags?: string[] | null
          total_appointments?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_entry: {
        Row: {
          amount: number
          category: string | null
          company_id: string
          created_at: string
          date: string
          description: string | null
          id: string
          reference_appointment_id: string | null
          status: Database["public"]["Enums"]["financial_status"]
          type: Database["public"]["Enums"]["financial_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          company_id: string
          created_at?: string
          date: string
          description?: string | null
          id?: string
          reference_appointment_id?: string | null
          status?: Database["public"]["Enums"]["financial_status"]
          type: Database["public"]["Enums"]["financial_type"]
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string | null
          company_id?: string
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          reference_appointment_id?: string | null
          status?: Database["public"]["Enums"]["financial_status"]
          type?: Database["public"]["Enums"]["financial_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_entry_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_entry_reference_appointment_id_fkey"
            columns: ["reference_appointment_id"]
            isOneToOne: false
            referencedRelation: "appointment"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_simulated: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          due_date: string
          id: string
          paid_at: string | null
          reference_month: string
          status: Database["public"]["Enums"]["invoice_status"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          due_date: string
          id?: string
          paid_at?: string | null
          reference_month: string
          status?: Database["public"]["Enums"]["invoice_status"]
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          due_date?: string
          id?: string
          paid_at?: string | null
          reference_month?: string
          status?: Database["public"]["Enums"]["invoice_status"]
        }
        Relationships: [
          {
            foreignKeyName: "invoice_simulated_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
        ]
      }
      professional: {
        Row: {
          active: boolean
          commission_type: string | null
          commission_value: number | null
          company_id: string
          created_at: string
          id: string
          name: string
          photo_url: string | null
          specialty: string | null
          updated_at: string
          work_schedule: Json | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          commission_type?: string | null
          commission_value?: number | null
          company_id: string
          created_at?: string
          id?: string
          name: string
          photo_url?: string | null
          specialty?: string | null
          updated_at?: string
          work_schedule?: Json | null
        }
        Update: {
          active?: boolean
          commission_type?: string | null
          commission_value?: number | null
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          photo_url?: string | null
          specialty?: string | null
          updated_at?: string
          work_schedule?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "professional_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_service: {
        Row: {
          commission_type: string | null
          commission_value: number | null
          professional_id: string
          service_id: string
        }
        ComputedFields: never
        Insert: {
          commission_type?: string | null
          commission_value?: number | null
          professional_id: string
          service_id: string
        }
        Update: {
          commission_type?: string | null
          commission_value?: number | null
          professional_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_service_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_service_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "service"
            referencedColumns: ["id"]
          },
        ]
      }
      service: {
        Row: {
          active: boolean
          amenities: string[]
          capacity: number
          category_id: string | null
          company_id: string
          created_at: string
          description: string | null
          duration_minutes: number
          featured: boolean
          id: string
          name: string
          photos: string[]
          price: number
          room_type: string | null
          rules: string | null
          updated_at: string
          weekend_price: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amenities?: string[]
          capacity?: number
          category_id?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          duration_minutes?: number
          featured?: boolean
          id?: string
          name: string
          photos?: string[]
          price?: number
          room_type?: string | null
          rules?: string | null
          updated_at?: string
          weekend_price?: number | null
        }
        Update: {
          active?: boolean
          amenities?: string[]
          capacity?: number
          category_id?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number
          featured?: boolean
          id?: string
          name?: string
          photos?: string[]
          price?: number
          room_type?: string | null
          rules?: string | null
          updated_at?: string
          weekend_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "service_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
        ]
      }
      service_category: {
        Row: {
          active: boolean
          company_id: string
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company_id: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_category_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_super_admin_if_empty: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      create_public_reservation: {
        Args: {
          _check_in: string
          _check_out: string
          _document?: string
          _email?: string
          _guests: number
          _name: string
          _phone: string
          _service_id: string
          _slug: string
        }
        Returns: Json
      }
      current_company_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_checkin_by_token: { Args: { _token: string }; Returns: Json }
      has_company_access: { Args: { _company_id: string }; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      public_booked_ranges: {
        Args: { _slug: string }
        Returns: {
          check_in: string
          check_out: string
          service_id: string
        }[]
      }
      quote_stay: {
        Args: { _check_in: string; _check_out: string; _service_id: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "super_admin"
      appointment_source: "interno" | "online" | "demo"
      appointment_status:
        | "agendado"
        | "confirmado"
        | "em_andamento"
        | "concluido"
        | "cancelado"
        | "nao_compareceu"
        | "em_atendimento"
        | "faltou"
        | "pendente"
        | "confirmada"
        | "checkin_concluido"
        | "cancelada"
      ciclo_type: "mensal" | "anual"
      commission_type: "percent" | "fixed"
      customer_status: "active" | "inactive" | "vip"
      financial_status: "confirmado" | "pendente" | "cancelado"
      financial_type: "entrada" | "saida"
      invoice_status: "pago" | "pendente" | "vencido" | "cancelado"
      plano_type: "starter" | "pro" | "premium"
      status_cobranca:
        | "trial"
        | "ativo"
        | "inadimplente"
        | "suspenso"
        | "cancelado"
      tenant_role: "owner" | "admin" | "recepcao" | "barbeiro" | "financeiro"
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
      app_role: ["super_admin"],
      appointment_source: ["interno", "online", "demo"],
      appointment_status: [
        "agendado",
        "confirmado",
        "em_andamento",
        "concluido",
        "cancelado",
        "nao_compareceu",
        "em_atendimento",
        "faltou",
        "pendente",
        "confirmada",
        "checkin_concluido",
        "cancelada",
      ],
      ciclo_type: ["mensal", "anual"],
      commission_type: ["percent", "fixed"],
      customer_status: ["active", "inactive", "vip"],
      financial_status: ["confirmado", "pendente", "cancelado"],
      financial_type: ["entrada", "saida"],
      invoice_status: ["pago", "pendente", "vencido", "cancelado"],
      plano_type: ["starter", "pro", "premium"],
      status_cobranca: [
        "trial",
        "ativo",
        "inadimplente",
        "suspenso",
        "cancelado",
      ],
      tenant_role: ["owner", "admin", "recepcao", "barbeiro", "financeiro"],
    },
  },
} as const
