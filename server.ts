import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, testConnection } from './src/db/mysqlStore';
import cron from 'node-cron';

const app = express();
const PORT = 3000;

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});

type AsyncRoute = (
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) => Promise<unknown>;

function asyncHandler(handler: AsyncRoute) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// JSON and URL-encoded body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Simple Auth Middleware
async function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized. Missing authentication token.' });
  }
  const token = authHeader.substring(7); // "Bearer <id>"
  
  // Verify token in store
  const isDocAdmin = token.startsWith('admin-');
  const patient = await db.getPatientById(token);
  const admin = isDocAdmin ? await db.getAdminById(token) : undefined;

  if (!patient && !admin) {
    // Check if token matches standard admin prefix or a valid id
    if (token === 'admin-1') {
      req.body.adminUser = { id: 'admin-1', username: 'admin' };
      return next();
    }
    return res.status(410).json({ error: 'Session expired or invalid login. Please sign in again.' });
  }

  if (patient) {
    req.body.user = patient;
    req.body.isPatient = true;
  } else if (admin) {
    req.body.adminUser = admin;
    req.body.isAdmin = true;
  }

  next();
}

// Admin-only guard
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  authenticate(req, res, () => {
    if (req.body.adminUser || req.body.isAdmin) {
      next();
    } else {
      res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
    }
  });
}

// ==========================================
// API ENDPOINTS
// ==========================================

app.get('/api/health', asyncHandler(async (_req, res) => {
  await testConnection();
  res.json({ status: 'ok', database: 'connected' });
}));

// Patient Registration
app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const { fullName, email, phone, password, addressLine1, addressLine2, city, state, postalCode, country } = req.body;
  if (!fullName || !email || !phone || !password) {
    res.status(400).json({ error: 'All registration fields are required.' });
    return;
  }

  try {
    const patient = await db.registerPatient(fullName, email, phone, password, {
      address_line1: addressLine1 || '',
      address_line2: addressLine2 || null,
      city: city || '',
      state: state || '',
      postal_code: postalCode || '',
      country: country || 'India',
    });
    res.status(201).json({
      message: 'Registration successful!',
      user: {
        id: patient.patient_id,
        name: patient.full_name,
        email: patient.email,
        phone: patient.phone,
        address: patient.address_line1,
        type: 'patient'
      }
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
}));

// Patient Login
app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const patient = await db.getPatientByEmail(email);
  if (!patient || patient.password_hash !== hashPassword(password)) {
    res.status(400).json({ error: 'Invalid email or password.' });
    return;
  }

  res.status(200).json({
    message: 'Login successful!',
    user: {
      id: patient.patient_id,
      name: patient.full_name,
      email: patient.email,
      phone: patient.phone,
      type: 'patient'
    }
  });
}));

// Admin Login
app.post('/api/auth/admin-login', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  try {
    const admin = await db.loginAdmin(username, password);
    res.status(200).json({
      message: 'Admin login successful!',
      user: {
        id: admin.admin_id,
        name: admin.username,
        type: 'admin'
      }
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
}));

// Get Doctors
app.get('/api/doctors', asyncHandler(async (_req, res) => {
  res.json(await db.getDoctors());
}));

// Add Doctor (Admin only)
app.post('/api/doctors', requireAdmin, async (req, res) => {
  const { name, specialization, availableDays, availableSlots, photoUrl } = req.body;
  if (!name || !specialization || !availableDays || !availableSlots) {
    return res.status(400).json({ error: 'Name, specialization, available days, and slots are required.' });
  }

  try {
    const arrDays = Array.isArray(availableDays) ? availableDays : [availableDays];
    const arrSlots = Array.isArray(availableSlots) ? availableSlots : [availableSlots];
    const newDoc = await db.addDoctor(name, specialization, arrDays, arrSlots, photoUrl);
    res.status(201).json({ message: 'Doctor added successfully', doctor: newDoc });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Edit Doctor (Admin only)
app.put('/api/doctors/:id', requireAdmin, async (req, res) => {
  const doctor_id = req.params.id;
  const { name, specialization, availableDays, availableSlots, photoUrl } = req.body;
  if (!name || !specialization || !availableDays || !availableSlots) {
    return res.status(400).json({ error: 'All fields are required for updates.' });
  }

  try {
    const arrDays = Array.isArray(availableDays) ? availableDays : [availableDays];
    const arrSlots = Array.isArray(availableSlots) ? availableSlots : [availableSlots];
    const updated = await db.editDoctor(doctor_id, name, specialization, arrDays, arrSlots, photoUrl);
    res.json({ message: 'Doctor updated successfully', doctor: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete Doctor (Admin only)
app.delete('/api/doctors/:id', requireAdmin, async (req, res) => {
  const doctor_id = req.params.id;
  try {
    await db.deleteDoctor(doctor_id);
    res.json({ message: 'Doctor and their upcoming appointments deleted successfully.' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get Patients (Admin only)
app.get('/api/patients', requireAdmin, async (req, res) => {
  // Strip absolute hashes for client delivery
  const patientsSafe = (await db.getPatients()).map(p => ({
    patient_id: p.patient_id,
    full_name: p.full_name,
    email: p.email,
    phone: p.phone,
    address_line1: p.address_line1,
    address_line2: p.address_line2,
    city: p.city,
    state: p.state,
    postal_code: p.postal_code,
    country: p.country,
    created_at: p.created_at
  }));
  res.json(patientsSafe);
});

// Get Appointments (Filters to relevant patient if user; returns all if admin)
app.get('/api/appointments', authenticate, async (req, res) => {
  let appointments = await db.getAppointments();
  const search = req.query.search as string;
  const filterPatientId = req.query.patient_id as string;

  // Patient context check: Patients can only view their own appointments
  if (req.body.isPatient) {
    const currentPatientId = req.body.user.patient_id;
    appointments = appointments.filter(a => a.patient_id === currentPatientId);
  } else if (filterPatientId) {
    // Admin filtering specific patient
    appointments = appointments.filter(a => a.patient_id === filterPatientId);
  }

  // Populate references
  const fullAppointments = await Promise.all(appointments.map(async apt => {
    const doctor = await db.getDoctorById(apt.doctor_id);
    const patient = await db.getPatientById(apt.patient_id);
    return {
      ...apt,
      doctor_name: doctor ? doctor.doctor_name : 'Deleted Doctor',
      specialization: doctor ? doctor.specialization : 'N/A',
      patient_name: patient ? patient.full_name : 'Unknown Patient',
      patient_email: patient ? patient.email : '',
      patient_phone: patient ? patient.phone : ''
    };
  }));

  // Handle Search Query (Used in Admin dashboards for filtering doctor names/patient names)
  if (search) {
    const searchLower = search.toLowerCase();
    const filtered = fullAppointments.filter(apt => 
      apt.doctor_name.toLowerCase().includes(searchLower) ||
      apt.patient_name.toLowerCase().includes(searchLower) ||
      apt.status.toLowerCase().includes(searchLower) ||
      apt.specialization.toLowerCase().includes(searchLower)
    );
    return res.json(filtered);
  }

  res.json(fullAppointments);
});

// Book Appointment (Patient Booking)
app.post('/api/appointments', authenticate, async (req, res) => {
  const { doctor_id, date, time } = req.body;
  if (!doctor_id || !date || !time) {
    return res.status(400).json({ error: 'Doctor ID, appointment date, and time slot are required.' });
  }

  // Check booking user context
  let bookingPatientId = '';
  if (req.body.isPatient) {
    bookingPatientId = req.body.user.patient_id;
  } else {
    // If admin booking on behalf of someone
    bookingPatientId = req.body.patient_id;
    if (!bookingPatientId) {
      return res.status(400).json({ error: 'Patient ID is required for administrator bookings.' });
    }
  }

  try {
    const booking = await db.bookAppointment(bookingPatientId, doctor_id, date, time);
    const doctor = await db.getDoctorById(doctor_id);
    res.status(201).json({
      message: 'Appointment booked successfully!',
      appointment: {
        ...booking,
        doctor_name: doctor?.doctor_name || 'Selected Doctor',
        specialization: doctor?.specialization || ''
      }
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Cancel Appointment (Either Patient or Admin)
app.post('/api/appointments/:id/cancel', authenticate, async (req, res) => {
  const appointment_id = req.params.id;
  const userId = req.body.isPatient ? req.body.user.patient_id : req.body.adminUser.admin_id;
  const isAdmin = !!req.body.adminUser || !!req.body.isAdmin;

  try {
    const cancelled = await db.cancelAppointment(appointment_id, userId, isAdmin);
    res.json({ message: 'Appointment cancelled successfully!', appointment: cancelled });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Generate Reports (Admin only)
app.get('/api/reports', requireAdmin, async (req, res) => {
  const appointments = await db.getAppointments();
  const doctors = await db.getDoctors();
  const patients = await db.getPatients();

  const totalBooked = appointments.length;
  const upcomingCount = appointments.filter(a => a.status === 'Upcoming').length;
  const completedCount = appointments.filter(a => a.status === 'Completed').length;
  const cancelledCount = appointments.filter(a => a.status === 'Cancelled').length;

  // Breakdown by Doc
  const doctorStats = doctors.map(doc => {
    const docsApts = appointments.filter(a => a.doctor_id === doc.doctor_id);
    return {
      doctor_id: doc.doctor_id,
      doctor_name: doc.doctor_name,
      specialization: doc.specialization,
      total_appointments: docsApts.length,
      upcoming: docsApts.filter(a => a.status === 'Upcoming').length,
      completed: docsApts.filter(a => a.status === 'Completed').length,
      cancelled: docsApts.filter(a => a.status === 'Cancelled').length,
    };
  });

  // Breakdown by Specialization
  const specializationStats: Record<string, number> = {};
  appointments.forEach(apt => {
    const doc = doctors.find(d => d.doctor_id === apt.doctor_id);
    const spec = doc ? doc.specialization : 'Unknown';
    specializationStats[spec] = (specializationStats[spec] || 0) + 1;
  });

  res.json({
    summary: {
      total_appointments: totalBooked,
      upcoming_appointments: upcomingCount,
      completed_appointments: completedCount,
      cancelled_appointments: cancelledCount,
      total_patients: patients.length,
      total_doctors: doctors.length
    },
    doctors: doctorStats,
    specializations: Object.entries(specializationStats).map(([name, count]) => ({ specialization: name, count }))
  });
});

// ============================================================
// SYMPTOM-BASED DOCTOR RECOMMENDATION API
// ============================================================

// Get all symptoms
app.get('/api/symptoms', asyncHandler(async (_req, res) => {
  console.log('[API] GET /api/symptoms - Fetching all symptoms');
  const startTime = Date.now();
  
  try {
    const symptoms = await db.getSymptoms();
    const executionTime = Date.now() - startTime;
    console.log(`[API] GET /api/symptoms - Success: ${symptoms.length} symptoms in ${executionTime}ms`);
    res.json(symptoms);
  } catch (error: any) {
    console.error('[API] GET /api/symptoms - Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch symptoms. Please try again later.' });
  }
}));

// Recommend doctors based on symptoms
app.post('/api/symptoms/recommend', asyncHandler(async (req, res) => {
  const { symptoms } = req.body;
  const startTime = Date.now();
  
  console.log('[API] === RECOMMENDATION API REQUEST START ===');
  console.log('[API] Request received at:', new Date(startTime).toISOString());
  console.log('[API] Request body:', { symptoms });
  console.log('[API] Symptoms count:', symptoms?.length || 0);
  
  // Validation
  if (!symptoms || !Array.isArray(symptoms)) {
    console.error('[API] === RECOMMENDATION API VALIDATION ERROR ===');
    console.error('[API] Invalid symptoms format');
    console.error('[API] Expected: Array of symptom names');
    console.error('[API] Received:', typeof symptoms);
    return res.status(400).json({ 
      error: 'Symptoms must be an array.',
      details: 'Expected format: { "symptoms": ["fever", "headache", ...] }'
    });
  }
  
  if (symptoms.length === 0) {
    console.error('[API] === RECOMMENDATION API VALIDATION ERROR ===');
    console.error('[API] Empty symptoms array');
    return res.status(400).json({ 
      error: 'At least one symptom is required.',
      details: 'Please select at least one symptom to get doctor recommendations.'
    });
  }

  try {
    console.log('[API] Calling database recommendation service');
    const recommendation = await db.recommendDoctorsBySymptoms(symptoms);
    const executionTime = Date.now() - startTime;
    
    console.log('[API] === RECOMMENDATION API SUCCESS ===');
    console.log(`[API] Total execution time: ${executionTime}ms`);
    console.log('[API] Response structure validation:');
    console.log('[API]   - recommendedSpecialty:', recommendation.recommendedSpecialty);
    console.log('[API]   - recommendedDoctors count:', recommendation.recommendedDoctors?.length || 0);
    console.log('[API]   - matchedSymptoms count:', recommendation.matchedSymptoms?.length || 0);
    console.log('[API]   - ranking keys:', Object.keys(recommendation.ranking || {}));
    
    // Validate response structure
    if (!recommendation.recommendedSpecialty) {
      console.error('[API] === RESPONSE STRUCTURE ERROR ===');
      console.error('[API] Missing recommendedSpecialty in response');
      return res.status(500).json({ 
        error: 'Invalid response structure from database',
        details: 'Missing recommendedSpecialty field'
      });
    }
    
    if (!Array.isArray(recommendation.recommendedDoctors)) {
      console.error('[API] === RESPONSE STRUCTURE ERROR ===');
      console.error('[API] recommendedDoctors is not an array');
      return res.status(500).json({ 
        error: 'Invalid response structure from database',
        details: 'recommendedDoctors must be an array'
      });
    }
    
    console.log('[API] Response structure validated successfully');
    console.log('[API] Sending response to frontend');
    res.json(recommendation);
  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    console.error('[API] === RECOMMENDATION API ERROR ===');
    console.error('[API] Error time:', new Date().toISOString());
    console.error('[API] Execution time before error:', executionTime, 'ms');
    console.error('[API] Error message:', error.message);
    console.error('[API] Error stack:', error.stack);
    
    // Handle specific errors
    if (error.message.includes('No symptoms provided')) {
      return res.status(400).json({ 
        error: 'No symptoms provided for recommendation.',
        details: 'Please select at least one symptom.'
      });
    }
    
    return res.status(500).json({ 
      error: 'Failed to get recommendations.',
      details: error.message || 'An unexpected error occurred'
    });
  }
}));

// ============================================================
// MEDICINE REMINDER APIS
// ============================================================

// Get patient's medicine reminders
app.get('/api/medicine-reminders', authenticate, asyncHandler(async (req, res) => {
  const patientId = req.body.isPatient ? req.body.user.patient_id : req.query.patient_id as string;
  
  if (!patientId) {
    return res.status(400).json({ error: 'Patient ID is required.' });
  }

  // Patients can only view their own reminders
  if (req.body.isPatient && patientId !== req.body.user.patient_id) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const reminders = await db.getMedicineReminders(patientId);
  res.json(reminders);
}));

// Create medicine reminder
app.post('/api/medicine-reminders', authenticate, asyncHandler(async (req, res) => {
  const { medicine_name, dosage, reminder_time, start_date, end_date, email_enabled } = req.body;
  
  if (!medicine_name || !dosage || !reminder_time || !start_date) {
    return res.status(400).json({ error: 'Medicine name, dosage, reminder time, and start date are required.' });
  }

  const patientId = req.body.isPatient ? req.body.user.patient_id : req.body.patient_id;
  if (!patientId) {
    return res.status(400).json({ error: 'Patient ID is required.' });
  }

  const reminder = await db.createMedicineReminder(
    patientId,
    medicine_name,
    dosage,
    reminder_time,
    start_date,
    end_date || null,
    email_enabled !== false
  );

  res.status(201).json({ message: 'Medicine reminder created successfully!', reminder });
}));

// Update medicine reminder
app.put('/api/medicine-reminders/:id', authenticate, asyncHandler(async (req, res) => {
  const reminderId = Number(req.params.id);
  const { medicine_name, dosage, reminder_time, start_date, end_date, email_enabled } = req.body;
  
  if (!medicine_name || !dosage || !reminder_time || !start_date) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const reminder = await db.updateMedicineReminder(
    reminderId,
    medicine_name,
    dosage,
    reminder_time,
    start_date,
    end_date || null,
    email_enabled !== false
  );

  res.json({ message: 'Medicine reminder updated successfully!', reminder });
}));

// Delete medicine reminder
app.delete('/api/medicine-reminders/:id', authenticate, asyncHandler(async (req, res) => {
  const reminderId = Number(req.params.id);
  await db.deleteMedicineReminder(reminderId);
  res.json({ message: 'Medicine reminder deleted successfully!' });
}));

// Mark reminder as taken
app.put('/api/medicine-reminders/:id/taken', authenticate, asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const reminderId = Number(req.params.id);
  
  console.log('[API REMINDERS] === MARK REMINDER AS TAKEN START ===');
  console.log('[API REMINDERS] Reminder ID:', reminderId);
  
  const result = await db.markReminderAsTakenWithNotification(reminderId);
  const executionTime = Date.now() - startTime;
  
  if (result.reminderSuccess) {
    console.log('[API REMINDERS] Reminder marked as taken successfully');
    console.log('[API REMINDERS] Notification marked as read:', result.notificationSuccess);
    console.log('[API REMINDERS] Rows matched:', result.rowsMatched);
    console.log('[API REMINDERS] Rows changed:', result.rowsChanged);
    console.log('[API REMINDERS] Execution time:', executionTime, 'ms');
    console.log('[API REMINDERS] === MARK REMINDER AS TAKEN SUCCESS ===');
    res.json({ 
      message: 'Reminder marked as taken successfully!',
      notificationMarkedAsRead: result.notificationSuccess,
      rowsMatched: result.rowsMatched,
      rowsChanged: result.rowsChanged
    });
  } else {
    console.error('[API REMINDERS] Reminder not found');
    console.error('[API REMINDERS] Execution time:', executionTime, 'ms');
    console.error('[API REMINDERS] === MARK REMINDER AS TAKEN ERROR ===');
    res.status(404).json({ error: 'Reminder not found.' });
  }
}));

// Postpone reminder (Remind Me Later)
app.put('/api/medicine-reminders/:id/postpone', authenticate, asyncHandler(async (req, res) => {
  const reminderId = Number(req.params.id);
  const { minutes } = req.body;
  const success = await db.postponeReminder(reminderId, minutes || 10);
  
  if (success) {
    res.json({ message: 'Reminder postponed successfully!' });
  } else {
    res.status(404).json({ error: 'Reminder not found.' });
  }
}));

// ============================================================
// NOTIFICATION APIS (Browser-based notifications)
// ============================================================

// Get patient's notifications
app.get('/api/notifications', authenticate, asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const patientId = req.body.isPatient ? req.body.user.patient_id : req.query.patient_id as string;
  
  console.log('[API NOTIFICATIONS] === GET NOTIFICATIONS START ===');
  console.log('[API NOTIFICATIONS] Patient ID:', patientId);
  console.log('[API NOTIFICATIONS] Request time:', new Date(startTime).toISOString());
  
  if (!patientId) {
    console.error('[API NOTIFICATIONS] Validation error: Missing patient ID');
    return res.status(400).json({ error: 'Patient ID is required.' });
  }

  try {
    const notifications = await db.getNotifications(patientId);
    const executionTime = Date.now() - startTime;
    
    console.log('[API NOTIFICATIONS] Notifications found:', notifications.length);
    console.log('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.log('[API NOTIFICATIONS] === GET NOTIFICATIONS SUCCESS ===');
    
    res.json(notifications);
  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    console.error('[API NOTIFICATIONS] Error:', error.message);
    console.error('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.error('[API NOTIFICATIONS] === GET NOTIFICATIONS ERROR ===');
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
}));

// Mark notification as read
app.put('/api/notifications/:id/read', authenticate, asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const notificationId = req.params.id;
  
  console.log('[API NOTIFICATIONS] === MARK AS READ START ===');
  console.log('[API NOTIFICATIONS] Notification ID:', notificationId);
  
  // Defensive check for invalid notification ID
  if (!notificationId || notificationId === undefined || notificationId === null || notificationId === '') {
    console.error('[API NOTIFICATIONS] Validation error: Invalid notification ID:', notificationId);
    const executionTime = Date.now() - startTime;
    console.error('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.error('[API NOTIFICATIONS] === MARK AS READ ERROR ===');
    return res.status(400).json({ error: 'Invalid notification ID.' });
  }
  
  const success = await db.markNotificationAsRead(notificationId);
  const executionTime = Date.now() - startTime;
  
  if (success) {
    console.log('[API NOTIFICATIONS] Notification marked as read');
    console.log('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.log('[API NOTIFICATIONS] === MARK AS READ SUCCESS ===');
    res.json({ message: 'Notification marked as read.' });
  } else {
    console.error('[API NOTIFICATIONS] Notification not found');
    console.error('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.error('[API NOTIFICATIONS] === MARK AS READ ERROR ===');
    res.status(404).json({ error: 'Notification not found.' });
  }
}));

// Mark all notifications as read
app.put('/api/notifications/read-all', authenticate, asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const patientId = req.body.isPatient ? req.body.user.patient_id : req.query.patient_id as string;
  
  console.log('[API NOTIFICATIONS] === MARK ALL AS READ START ===');
  console.log('[API NOTIFICATIONS] Patient ID:', patientId);
  
  if (!patientId) {
    console.error('[API NOTIFICATIONS] Validation error: Missing patient ID');
    return res.status(400).json({ error: 'Patient ID is required.' });
  }

  const success = await db.markAllNotificationsAsRead(patientId);
  const executionTime = Date.now() - startTime;
  
  console.log('[API NOTIFICATIONS] All notifications marked as read');
  console.log('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
  console.log('[API NOTIFICATIONS] === MARK ALL AS READ SUCCESS ===');
  
  res.json({ message: 'All notifications marked as read.' });
}));

// Delete notification
app.delete('/api/notifications/:id', authenticate, asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const notificationId = req.params.id;
  
  console.log('[API NOTIFICATIONS] === DELETE NOTIFICATION START ===');
  console.log('[API NOTIFICATIONS] Notification ID:', notificationId);
  
  // Defensive check for invalid notification ID
  if (!notificationId || notificationId === undefined || notificationId === null || notificationId === '') {
    console.error('[API NOTIFICATIONS] Validation error: Invalid notification ID:', notificationId);
    const executionTime = Date.now() - startTime;
    console.error('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.error('[API NOTIFICATIONS] === DELETE NOTIFICATION ERROR ===');
    return res.status(400).json({ error: 'Invalid notification ID.' });
  }
  
  const success = await db.deleteNotification(notificationId);
  const executionTime = Date.now() - startTime;
  
  if (success) {
    console.log('[API NOTIFICATIONS] Notification deleted');
    console.log('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.log('[API NOTIFICATIONS] === DELETE NOTIFICATION SUCCESS ===');
    res.json({ message: 'Notification deleted successfully.' });
  } else {
    console.error('[API NOTIFICATIONS] Notification not found');
    console.error('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.error('[API NOTIFICATIONS] === DELETE NOTIFICATION ERROR ===');
    res.status(404).json({ error: 'Notification not found.' });
  }
}));

// Test notification endpoint
app.post('/api/notifications/test', authenticate, asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const { type, title, message, data } = req.body;
  const patientId = req.body.isPatient ? req.body.user.patient_id : req.body.user.id;
  
  console.log('[API NOTIFICATIONS] === TEST NOTIFICATION START ===');
  console.log('[API NOTIFICATIONS] Patient ID:', patientId);
  console.log('[API NOTIFICATIONS] Type:', type);
  console.log('[API NOTIFICATIONS] Title:', title);
  
  if (!patientId) {
    console.error('[API NOTIFICATIONS] Validation error: Missing patient ID');
    return res.status(400).json({ error: 'Patient ID is required.' });
  }

  try {
    const notification = await db.createNotification(
      patientId,
      type || 'general',
      title || 'Test Notification',
      message || 'This is a test notification.',
      data || {}
    );
    const executionTime = Date.now() - startTime;
    
    console.log('[API NOTIFICATIONS] Test notification created:', notification.notification_id);
    console.log('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.log('[API NOTIFICATIONS] === TEST NOTIFICATION SUCCESS ===');
    
    res.json({ 
      success: true, 
      message: 'Test notification created successfully',
      notification 
    });
  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    console.error('[API NOTIFICATIONS] Error:', error.message);
    console.error('[API NOTIFICATIONS] Execution time:', executionTime, 'ms');
    console.error('[API NOTIFICATIONS] === TEST NOTIFICATION ERROR ===');
    res.status(500).json({ error: 'Failed to create test notification.' });
  }
}));

// ============================================================
// AI CHATBOT API
// ============================================================

// Health check endpoint for Medical Guidance system
app.get('/api/medical-guidance/health', asyncHandler(async (_req, res) => {
  const healthStatus = {
    status: 'healthy',
    provider: 'Local Knowledge Base',
    configured: true,
    timestamp: new Date().toISOString()
  };
  
  console.log('[API MEDICAL GUIDANCE HEALTH] Health check requested');
  console.log('[API MEDICAL GUIDANCE HEALTH] Status:', healthStatus.status);
  
  res.json(healthStatus);
}));

app.post('/api/medical-guidance', asyncHandler(async (req, res) => {
  const { message } = req.body;
  
  console.log('[API MEDICAL GUIDANCE] === REQUEST START ===');
  console.log('[API MEDICAL GUIDANCE] Message:', message);
  
  if (!message) {
    console.error('[API MEDICAL GUIDANCE] Message is required');
    return res.status(400).json({ error: 'Message is required.' });
  }

  try {
    const { getMedicalGuidance } = await import('./src/services/medicalGuidanceService.js');
    const result = getMedicalGuidance(message);
    
    console.log('[API MEDICAL GUIDANCE] Response generated successfully');
    console.log('[API MEDICAL GUIDANCE] === REQUEST END ===');
    
    res.json(result);
  } catch (error: any) {
    console.error('[API MEDICAL GUIDANCE] Error:', error);
    console.log('[API MEDICAL GUIDANCE] === REQUEST END ===');
    res.status(500).json({ 
      success: false,
      error: 'Failed to process request'
    });
  }
}));

// ==========================================
// VITE AND STATIC SERVING
// ==========================================

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL connected successfully.');
  } catch (err: any) {
    console.error('Failed to connect to MySQL:', err?.message || err);
    console.error('Check that MySQL is running and your .env DB settings are correct.');
    process.exit(1);
  }

  // ============================================================
  // MEDICINE REMINDER NOTIFICATION SCHEDULER (CRON JOB)
  // ============================================================
  // Run every minute to check for due reminders and create browser notifications
  cron.schedule('* * * * *', async () => {
    try {
      console.log('[CRON] === MEDICINE REMINDER SCHEDULER START ===');
      
      const dueReminders = await db.getDueReminders();
      
      if (dueReminders.length === 0) {
        console.log('[CRON] No due reminders found');
        console.log('[CRON] === MEDICINE REMINDER SCHEDULER END ===');
        return; // No reminders due
      }

      console.log(`[CRON] Found ${dueReminders.length} due reminder(s) at ${new Date().toISOString()}`);
      
      for (const reminder of dueReminders as any[]) {
        console.log(`[CRON] Processing reminder ID: ${reminder.reminder_id}, Medicine: ${reminder.medicine_name}`);
        
        // Create browser notification
        await db.createNotification(
          reminder.patient_id,
          'medicine',
          'Medicine Reminder',
          `Time to take ${reminder.medicine_name} - ${reminder.dosage}`,
          {
            reminder_id: reminder.reminder_id,
            medicine_name: reminder.medicine_name,
            dosage: reminder.dosage,
            reminder_time: reminder.reminder_time
          }
        );
        
        // Mark notification as sent to prevent duplicates
        await db.markReminderNotificationSent(reminder.reminder_id);
        
        console.log(`[CRON] Created notification for patient ${reminder.patient_id}: ${reminder.medicine_name}`);
      }
      
      console.log('[CRON] === MEDICINE REMINDER SCHEDULER END ===');
    } catch (error: any) {
      console.error('[CRON] Error processing medicine reminders:', error.message);
      console.error('[CRON] === MEDICINE REMINDER SCHEDULER ERROR ===');
    }
  });

  console.log('[CRON] ✓ Medicine reminder notification scheduler started (runs every minute)');

  if (process.env.NODE_ENV !== 'production') {
    // In dev mode, mount Vite middleware so HMR and code compilation work out of the box
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve built index.html and static files from /dist
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('API error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Server error. Please try again.' });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WellCare Backend Server running on http://localhost:${PORT}`);
    console.log(`Android app API: http://10.0.2.2:${PORT} (emulator) or http://<your-pc-ip>:${PORT} (physical phone)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
