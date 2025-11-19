export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          first_name: string
          last_name: string
          role: 'ADMIN' | 'EMPLOYEE'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          first_name: string
          last_name: string
          role?: 'ADMIN' | 'EMPLOYEE'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          first_name?: string
          last_name?: string
          role?: 'ADMIN' | 'EMPLOYEE'
          created_at?: string
          updated_at?: string
        }
      }
      locations: {
        Row: {
          id: string
          name: string
          address: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          address: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          address?: string
          created_at?: string
          updated_at?: string
        }
      }
      shifts: {
        Row: {
          id: string
          date: string
          start_time: string
          end_time: string
          notes: string | null
          employee_id: string
          location_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          date: string
          start_time: string
          end_time: string
          notes?: string | null
          employee_id: string
          location_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          date?: string
          start_time?: string
          end_time?: string
          notes?: string | null
          employee_id?: string
          location_id?: string
          created_at?: string
          updated_at?: string
        }
      }
      time_off_requests: {
        Row: {
          id: string
          employee_id: string
          type: 'VACATION' | 'SICK' | 'PERSONAL'
          status: 'PENDING' | 'APPROVED' | 'REJECTED'
          start_date: string
          end_date: string
          reason: string | null
          admin_notes: string | null
          reviewed_by: string | null
          reviewed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          employee_id: string
          type: 'VACATION' | 'SICK' | 'PERSONAL'
          status?: 'PENDING' | 'APPROVED' | 'REJECTED'
          start_date: string
          end_date: string
          reason?: string | null
          admin_notes?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          employee_id?: string
          type?: 'VACATION' | 'SICK' | 'PERSONAL'
          status?: 'PENDING' | 'APPROVED' | 'REJECTED'
          start_date?: string
          end_date?: string
          reason?: string | null
          admin_notes?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Location = Database['public']['Tables']['locations']['Row']
export type Shift = Database['public']['Tables']['shifts']['Row']
export type TimeOffRequest = Database['public']['Tables']['time_off_requests']['Row']

export type ShiftWithDetails = Shift & {
  employee: Profile
  location: Location
}

export type TimeOffRequestWithEmployee = TimeOffRequest & {
  employee: Profile
  reviewer?: Profile | null
}

export type NotificationType =
  | 'SHIFT_ASSIGNED'
  | 'SHIFT_REMINDER'
  | 'SHIFT_CHANGED'
  | 'SHIFT_CANCELLED'
  | 'EMPLOYEE_SICK'
  | 'SHIFT_UNASSIGNED'
  | 'TIME_OFF_APPROVED'
  | 'TIME_OFF_REJECTED'
  | 'TIME_OFF_REQUESTED'
  | 'SYSTEM'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  read: boolean
  action_url: string | null
  metadata: Record<string, any>
  created_at: string
}

export interface NotificationSettings {
  id: string
  user_id: string
  email_enabled: boolean
  email_shift_assigned: boolean
  email_shift_reminder: boolean
  email_shift_changed: boolean
  in_app_enabled: boolean
  updated_at: string
}
