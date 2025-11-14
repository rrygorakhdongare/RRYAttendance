
// Fix: Create types.ts to define shared types used across the application.
export interface UserProfile {
  id: string;
  created_at: string;
  name: string;
  email: string;
  role: 'admin' | 'employee';
  department: string;
  join_date: string;
}

export type Employee = UserProfile;

export type AttendanceStatus = 'Present' | 'Absent' | 'Leave';

export interface Attendance {
  id: string;
  employee_id: string;
  date: string;
  status: AttendanceStatus;
  check_in_time?: string | null;
  check_out_time?: string | null;
  check_in_location?: { latitude: number; longitude: number; } | null;
  check_out_location?: { latitude: number; longitude: number; } | null;
  check_in_photo_url?: string | null;
  check_out_photo_url?: string | null;
  created_at: string;
}

export type LeaveRequestStatus = 'Pending' | 'Approved' | 'Rejected';

export type LeaveType = 'Sick' | 'Vacation' | 'Personal' | 'Other';

export interface LeaveRequest {
  id: string;
  created_at: string;
  employee_id: string;
  start_date: string;
  end_date: string;
  leave_type: LeaveType;
  reason: string;
  status: LeaveRequestStatus;
  employees?: Employee; // For joining data
}
