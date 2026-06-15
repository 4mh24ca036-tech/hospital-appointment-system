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
  specialty_id?: number;
  qualification?: string;
  experience_years?: number;
  consultation_fee?: number;
  available_days: string[]; // e.g., ["Monday", "Wednesday", "Friday"]
  available_slots: string[]; // e.g., ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM"]
  photo_url?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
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

// New Feature Types
export interface Specialty {
  specialty_id: number;
  specialty_name: string;
  description: string | null;
}

export interface Symptom {
  symptom_id: number;
  symptom_name: string;
}

export interface SymptomSpecialtyMapping {
  mapping_id: number;
  symptom_id: number;
  specialty_id: number;
}

export interface MedicineReminder {
  reminder_id: number;
  patient_id: string;
  medicine_name: string;
  dosage: string;
  reminder_time: string;
  start_date: string;
  end_date: string | null;
  email_enabled: boolean;
  is_taken: boolean;
  taken_at: string | null;
  notification_sent: boolean;
  last_notification_sent: string | null;
  created_at: string;
}

export interface DoctorRecommendationRequest {
  symptoms: string[];
}

export interface DoctorRecommendationResponse {
  recommendedSpecialty: string;
  recommendedDoctors: Doctor[];
}

export interface ChatRequest {
  message: string;
}

export interface ChatResponse {
  reply: string;
}

export interface Notification {
  id: string;
  patient_id: string;
  type: 'medicine' | 'appointment' | 'general' | 'test';
  title: string;
  message: string;
  created_time: string;
  is_read: boolean;
  data?: any;
}
