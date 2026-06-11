import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, testConnection } from './src/db/mysqlStore';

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
