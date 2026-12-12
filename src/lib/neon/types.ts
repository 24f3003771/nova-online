export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type PaymentStatus = 'pending' | 'approved' | 'rejected'
export type ParticipationType = 'individual' | 'team'
export type CategoryStatus = 'active' | 'inactive'
export type TeamStatus = 'active' | 'dissolved'
export type JoinRequestStatus = 'pending' | 'accepted' | 'rejected'

export interface Database {
  public: {
    Tables: {
      user_types: {
        Row: { id: string; name: string; description: string | null }
        Insert: { id?: string; name: string; description?: string | null }
        Update: { id?: string; name?: string; description?: string | null }
      }
      user_roles: {
        Row: { id: string; name: string; permissions_level: number }
        Insert: { id?: string; name: string; permissions_level: number }
        Update: { id?: string; name?: string; permissions_level?: number }
      }
      users: {
        Row: {
          id: string
          full_name: string
          email: string
          student_id: string | null
          phone: string | null
          course: string | null
          year: string | null
          type_id: string | null
          role_id: string | null
          payment_status: PaymentStatus
          created_at: string
        }
        Insert: {
          id: string
          full_name: string
          email: string
          student_id?: string | null
          phone?: string | null
          course?: string | null
          year?: string | null
          type_id?: string | null
          role_id?: string | null
          payment_status?: PaymentStatus
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          email?: string
          student_id?: string | null
          phone?: string | null
          course?: string | null
          year?: string | null
          type_id?: string | null
          role_id?: string | null
          payment_status?: PaymentStatus
        }
      }
      payment_submissions: {
        Row: {
          id: string
          user_id: string
          utr_number: string
          screenshot_url: string | null
          status: PaymentStatus
          admin_note: string | null
          reviewed_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          utr_number: string
          screenshot_url?: string | null
          status?: PaymentStatus
          admin_note?: string | null
          reviewed_by?: string | null
          created_at?: string
        }
        Update: {
          status?: PaymentStatus
          admin_note?: string | null
          reviewed_by?: string | null
        }
      }
      categories: {
        Row: {
          id: string
          title: string
          status: CategoryStatus
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          status?: CategoryStatus
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          status?: CategoryStatus
          updated_at?: string
        }
      }
      events: {
        Row: {
          id: string
          title: string
          description: string | null
          banner_url: string | null
          category_id: string | null
          participation_type: ParticipationType
          team_size_min: number | null
          team_size_max: number | null
          rulebook_url: string | null
          organizer_name: string | null
          organizer_contact: string | null
          group_join_link: string | null
          venue: string | null
          event_date: string | null
          start_time: string | null
          end_time: string | null
          deadline: string | null
          is_active: boolean
          is_submission_based: boolean
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          banner_url?: string | null
          category_id?: string | null
          participation_type?: ParticipationType
          team_size_min?: number | null
          team_size_max?: number | null
          rulebook_url?: string | null
          organizer_name?: string | null
          organizer_contact?: string | null
          group_join_link?: string | null
          venue?: string | null
          event_date?: string | null
          start_time?: string | null
          end_time?: string | null
          deadline?: string | null
          is_active?: boolean
          is_submission_based?: boolean
          created_by?: string | null
          created_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          banner_url?: string | null
          category_id?: string | null
          participation_type?: ParticipationType
          team_size_min?: number | null
          team_size_max?: number | null
          rulebook_url?: string | null
          organizer_name?: string | null
          organizer_contact?: string | null
          group_join_link?: string | null
          venue?: string | null
          event_date?: string | null
          start_time?: string | null
          end_time?: string | null
          deadline?: string | null
          is_active?: boolean
          is_submission_based?: boolean
        }
      }
      teams: {
        Row: {
          id: string
          event_id: string
          name: string
          join_code: string
          leader_id: string
          is_open: boolean
          status: TeamStatus
          created_at: string
        }
        Insert: {
          id?: string
          event_id: string
          name: string
          join_code?: string
          leader_id: string
          is_open?: boolean
          status?: TeamStatus
          created_at?: string
        }
        Update: {
          name?: string
          is_open?: boolean
          status?: TeamStatus
        }
      }
      team_members: {
        Row: {
          id: string
          team_id: string
          user_id: string
          joined_at: string
        }
        Insert: {
          id?: string
          team_id: string
          user_id: string
          joined_at?: string
        }
        Update: { id?: string }
      }
      team_join_requests: {
        Row: {
          id: string
          team_id: string
          user_id: string
          status: JoinRequestStatus
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          team_id: string
          user_id: string
          status?: JoinRequestStatus
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: JoinRequestStatus
          updated_at?: string
        }
      }
      registrations: {
        Row: {
          id: string
          user_id: string
          event_id: string
          team_id: string | null
          submission_link: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          event_id: string
          team_id?: string | null
          submission_link?: string | null
          created_at?: string
        }
        Update: { id?: string; submission_link?: string | null }
      }
      announcements: {
        Row: {
          id: string
          title: string
          body: string
          target_audience: string | null
          image_url: string | null
          posted_by: string
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          body: string
          target_audience?: string | null
          image_url?: string | null
          posted_by: string
          created_at?: string
        }
        Update: {
          title?: string
          body?: string
          target_audience?: string | null
          image_url?: string | null
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// Convenience type helpers
export type UserRow = Database['public']['Tables']['users']['Row']
export type CategoryRow = Database['public']['Tables']['categories']['Row']
export type EventRow = Database['public']['Tables']['events']['Row']
export type TeamRow = Database['public']['Tables']['teams']['Row']
export type TeamMemberRow = Database['public']['Tables']['team_members']['Row']
export type TeamJoinRequestRow = Database['public']['Tables']['team_join_requests']['Row']
export type RegistrationRow = Database['public']['Tables']['registrations']['Row']
export type PaymentSubmissionRow = Database['public']['Tables']['payment_submissions']['Row']
export type AnnouncementRow = Database['public']['Tables']['announcements']['Row']
export type UserTypeRow = Database['public']['Tables']['user_types']['Row']
export type UserRoleRow = Database['public']['Tables']['user_roles']['Row']
