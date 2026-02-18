// ============================================================
// OpenProperty: Database TypeScript Types
// Generated from Supabase schema - do not edit manually
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// ============================================================
// ENUMS
// ============================================================

export type UserRole = 'admin' | 'landlord' | 'tenant'
export type UnitStatus = 'vacant' | 'occupied' | 'maintenance'
export type LeaseStatus = 'active' | 'pending' | 'ended'
export type TicketPriority = 'low' | 'medium' | 'high' | 'emergency'
// Phase 4 extended categories (migration 003 adds appliance, structural, pest)
export type TicketCategory =
  | 'plumbing'
  | 'electrical'
  | 'hvac'
  | 'appliance'
  | 'structural'
  | 'pest'
  | 'other'
export type TicketStatus = 'open' | 'in_progress' | 'resolved'
export type PaymentStatus = 'paid' | 'failed' | 'pending'

// ============================================================
// DATABASE TYPES (Supabase format)
// ============================================================

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          role: UserRole
          full_name: string | null
          email: string | null
          stripe_account_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          role?: UserRole
          full_name?: string | null
          email?: string | null
          stripe_account_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          role?: UserRole
          full_name?: string | null
          email?: string | null
          stripe_account_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      properties: {
        Row: {
          id: string
          owner_id: string
          name: string
          address: string
          image_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          name: string
          address: string
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          name?: string
          address?: string
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'properties_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      units: {
        Row: {
          id: string
          property_id: string
          unit_number: string
          bedrooms: number
          bathrooms: number
          sq_ft: number
          status: UnitStatus
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          property_id: string
          unit_number: string
          bedrooms?: number
          bathrooms?: number
          sq_ft?: number
          status?: UnitStatus
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          property_id?: string
          unit_number?: string
          bedrooms?: number
          bathrooms?: number
          sq_ft?: number
          status?: UnitStatus
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'units_property_id_fkey'
            columns: ['property_id']
            isOneToOne: false
            referencedRelation: 'properties'
            referencedColumns: ['id']
          }
        ]
      }
      leases: {
        Row: {
          id: string
          unit_id: string
          tenant_id: string
          start_date: string
          end_date: string
          rent_amount: number
          status: LeaseStatus
          document_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          unit_id: string
          tenant_id: string
          start_date: string
          end_date: string
          rent_amount: number
          status?: LeaseStatus
          document_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          unit_id?: string
          tenant_id?: string
          start_date?: string
          end_date?: string
          rent_amount?: number
          status?: LeaseStatus
          document_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'leases_unit_id_fkey'
            columns: ['unit_id']
            isOneToOne: false
            referencedRelation: 'units'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'leases_tenant_id_fkey'
            columns: ['tenant_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      maintenance_tickets: {
        Row: {
          id: string
          unit_id: string
          tenant_id: string
          title: string
          description: string
          priority: TicketPriority
          category: TicketCategory
          status: TicketStatus
          summary: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          unit_id: string
          tenant_id: string
          title: string
          description: string
          priority?: TicketPriority
          category?: TicketCategory
          status?: TicketStatus
          summary?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          unit_id?: string
          tenant_id?: string
          title?: string
          description?: string
          priority?: TicketPriority
          category?: TicketCategory
          status?: TicketStatus
          summary?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'maintenance_tickets_unit_id_fkey'
            columns: ['unit_id']
            isOneToOne: false
            referencedRelation: 'units'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'maintenance_tickets_tenant_id_fkey'
            columns: ['tenant_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      payments: {
        Row: {
          id: string
          lease_id: string
          amount: number
          stripe_payment_intent_id: string | null
          status: PaymentStatus
          due_date: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          lease_id: string
          amount: number
          stripe_payment_intent_id?: string | null
          status?: PaymentStatus
          due_date: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          lease_id?: string
          amount?: number
          stripe_payment_intent_id?: string | null
          status?: PaymentStatus
          due_date?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payments_lease_id_fkey'
            columns: ['lease_id']
            isOneToOne: false
            referencedRelation: 'leases'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: Record<string, never>
    Functions: {
      get_current_user_role: {
        Args: Record<string, never>
        Returns: UserRole
      }
    }
    Enums: {
      user_role: UserRole
      unit_status: UnitStatus
      lease_status: LeaseStatus
      ticket_priority: TicketPriority
      ticket_category: TicketCategory
      ticket_status: TicketStatus
      payment_status: PaymentStatus
    }
    CompositeTypes: Record<string, never>
  }
}

// ============================================================
// CONVENIENT ROW TYPE ALIASES
// ============================================================

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Property = Database['public']['Tables']['properties']['Row']
export type Unit = Database['public']['Tables']['units']['Row']
export type Lease = Database['public']['Tables']['leases']['Row']
export type MaintenanceTicket = Database['public']['Tables']['maintenance_tickets']['Row']
export type Payment = Database['public']['Tables']['payments']['Row']

// Insert types
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type PropertyInsert = Database['public']['Tables']['properties']['Insert']
export type UnitInsert = Database['public']['Tables']['units']['Insert']
export type LeaseInsert = Database['public']['Tables']['leases']['Insert']
export type MaintenanceTicketInsert = Database['public']['Tables']['maintenance_tickets']['Insert']
export type PaymentInsert = Database['public']['Tables']['payments']['Insert']

// Update types
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
export type PropertyUpdate = Database['public']['Tables']['properties']['Update']
export type UnitUpdate = Database['public']['Tables']['units']['Update']
export type LeaseUpdate = Database['public']['Tables']['leases']['Update']
export type MaintenanceTicketUpdate = Database['public']['Tables']['maintenance_tickets']['Update']
export type PaymentUpdate = Database['public']['Tables']['payments']['Update']

// ============================================================
// JOINED / EXTENDED TYPES (for complex queries)
// ============================================================

export type PropertyWithUnits = Property & {
  units: Unit[]
}

export type UnitWithProperty = Unit & {
  property: Property
}

export type LeaseWithDetails = Lease & {
  unit: UnitWithProperty
  tenant: Profile
}

export type MaintenanceTicketWithDetails = MaintenanceTicket & {
  unit: UnitWithProperty
  tenant: Profile
}
