import { getApiBaseUrl } from './baseUrl';
import type { Appointment, AuthResponse, Doctor } from '../types';

const SERVER_UNAVAILABLE =
  'Cannot reach the server. On your phone: open Server Connection, enter your PC IP (http://192.168.x.x:3000), tap Test. Also run "npm run dev" on your PC.';

async function parseJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new Error(SERVER_UNAVAILABLE);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    const base = getApiBaseUrl();
    if (!base) {
      throw new Error('Set your PC server address on the login screen (e.g. http://192.168.1.5:3000).');
    }
    response = await fetch(`${base}${path}`, { ...options, headers });
  } catch {
    throw new Error(SERVER_UNAVAILABLE);
  }

  const data = await parseJson<{ error?: string } & T>(response);
  if (!response.ok) {
    throw new Error(data.error || 'Request failed.');
  }
  return data;
}

export const api = {
  health: () => request<{ status: string; database: string }>('/api/health'),

  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (fullName: string, email: string, phone: string, password: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, phone, password }),
    }),

  getDoctors: () => request<Doctor[]>('/api/doctors'),

  getAppointments: (token: string) =>
    request<Appointment[]>('/api/appointments', {}, token),

  bookAppointment: (token: string, doctor_id: string, date: string, time: string) =>
    request<{ message: string; appointment: Appointment }>(
      '/api/appointments',
      {
        method: 'POST',
        body: JSON.stringify({ doctor_id, date, time }),
      },
      token,
    ),

  cancelAppointment: (token: string, appointmentId: string) =>
    request<{ message: string; appointment: Appointment }>(
      `/api/appointments/${appointmentId}/cancel`,
      { method: 'POST', body: JSON.stringify({}) },
      token,
    ),
};
