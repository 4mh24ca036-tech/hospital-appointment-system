export interface Doctor {
  doctor_id: string;
  doctor_name: string;
  specialization: string;
  available_days: string[];
  available_slots: string[];
  photo_url?: string;
}

export interface Appointment {
  appointment_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  status: 'Upcoming' | 'Completed' | 'Cancelled';
  doctor_name?: string;
  specialization?: string;
  patient_name?: string;
}

export interface UserSession {
  type: 'patient';
  id: string;
  nameOrUsername: string;
  email?: string;
}

export interface AuthResponse {
  message: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    type: string;
  };
}
