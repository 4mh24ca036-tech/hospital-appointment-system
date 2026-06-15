import crypto from 'crypto';
import 'dotenv/config';
import mysql from 'mysql2/promise';
import { Appointment, Doctor, Patient, Admin, Specialty, Symptom, SymptomSpecialtyMapping, MedicineReminder } from '../types';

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

  // ============================================================
  // SPECIALTY OPERATIONS
  // ============================================================
  async getSpecialties(): Promise<Specialty[]> {
    const [rows] = await pool.execute('SELECT * FROM specialties ORDER BY specialty_name');
    return rows as Specialty[];
  }

  async getSpecialtyById(id: number): Promise<Specialty | undefined> {
    const [rows] = await pool.execute('SELECT * FROM specialties WHERE specialty_id = ? LIMIT 1', [id]);
    return (rows as Specialty[])[0];
  }

  async getSpecialtyByName(name: string): Promise<Specialty | undefined> {
    const [rows] = await pool.execute('SELECT * FROM specialties WHERE specialty_name = ? LIMIT 1', [name]);
    return (rows as Specialty[])[0];
  }

  // ============================================================
  // SYMPTOM OPERATIONS
  // ============================================================
  async getSymptoms(): Promise<Symptom[]> {
    const [rows] = await pool.execute('SELECT * FROM symptoms ORDER BY symptom_name');
    return rows as Symptom[];
  }

  async getSymptomById(id: number): Promise<Symptom | undefined> {
    const [rows] = await pool.execute('SELECT * FROM symptoms WHERE symptom_id = ? LIMIT 1', [id]);
    return (rows as Symptom[])[0];
  }

  async getSymptomByName(name: string): Promise<Symptom | undefined> {
    const [rows] = await pool.execute('SELECT * FROM symptoms WHERE symptom_name = ? LIMIT 1', [name]);
    return (rows as Symptom[])[0];
  }

  // ============================================================
  // SYMPTOM-SPECIALTY MAPPING OPERATIONS
  // ============================================================
  async getSpecialtiesBySymptoms(symptomNames: string[]): Promise<Specialty[]> {
    if (symptomNames.length === 0) return [];
    
    const placeholders = symptomNames.map(() => '?').join(',');
    const [rows] = await pool.execute(
      `SELECT DISTINCT s.* FROM specialties s
       INNER JOIN symptom_specialty_mapping m ON s.specialty_id = m.specialty_id
       INNER JOIN symptoms sy ON m.symptom_id = sy.symptom_id
       WHERE sy.symptom_name IN (${placeholders})`,
      symptomNames
    );
    return rows as Specialty[];
  }

  async getSymptomsBySpecialty(specialtyId: number): Promise<Symptom[]> {
    const [rows] = await pool.execute(
      `SELECT s.* FROM symptoms s
       INNER JOIN symptom_specialty_mapping m ON s.symptom_id = m.symptom_id
       WHERE m.specialty_id = ?`,
      [specialtyId]
    );
    return rows as Symptom[];
  }

  // ============================================================
  // DOCTOR RECOMMENDATION
  // ============================================================
  async recommendDoctorsBySymptoms(symptomNames: string[]): Promise<{ recommendedSpecialty: string; recommendedDoctors: Doctor[]; matchedSymptoms: string[]; ranking: Record<string, number> }> {
    const startTime = Date.now();
    
    console.log('[DB] === RECOMMENDATION DATABASE QUERY START ===');
    console.log('[DB] Query start time:', new Date(startTime).toISOString());
    console.log('[DB] Input symptoms:', symptomNames);
    console.log('[DB] Symptoms count:', symptomNames.length);
    
    // Validate input
    if (!symptomNames || symptomNames.length === 0) {
      console.error('[DB] === RECOMMENDATION DATABASE VALIDATION ERROR ===');
      console.error('[DB] Error: No symptoms provided');
      throw new Error('No symptoms provided for recommendation');
    }

    // Get matching specialties based on symptoms
    console.log('[DB] Executing specialty matching query');
    const specialtiesStartTime = Date.now();
    const matchingSpecialties = await this.getSpecialtiesBySymptoms(symptomNames);
    const specialtiesExecutionTime = Date.now() - specialtiesStartTime;
    
    console.log('[DB] Specialty matching query completed in', specialtiesExecutionTime, 'ms');
    console.log('[DB] Matched specialties:', matchingSpecialties.map(s => s.specialty_name));
    console.log('[DB] Matched specialty IDs:', matchingSpecialties.map(s => s.specialty_id));
    
    if (matchingSpecialties.length === 0) {
      console.warn('[DB] === NO SPECIALTIES MATCHED ===');
      console.warn('[DB] Defaulting to General Medicine');
      const generalDoctorsStartTime = Date.now();
      const generalDoctors = await this.getDoctorsBySpecialtyName('General Medicine');
      const generalDoctorsExecutionTime = Date.now() - generalDoctorsStartTime;
      
      console.log('[DB] General Medicine doctors query completed in', generalDoctorsExecutionTime, 'ms');
      console.log('[DB] General Medicine doctors found:', generalDoctors.length);
      
      const executionTime = Date.now() - startTime;
      console.log('[DB] === RECOMMENDATION DATABASE QUERY COMPLETE (DEFAULT) ===');
      console.log('[DB] Total execution time:', executionTime, 'ms');
      
      return {
        recommendedSpecialty: 'General Medicine',
        recommendedDoctors: generalDoctors,
        matchedSymptoms: [],
        ranking: {}
      };
    }

    // Find the most common specialty (highest match count)
    const specialtyCounts = matchingSpecialties.reduce((acc, spec) => {
      acc[spec.specialty_name] = (acc[spec.specialty_name] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('[DB] Specialty ranking:', specialtyCounts);

    const recommendedSpecialtyName = Object.entries(specialtyCounts)
      .sort((a, b) => b[1] - a[1])[0][0];

    console.log('[DB] Selected specialty:', recommendedSpecialtyName);
    console.log('[DB] Selected specialty match count:', specialtyCounts[recommendedSpecialtyName]);

    // Get doctors for the recommended specialty
    console.log('[DB] Executing doctor query for specialty:', recommendedSpecialtyName);
    const doctorsStartTime = Date.now();
    const recommendedDoctors = await this.getDoctorsBySpecialtyName(recommendedSpecialtyName);
    const doctorsExecutionTime = Date.now() - doctorsStartTime;
    
    console.log('[DB] Doctor query completed in', doctorsExecutionTime, 'ms');
    console.log('[DB] Doctors found:', recommendedDoctors.length);
    console.log('[DB] Doctor IDs:', recommendedDoctors.map(d => d.doctor_id));
    console.log('[DB] Doctor names:', recommendedDoctors.map(d => d.doctor_name));

    const executionTime = Date.now() - startTime;
    console.log('[DB] === RECOMMENDATION DATABASE QUERY COMPLETE ===');
    console.log('[DB] Total execution time:', executionTime, 'ms');
    console.log('[DB] Query breakdown:');
    console.log('[DB]   - Specialty matching:', specialtiesExecutionTime, 'ms');
    console.log('[DB]   - Doctor query:', doctorsExecutionTime, 'ms');
    console.log('[DB]   - Other operations:', executionTime - specialtiesExecutionTime - doctorsExecutionTime, 'ms');

    return {
      recommendedSpecialty: recommendedSpecialtyName,
      recommendedDoctors,
      matchedSymptoms: symptomNames,
      ranking: specialtyCounts
    };
  }

  async getDoctorsBySpecialtyName(specialtyName: string): Promise<Doctor[]> {
    const [rows] = await pool.execute(
      `SELECT d.* FROM doctors d
       INNER JOIN specialties s ON d.specialty_id = s.specialty_id
       WHERE s.specialty_name = ?`,
      [specialtyName]
    );
    return (rows as any[]).map(normalizeDoctor);
  }

  // ============================================================
  // MEDICINE REMINDER OPERATIONS
  // ============================================================
  async getMedicineReminders(patientId: string): Promise<MedicineReminder[]> {
    const [rows] = await pool.execute(
      `SELECT * FROM medicine_reminders WHERE patient_id = ? ORDER BY reminder_time, start_date`,
      [patientId]
    );
    return rows as MedicineReminder[];
  }

  async getMedicineReminderById(reminderId: number): Promise<MedicineReminder | undefined> {
    const [rows] = await pool.execute(
      'SELECT * FROM medicine_reminders WHERE reminder_id = ? LIMIT 1',
      [reminderId]
    );
    return (rows as MedicineReminder[])[0];
  }

  async createMedicineReminder(
    patientId: string,
    medicineName: string,
    dosage: string,
    reminderTime: string,
    startDate: string,
    endDate: string | null,
    emailEnabled: boolean
  ): Promise<MedicineReminder> {
    console.log('[DB] === CREATE MEDICINE REMINDER START ===');
    console.log('[DB] Patient ID:', patientId);
    console.log('[DB] Medicine:', medicineName);
    
    const [result] = await pool.execute(
      `INSERT INTO medicine_reminders (patient_id, medicine_name, dosage, reminder_time, start_date, end_date, email_enabled, is_taken, notification_sent)
       VALUES (?, ?, ?, ?, ?, ?, ?, FALSE, FALSE)`,
      [patientId, medicineName, dosage, reminderTime, startDate, endDate, emailEnabled ? 1 : 0]
    );

    const reminderId = (result as mysql.ResultSetHeader).insertId;
    console.log('[DB] Reminder created with ID:', reminderId);
    console.log('[DB] === CREATE MEDICINE REMINDER SUCCESS ===');
    
    return this.getMedicineReminderById(reminderId) as Promise<MedicineReminder>;
  }

  async updateMedicineReminder(
    reminderId: number,
    medicineName: string,
    dosage: string,
    reminderTime: string,
    startDate: string,
    endDate: string | null,
    emailEnabled: boolean
  ): Promise<MedicineReminder> {
    await pool.execute(
      `UPDATE medicine_reminders
       SET medicine_name = ?, dosage = ?, reminder_time = ?, start_date = ?, end_date = ?, email_enabled = ?
       WHERE reminder_id = ?`,
      [medicineName, dosage, reminderTime, startDate, endDate, emailEnabled ? 1 : 0, reminderId]
    );

    return this.getMedicineReminderById(reminderId) as Promise<MedicineReminder>;
  }

  async deleteMedicineReminder(reminderId: number): Promise<void> {
    await pool.execute('DELETE FROM medicine_reminders WHERE reminder_id = ?', [reminderId]);
  }

  async getDueReminders(): Promise<MedicineReminder[]> {
    console.log('[DB] === GET DUE REMINDERS START ===');
    
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
    const currentDate = now.toISOString().slice(0, 10); // YYYY-MM-DD format

    console.log('[DB] Current time:', currentTime);
    console.log('[DB] Current date:', currentDate);

    const [rows] = await pool.execute(
      `SELECT mr.*, p.email, p.full_name
       FROM medicine_reminders mr
       INNER JOIN patients p ON mr.patient_id = p.patient_id
       WHERE mr.reminder_time = ?
       AND mr.start_date <= ?
       AND (mr.end_date IS NULL OR mr.end_date >= ?)
       AND mr.is_taken = FALSE
       AND mr.notification_sent = FALSE`,
      [currentTime, currentDate, currentDate]
    );
    
    const reminders = rows as MedicineReminder[];
    console.log('[DB] Due reminders found:', reminders.length);
    console.log('[DB] === GET DUE REMINDERS END ===');
    
    return reminders;
  }

  async markReminderAsTaken(reminderId: number): Promise<boolean> {
    console.log('[DB] === MARK REMINDER AS TAKEN START ===');
    console.log('[DB] Reminder ID:', reminderId);
    
    const [result] = await pool.execute(
      'UPDATE medicine_reminders SET is_taken = TRUE, taken_at = NOW() WHERE reminder_id = ?',
      [reminderId]
    );
    
    const success = (result as mysql.ResultSetHeader).affectedRows > 0;
    console.log('[DB] Reminder marked as taken:', success);
    console.log('[DB] === MARK REMINDER AS TAKEN END ===');
    
    return success;
  }

  async markReminderAsTakenWithNotification(reminderId: number): Promise<{ reminderSuccess: boolean, notificationSuccess: boolean, rowsMatched: number, rowsChanged: number }> {
    console.log('[REMINDER] Reminder marked as taken request received');
    console.log('[REMINDER] reminder_id=' + reminderId);
    
    let reminderSuccess = false;
    let notificationSuccess = false;
    let rowsMatched = 0;
    let rowsChanged = 0;
    
    try {
      // Start transaction
      await pool.beginTransaction();
      console.log('[TRANSACTION] Transaction started');
      
      // Mark reminder as taken
      const [reminderResult] = await pool.execute(
        'UPDATE medicine_reminders SET is_taken = TRUE, taken_at = NOW() WHERE reminder_id = ?',
        [reminderId]
      );
      reminderSuccess = (reminderResult as mysql.ResultSetHeader).affectedRows > 0;
      console.log('[DB] Reminder marked as taken:', reminderSuccess);
      
      // Find associated notification using JSON extraction
      console.log('[NOTIFICATION] Updating notification records');
      console.log('[NOTIFICATION] reminder_id=' + reminderId);
      
      const [notificationRows] = await pool.execute(
        'SELECT notification_id FROM notifications WHERE type = ? AND JSON_EXTRACT(data, "$.reminder_id") = ?',
        ['medicine', reminderId]
      );
      
      const notifications = notificationRows as any[];
      console.log('[NOTIFICATION] Found ' + notifications.length + ' notification(s) for reminder');
      
      if (notifications.length > 0) {
        // Update all matching notifications (there could be multiple)
        const [notificationResult] = await pool.execute(
          'UPDATE notifications SET is_read = 1 WHERE type = ? AND JSON_EXTRACT(data, "$.reminder_id") = ?',
          ['medicine', reminderId]
        );
        
        rowsMatched = (notificationResult as mysql.ResultSetHeader).affectedRows;
        rowsChanged = (notificationResult as mysql.ResultSetHeader).affectedRows;
        notificationSuccess = rowsChanged > 0;
        
        console.log('[NOTIFICATION] Notifications updated');
        console.log('[NOTIFICATION] rows_matched=' + rowsMatched);
        console.log('[NOTIFICATION] rows_changed=' + rowsChanged);
      } else {
        console.log('[NOTIFICATION] No associated notification found for reminder');
        notificationSuccess = true; // Not an error if no notification exists
      }
      
      // Commit transaction
      await pool.commit();
      console.log('[TRANSACTION] Commit successful');
    } catch (error) {
      console.error('[DB] Error in transaction:', error);
      await pool.rollback();
      console.log('[TRANSACTION] Rollback executed');
      throw error;
    }
    
    console.log('[DB] === MARK REMINDER AS TAKEN WITH NOTIFICATION END ===');
    
    return { reminderSuccess, notificationSuccess, rowsMatched, rowsChanged };
  }

  async markReminderNotificationSent(reminderId: number): Promise<boolean> {
    console.log('[DB] === MARK NOTIFICATION SENT START ===');
    console.log('[DB] Reminder ID:', reminderId);
    
    const [result] = await pool.execute(
      'UPDATE medicine_reminders SET notification_sent = TRUE, last_notification_sent = NOW() WHERE reminder_id = ?',
      [reminderId]
    );
    
    const success = (result as mysql.ResultSetHeader).affectedRows > 0;
    console.log('[DB] Notification sent flag updated:', success);
    console.log('[DB] === MARK NOTIFICATION SENT END ===');
    
    return success;
  }

  async postponeReminder(reminderId: number, minutes: number = 10): Promise<boolean> {
    console.log('[DB] === POSTPONE REMINDER START ===');
    console.log('[DB] Reminder ID:', reminderId);
    console.log('[DB] Postpone by:', minutes, 'minutes');
    
    const [result] = await pool.execute(
      'UPDATE medicine_reminders SET notification_sent = FALSE, reminder_time = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE reminder_id = ?',
      [minutes, reminderId]
    );
    
    const success = (result as mysql.ResultSetHeader).affectedRows > 0;
    console.log('[DB] Reminder postponed:', success);
    console.log('[DB] === POSTPONE REMINDER END ===');
    
    return success;
  }

  // ============================================================
  // NOTIFICATION OPERATIONS
  // ============================================================
  async getNotifications(patientId: string): Promise<any[]> {
    console.log('[DB] === GET NOTIFICATIONS START ===');
    console.log('[DB] Patient ID:', patientId);
    
    const [rows] = await pool.execute(
      `SELECT * FROM notifications WHERE patient_id = ? AND type != 'test' ORDER BY created_time DESC LIMIT 50`,
      [patientId]
    );
    
    const notifications = rows as any[];
    console.log('[DB] Notifications found:', notifications.length);
    console.log('[DB] === GET NOTIFICATIONS END ===');
    return notifications;
  }

  async createNotification(
    patientId: string,
    type: 'medicine' | 'appointment' | 'general' | 'test',
    title: string,
    message: string,
    data?: any
  ): Promise<any> {
    console.log('[DB] === CREATE NOTIFICATION START ===');
    console.log('[DB] Patient ID:', patientId);
    console.log('[DB] Type:', type);
    console.log('[DB] Title:', title);
    
    // Generate UUID before insert
    const notificationId = crypto.randomUUID();
    console.log('[NOTIFICATION] Generated UUID:', notificationId);
    
    // Check for duplicate notification (within last 5 minutes)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const [existingRows] = await pool.execute(
      `SELECT * FROM notifications 
       WHERE patient_id = ? 
       AND type = ? 
       AND title = ? 
       AND message = ? 
       AND created_time > ?`,
      [patientId, type, title, message, fiveMinutesAgo]
    );
    
    const existing = existingRows as any[];
    if (existing.length > 0) {
      console.log('[DB] Duplicate notification detected, skipping creation');
      console.log('[DB] === CREATE NOTIFICATION SKIPPED (DUPLICATE) ===');
      return existing[0];
    }
    
    const [result] = await pool.execute(
      `INSERT INTO notifications (notification_id, patient_id, type, title, message, data)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [notificationId, patientId, type, title, message, JSON.stringify(data || {})]
    );
    
    console.log('[NOTIFICATION] Stored UUID:', notificationId);
    
    const [rows] = await pool.execute(
      'SELECT * FROM notifications WHERE notification_id = ?',
      [notificationId]
    );
    
    const notification = (rows as any[])[0];
    console.log('[NOTIFICATION] Returned UUID:', notification.notification_id);
    console.log('[DB] Notification created with ID:', notification.notification_id);
    console.log('[DB] === CREATE NOTIFICATION SUCCESS ===');
    
    // Auto-delete test notifications after 60 seconds
    if (type === 'test') {
      console.log('[NOTIFICATION] Type: test');
      console.log('[NOTIFICATION] Scheduling auto-delete in 60 seconds');
      setTimeout(async () => {
        try {
          await this.deleteNotification(notificationId);
          console.log('[NOTIFICATION] Test notification auto-deleted:', notificationId);
        } catch (error) {
          console.error('[NOTIFICATION] Failed to auto-delete test notification:', error);
        }
      }, 60000); // 60 seconds
    }
    
    return notification;
  }

  async markNotificationAsRead(notificationId: string): Promise<boolean> {
    console.log('[DB] === MARK NOTIFICATION AS READ START ===');
    console.log('[DB] Notification ID:', notificationId);
    
    const [result] = await pool.execute(
      'UPDATE notifications SET is_read = 1 WHERE notification_id = ?',
      [notificationId]
    );
    
    const success = (result as mysql.ResultSetHeader).affectedRows > 0;
    console.log('[DB] Notification marked as read:', success);
    console.log('[DB] === MARK NOTIFICATION AS READ END ===');
    
    return success;
  }

  async markAllNotificationsAsRead(patientId: string): Promise<boolean> {
    console.log('[DB] === MARK ALL NOTIFICATIONS AS READ START ===');
    console.log('[DB] Patient ID:', patientId);
    
    const [result] = await pool.execute(
      'UPDATE notifications SET is_read = 1 WHERE patient_id = ?',
      [patientId]
    );
    
    const success = (result as mysql.ResultSetHeader).affectedRows > 0;
    console.log('[DB] All notifications marked as read:', success);
    console.log('[DB] === MARK ALL NOTIFICATIONS AS READ END ===');
    
    return success;
  }

  async deleteNotification(notificationId: string): Promise<boolean> {
    const [result] = await pool.execute(
      'DELETE FROM notifications WHERE notification_id = ?',
      [notificationId]
    );
    return (result as mysql.ResultSetHeader).affectedRows > 0;
  }
}

export const db = new MySQLStore();
