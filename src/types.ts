export interface Patient {
  patient_id: string; // matches uuid or generated email
  full_name: string;
  email: string;
  phone: string;
  password_hash: string;
  created_at: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
}

export interface Doctor {
  doctor_id: string;
  doctor_name: string;
  specialization: string;
  available_days: string[]; // e.g., ["Monday", "Wednesday", "Friday"]
  available_slots: string[]; // e.g., ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM"]
  photo_url?: string;
}

export interface Appointment {
  appointment_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string; // YYYY-MM-DD
  appointment_time: string; // HH:MM AM/PM
  status: 'Upcoming' | 'Completed' | 'Cancelled';
}

export interface Admin {
  admin_id: string;
  username: string;
  password_hash: string;
  email?: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
}

// Frontend DTOs / App state
export interface UserSession {
  type: 'patient' | 'admin';
  id: string;
  nameOrUsername: string;
  email?: string;
}
