import crypto from 'crypto';
import 'dotenv/config';
import mysql from 'mysql2/promise';
import { Appointment, Doctor, Patient, Admin } from '../types';

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'wellcare_hospital_db',
  waitForConnections: true,
  connectionLimit: 10,
});

export async function testConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

function parseJsonList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String);
  }
  if (typeof value !== 'string') {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return value.split(',').map(item => item.trim()).filter(Boolean);
  }
}

function normalizeDoctor(row: any): Doctor {
  return {
    doctor_id: row.doctor_id,
    doctor_name: row.doctor_name,
    specialization: row.specialization,
    available_days: parseJsonList(row.available_days),
    available_slots: parseJsonList(row.available_slots),
    photo_url: row.photo_url || undefined,
  };
}

function normalizeAppointment(row: any): Appointment {
  return {
    appointment_id: row.appointment_id,
    patient_id: row.patient_id,
    doctor_id: row.doctor_id,
    appointment_date: row.appointment_date instanceof Date
      ? row.appointment_date.toISOString().slice(0, 10)
      : String(row.appointment_date),
    appointment_time: row.appointment_time,
    status: row.status,
  };
}

export class MySQLStore {
  async getPatients(): Promise<Patient[]> {
    const [rows] = await pool.execute(
      `SELECT patient_id, full_name, email, phone, address_line1, address_line2, city, state, postal_code, country, created_at
       FROM patients
       ORDER BY created_at DESC`
    );
    return rows as Patient[];
  }

  async getPatientById(id: string): Promise<Patient | undefined> {
    const [rows] = await pool.execute(
      `SELECT patient_id, full_name, email, phone, address_line1, address_line2, city, state, postal_code, country, password_hash, created_at
       FROM patients WHERE patient_id = ? LIMIT 1`,
      [id]
    );
    return (rows as Patient[])[0];
  }

  async getPatientByEmail(email: string): Promise<Patient | undefined> {
    const [rows] = await pool.execute(
      `SELECT patient_id, full_name, email, phone, address_line1, address_line2, city, state, postal_code, country, password_hash, created_at
       FROM patients WHERE LOWER(email) = LOWER(?) LIMIT 1`,
      [email]
    );
    return (rows as Patient[])[0];
  }

  async registerPatient(
    fullName: string,
    email: string,
    phone: string,
    passwordPlain: string,
    address = {
      address_line1: '',
      address_line2: null as string | null,
      city: '',
      state: '',
      postal_code: '',
      country: 'India',
    },
  ): Promise<Patient> {
    const existing = await this.getPatientByEmail(email);
    if (existing) {
      throw new Error('A patient with this email already exists.');
    }

    const patient: Patient = {
      patient_id: `patient-${Date.now()}`,
      full_name: fullName,
      email,
      phone,
      password_hash: hashPassword(passwordPlain),
      created_at: '',
      ...address,
    };

    try {
      const [result] = await pool.execute(
        `
        INSERT INTO patients
          (patient_id, full_name, email, phone, password_hash, address_line1, address_line2, city, state, postal_code, country)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          patient.patient_id,
          patient.full_name,
          patient.email,
          patient.phone,
          patient.password_hash,
          patient.address_line1 || '',
          patient.address_line2 || null,
          patient.city || '',
          patient.state || '',
          patient.postal_code || '',
          patient.country || 'India',
        ],
      );

      if ((result as mysql.ResultSetHeader).affectedRows !== 1) {
        throw new Error('Failed to save patient record to the database.');
      }
    } catch (err: any) {
      if (err?.code === 'ER_BAD_FIELD_ERROR') {
        throw new Error(
          'Database schema is outdated. Run db/migrate-legacy-schema.sql in MySQL Workbench, then try again.',
        );
      }
      if (err?.code === 'ER_WRONG_VALUE' || err?.code === 'ER_TRUNCATED_WRONG_VALUE') {
        throw new Error('Could not save registration date. Please restart the server and try again.');
      }
      throw err;
    }

    const saved = await this.getPatientById(patient.patient_id);
    if (!saved) {
      throw new Error('Patient was saved but could not be read back from the database.');
    }

    return saved;
  }

  async getDoctors(): Promise<Doctor[]> {
    const [rows] = await pool.execute('SELECT * FROM doctors ORDER BY doctor_name');
    return (rows as any[]).map(normalizeDoctor);
  }

  async getDoctorById(id: string): Promise<Doctor | undefined> {
    const [rows] = await pool.execute('SELECT * FROM doctors WHERE doctor_id = ? LIMIT 1', [id]);
    const row = (rows as any[])[0];
    return row ? normalizeDoctor(row) : undefined;
  }

  async addDoctor(name: string, specialization: string, days: string[], slots: string[], photoUrl?: string): Promise<Doctor> {
    const doctor: Doctor = {
      doctor_id: `doc-${Date.now()}`,
      doctor_name: name,
      specialization,
      available_days: days,
      available_slots: slots,
      photo_url: photoUrl || 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400',
    };

    await pool.execute(
      `
      INSERT INTO doctors (doctor_id, doctor_name, specialization, available_days, available_slots, photo_url)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        doctor.doctor_id,
        doctor.doctor_name,
        doctor.specialization,
        JSON.stringify(doctor.available_days),
        JSON.stringify(doctor.available_slots),
        doctor.photo_url,
      ],
    );

    return doctor;
  }

  async editDoctor(doctor_id: string, name: string, specialization: string, days: string[], slots: string[], photoUrl?: string): Promise<Doctor> {
    const existing = await this.getDoctorById(doctor_id);
    if (!existing) {
      throw new Error('Doctor not found');
    }

    const updated: Doctor = {
      ...existing,
      doctor_name: name,
      specialization,
      available_days: days,
      available_slots: slots,
      photo_url: photoUrl || existing.photo_url,
    };

    await pool.execute(
      `
      UPDATE doctors
      SET doctor_name = ?, specialization = ?, available_days = ?, available_slots = ?, photo_url = ?
      WHERE doctor_id = ?
      `,
      [
        updated.doctor_name,
        updated.specialization,
        JSON.stringify(updated.available_days),
        JSON.stringify(updated.available_slots),
        updated.photo_url,
        doctor_id,
      ],
    );

    return updated;
  }

  async deleteDoctor(doctor_id: string): Promise<void> {
    const [result] = await pool.execute('DELETE FROM doctors WHERE doctor_id = ?', [doctor_id]);
    if ((result as mysql.ResultSetHeader).affectedRows === 0) {
      throw new Error('Doctor not found');
    }
  }

  async getAppointments(): Promise<Appointment[]> {
    const [rows] = await pool.execute('SELECT * FROM appointments ORDER BY appointment_date, appointment_time');
    return (rows as any[]).map(normalizeAppointment);
  }

  async bookAppointment(patient_id: string, doctor_id: string, date: string, time: string): Promise<Appointment> {
    const doctor = await this.getDoctorById(doctor_id);
    if (!doctor) {
      throw new Error('Doctor does not exist.');
    }

    const [doctorConflicts] = await pool.execute(
      `
      SELECT appointment_id FROM appointments
      WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status = 'Upcoming'
      LIMIT 1
      `,
      [doctor_id, date, time],
    );
    if ((doctorConflicts as any[]).length > 0) {
      throw new Error(`The selected doctor is already booked for ${time} on ${date}. Please select another time slot.`);
    }

    const [patientConflicts] = await pool.execute(
      `
      SELECT appointment_id FROM appointments
      WHERE patient_id = ? AND appointment_date = ? AND appointment_time = ? AND status = 'Upcoming'
      LIMIT 1
      `,
      [patient_id, date, time],
    );
    if ((patientConflicts as any[]).length > 0) {
      throw new Error(`You already have another appointment scheduled at ${time} on ${date}.`);
    }

    const appointment: Appointment = {
      appointment_id: `apt-${Date.now()}`,
      patient_id,
      doctor_id,
      appointment_date: date,
      appointment_time: time,
      status: 'Upcoming',
    };

    await pool.execute(
      `
      INSERT INTO appointments (appointment_id, patient_id, doctor_id, appointment_date, appointment_time, status)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        appointment.appointment_id,
        appointment.patient_id,
        appointment.doctor_id,
        appointment.appointment_date,
        appointment.appointment_time,
        appointment.status,
      ],
    );

    return appointment;
  }

  async cancelAppointment(appointment_id: string, user_id: string, isAdmin: boolean): Promise<Appointment> {
    const [rows] = await pool.execute('SELECT * FROM appointments WHERE appointment_id = ? LIMIT 1', [appointment_id]);
    const appointment = (rows as any[]).map(normalizeAppointment)[0];
    if (!appointment) {
      throw new Error('Appointment not found.');
    }
    if (!isAdmin && appointment.patient_id !== user_id) {
      throw new Error('Unauthorized to cancel this appointment.');
    }
    if (appointment.status !== 'Upcoming') {
      throw new Error(`Appointment cannot be cancelled as status is already '${appointment.status}'.`);
    }

    await pool.execute('UPDATE appointments SET status = ? WHERE appointment_id = ?', ['Cancelled', appointment_id]);
    return { ...appointment, status: 'Cancelled' };
  }

  async getAdminById(id: string): Promise<Admin | undefined> {
    const [rows] = await pool.execute('SELECT * FROM admins WHERE admin_id = ? LIMIT 1', [id]);
    return (rows as Admin[])[0];
  }

  async getAdminByUsername(username: string): Promise<Admin | undefined> {
    const [rows] = await pool.execute('SELECT * FROM admins WHERE LOWER(username) = LOWER(?) LIMIT 1', [username]);
    return (rows as Admin[])[0];
  }

  async loginAdmin(username: string, passwordPlain: string): Promise<Admin> {
    const admin = await this.getAdminByUsername(username);
    if (!admin || admin.password_hash !== hashPassword(passwordPlain)) {
      throw new Error('Invalid Admin username or password.');
    }
    return admin;
  }
}

export const db = new MySQLStore();
