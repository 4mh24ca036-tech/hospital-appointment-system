import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, collection, getDocs, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { Patient, Doctor, Appointment, Admin } from '../types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Initial seed data
const DEFAULT_DOCTORS: Doctor[] = [
  {
    doctor_id: 'doc-1',
    doctor_name: 'Dr. Sarah Jenkins',
    specialization: 'Cardiology',
    available_days: ['Monday', 'Wednesday', 'Friday'],
    available_slots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM'],
    photo_url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'
  },
  {
    doctor_id: 'doc-2',
    doctor_name: 'Dr. Robert Chen',
    specialization: 'Pediatrics',
    available_days: ['Monday', 'Tuesday', 'Thursday'],
    available_slots: ['10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '04:00 PM'],
    photo_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400'
  },
  {
    doctor_id: 'doc-3',
    doctor_name: 'Dr. Emily Taylor',
    specialization: 'Dermatology',
    available_days: ['Tuesday', 'Thursday'],
    available_slots: ['09:00 AM', '10:00 AM', '02:00 PM', '03:00 PM'],
    photo_url: 'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=400'
  },
  {
    doctor_id: 'doc-4',
    doctor_name: 'Dr. James Wilson',
    specialization: 'Orthopedics',
    available_days: ['Wednesday', 'Friday'],
    available_slots: ['11:00 AM', '01:00 PM', '03:00 PM', '04:00 PM'],
    photo_url: 'https://images.unsplash.com/photo-1607990283143-e81e7a2c93ab?auto=format&fit=crop&q=80&w=400'
  },
  {
    doctor_id: 'doc-5',
    doctor_name: 'Dr. Sophia Patel',
    specialization: 'Neurology',
    available_days: ['Monday', 'Thursday'],
    available_slots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM'],
    photo_url: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=400'
  }
];

const DEFAULT_ADMINS: Admin[] = [
  {
    admin_id: 'admin-1',
    username: 'admin',
    password_hash: hashPassword('admin123')
  }
];

const DEFAULT_PATIENTS: Patient[] = [
  {
    patient_id: 'patient-1',
    full_name: 'John Doe',
    email: 'john@example.com',
    phone: '555-0199',
    password_hash: hashPassword('password123'),
    address_line1: '12 Park Street',
    address_line2: null,
    city: 'Mumbai',
    state: 'Maharashtra',
    postal_code: '400001',
    country: 'India',
    created_at: new Date('2026-05-01').toISOString()
  },
  {
    patient_id: 'patient-2',
    full_name: 'Jane Smith',
    email: 'jane@example.com',
    phone: '555-0211',
    password_hash: hashPassword('password123'),
    address_line1: '44 Lake Road',
    address_line2: null,
    city: 'Pune',
    state: 'Maharashtra',
    postal_code: '411001',
    country: 'India',
    created_at: new Date('2026-05-15').toISOString()
  }
];

const DEFAULT_APPOINTMENTS: Appointment[] = [
  {
    appointment_id: 'apt-1',
    patient_id: 'patient-1',
    doctor_id: 'doc-1',
    appointment_date: '2026-06-15',
    appointment_time: '10:00 AM',
    status: 'Upcoming'
  },
  {
    appointment_id: 'apt-2',
    patient_id: 'patient-2',
    doctor_id: 'doc-3',
    appointment_date: '2026-06-16',
    appointment_time: '02:00 PM',
    status: 'Upcoming'
  },
  {
    appointment_id: 'apt-3',
    patient_id: 'patient-1',
    doctor_id: 'doc-2',
    appointment_date: '2026-05-20',
    appointment_time: '11:00 AM',
    status: 'Completed'
  }
];

interface DBState {
  patients: Patient[];
  doctors: Doctor[];
  appointments: Appointment[];
  admins: Admin[];
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
    },
    operationType,
    path
  };
  console.error('Firestore Error Details: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Declare firestore DB initialized
let firestoreDB: any = null;

try {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const app = initializeApp(firebaseConfig);
    firestoreDB = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    console.log("Firebase Firestore initialized successfully to database ID:", firebaseConfig.firestoreDatabaseId);
  } else {
    console.warn("firebase-applet-config.json not found. Operating in local-only fallback mode.");
  }
} catch (error) {
  console.error("Failed to parse firebase-applet-config.json or initialize Firebase:", error);
}

export class DBStore {
  private state: DBState = {
    patients: [],
    doctors: [],
    appointments: [],
    admins: []
  };

  constructor() {
    this.load();
  }

  private load() {
    // 1. First, load seed data as local fallback
    this.loadLocalFallback();

    // 2. If firestore is initialized, start the Firestore replication and listeners
    if (firestoreDB) {
      this.initFirebase();
    }
  }

  private loadLocalFallback() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      if (fs.existsSync(DATA_FILE)) {
        const fileContent = fs.readFileSync(DATA_FILE, 'utf8');
        this.state = JSON.parse(fileContent);
      } else {
        // Initialize with default seeds
        this.state = {
          patients: DEFAULT_PATIENTS,
          doctors: DEFAULT_DOCTORS,
          appointments: DEFAULT_APPOINTMENTS,
          admins: DEFAULT_ADMINS
        };
        this.saveLocal();
      }
    } catch (error) {
      console.error('Error loading fallback local database file', error);
      this.state = {
        patients: DEFAULT_PATIENTS,
        doctors: DEFAULT_DOCTORS,
        appointments: DEFAULT_APPOINTMENTS,
        admins: DEFAULT_ADMINS
      };
    }
  }

  private saveLocal() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.state, null, 2), 'utf8');
    } catch (error) {
      console.error('Error saving fallback data to local file', error);
    }
  }

  private async initFirebase() {
    try {
      // Fetch initial and seed if empty
      const patientsCol = collection(firestoreDB, 'patients');
      let patientsSnap;
      try {
        patientsSnap = await getDocs(patientsCol);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'patients');
        return;
      }

      if (patientsSnap.empty) {
        console.log("Seeding default patients to Firestore...");
        for (const p of DEFAULT_PATIENTS) {
          try {
            await setDoc(doc(firestoreDB, 'patients', p.patient_id), p);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `patients/${p.patient_id}`);
          }
        }
      }

      const doctorsCol = collection(firestoreDB, 'doctors');
      let doctorsSnap;
      try {
        doctorsSnap = await getDocs(doctorsCol);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'doctors');
        return;
      }

      if (doctorsSnap.empty) {
        console.log("Seeding default doctors to Firestore...");
        for (const d of DEFAULT_DOCTORS) {
          try {
            await setDoc(doc(firestoreDB, 'doctors', d.doctor_id), d);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `doctors/${d.doctor_id}`);
          }
        }
      }

      const adminsCol = collection(firestoreDB, 'admins');
      let adminsSnap;
      try {
        adminsSnap = await getDocs(adminsCol);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'admins');
        return;
      }

      if (adminsSnap.empty) {
        console.log("Seeding default admins to Firestore...");
        for (const a of DEFAULT_ADMINS) {
          try {
            await setDoc(doc(firestoreDB, 'admins', a.admin_id), a);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `admins/${a.admin_id}`);
          }
        }
      }

      const appointmentsCol = collection(firestoreDB, 'appointments');
      let appointmentsSnap;
      try {
        appointmentsSnap = await getDocs(appointmentsCol);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'appointments');
        return;
      }

      if (appointmentsSnap.empty) {
        console.log("Seeding default appointments to Firestore...");
        for (const apt of DEFAULT_APPOINTMENTS) {
          try {
            await setDoc(doc(firestoreDB, 'appointments', apt.appointment_id), apt);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `appointments/${apt.appointment_id}`);
          }
        }
      }

      // Realtime snapshots synchronization
      onSnapshot(collection(firestoreDB, 'patients'), (snap) => {
        const list: Patient[] = [];
        snap.forEach(d => list.push(d.data() as Patient));
        this.state.patients = list;
        this.saveLocal();
      }, (err) => {
        console.error("Firestore onSnapshot error (patients):", err);
      });

      onSnapshot(collection(firestoreDB, 'doctors'), (snap) => {
        const list: Doctor[] = [];
        snap.forEach(d => list.push(d.data() as Doctor));
        this.state.doctors = list;
        this.saveLocal();
      }, (err) => {
        console.error("Firestore onSnapshot error (doctors):", err);
      });

      onSnapshot(collection(firestoreDB, 'admins'), (snap) => {
        const list: Admin[] = [];
        snap.forEach(d => list.push(d.data() as Admin));
        this.state.admins = list;
        this.saveLocal();
      }, (err) => {
        console.error("Firestore onSnapshot error (admins):", err);
      });

      onSnapshot(collection(firestoreDB, 'appointments'), (snap) => {
        const list: Appointment[] = [];
        snap.forEach(d => list.push(d.data() as Appointment));
        this.state.appointments = list;
        this.saveLocal();
      }, (err) => {
        console.error("Firestore onSnapshot error (appointments):", err);
      });

    } catch (err) {
      console.error("Error coordinating Firestore initialization:", err);
    }
  }

  // Patients Table
  getPatients(): Patient[] {
    return this.state.patients;
  }

  getPatientById(id: string): Patient | undefined {
    return this.state.patients.find(p => p.patient_id === id);
  }

  getPatientByEmail(email: string): Patient | undefined {
    return this.state.patients.find(p => p.email.toLowerCase() === email.toLowerCase());
  }

  registerPatient(fullName: string, email: string, phone: string, passwordPlain: string): Patient {
    const existing = this.getPatientByEmail(email);
    if (existing) {
      throw new Error('A patient with this email already exists.');
    }

    const newPatient: Patient = {
      patient_id: 'patient-' + Date.now(),
      full_name: fullName,
      email: email,
      phone: phone,
      password_hash: hashPassword(passwordPlain),
      created_at: new Date().toISOString()
    };

    this.state.patients.push(newPatient);
    this.saveLocal();

    if (firestoreDB) {
      setDoc(doc(firestoreDB, 'patients', newPatient.patient_id), newPatient)
        .catch(err => handleFirestoreError(err, OperationType.CREATE, `patients/${newPatient.patient_id}`));
    }

    return newPatient;
  }

  // Doctors Table
  getDoctors(): Doctor[] {
    return this.state.doctors;
  }

  getDoctorById(id: string): Doctor | undefined {
    return this.state.doctors.find(d => d.doctor_id === id);
  }

  addDoctor(name: string, specialization: string, days: string[], slots: string[], photoUrl?: string): Doctor {
    const newDoctor: Doctor = {
      doctor_id: 'doc-' + Date.now(),
      doctor_name: name,
      specialization: specialization,
      available_days: days,
      available_slots: slots,
      photo_url: photoUrl || 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400'
    };
    
    this.state.doctors.push(newDoctor);
    this.saveLocal();

    if (firestoreDB) {
      setDoc(doc(firestoreDB, 'doctors', newDoctor.doctor_id), newDoctor)
        .catch(err => handleFirestoreError(err, OperationType.CREATE, `doctors/${newDoctor.doctor_id}`));
    }

    return newDoctor;
  }

  editDoctor(doctor_id: string, name: string, specialization: string, days: string[], slots: string[], photoUrl?: string): Doctor {
    const docIndex = this.state.doctors.findIndex(d => d.doctor_id === doctor_id);
    if (docIndex === -1) {
      throw new Error('Doctor not found');
    }

    const updatedDoctor: Doctor = {
      ...this.state.doctors[docIndex],
      doctor_name: name,
      specialization: specialization,
      available_days: days,
      available_slots: slots,
      photo_url: photoUrl || this.state.doctors[docIndex].photo_url
    };

    this.state.doctors[docIndex] = updatedDoctor;
    this.saveLocal();

    if (firestoreDB) {
      setDoc(doc(firestoreDB, 'doctors', doctor_id), updatedDoctor)
        .catch(err => handleFirestoreError(err, OperationType.UPDATE, `doctors/${doctor_id}`));
    }

    return updatedDoctor;
  }

  deleteDoctor(doctor_id: string): void {
    const originalLength = this.state.doctors.length;
    this.state.doctors = this.state.doctors.filter(d => d.doctor_id !== doctor_id);
    if (this.state.doctors.length === originalLength) {
      throw new Error('Doctor not found');
    }
    
    // Also cancel any upcoming appointments for deleted doctor
    this.state.appointments = this.state.appointments.map(apt => {
      if (apt.doctor_id === doctor_id && apt.status === 'Upcoming') {
        const cancelled = { ...apt, status: 'Cancelled' as const };
        if (firestoreDB) {
          setDoc(doc(firestoreDB, 'appointments', apt.appointment_id), cancelled)
            .catch(err => handleFirestoreError(err, OperationType.UPDATE, `appointments/${apt.appointment_id}`));
        }
        return cancelled;
      }
      return apt;
    });

    this.saveLocal();

    if (firestoreDB) {
      deleteDoc(doc(firestoreDB, 'doctors', doctor_id))
        .catch(err => handleFirestoreError(err, OperationType.DELETE, `doctors/${doctor_id}`));
    }
  }

  // Appointments Table
  getAppointments(): Appointment[] {
    return this.state.appointments;
  }

  bookAppointment(patient_id: string, doctor_id: string, date: string, time: string): Appointment {
    // 1. Verify doctor exists
    const doctor = this.getDoctorById(doctor_id);
    if (!doctor) {
      throw new Error('Doctor does not exist.');
    }

    // 2. Prevent Double Booking for the Doctor
    const doctorConflicting = this.state.appointments.some(apt => 
      apt.doctor_id === doctor_id && 
      apt.appointment_date === date && 
      apt.appointment_time === time && 
      apt.status === 'Upcoming'
    );
    if (doctorConflicting) {
      throw new Error(`The selected doctor is already booked for ${time} on ${date}. Please select another time slot.`);
    }

    // 3. Prevent Double Booking for the Patient
    const patientConflicting = this.state.appointments.some(apt => 
      apt.patient_id === patient_id && 
      apt.appointment_date === date && 
      apt.appointment_time === time && 
      apt.status === 'Upcoming'
    );
    if (patientConflicting) {
      throw new Error(`You already have another appointment scheduled at ${time} on ${date}.`);
    }

    // Create the booking
    const newAppointment: Appointment = {
      appointment_id: 'apt-' + Date.now(),
      patient_id,
      doctor_id,
      appointment_date: date,
      appointment_time: time,
      status: 'Upcoming'
    };

    this.state.appointments.push(newAppointment);
    this.saveLocal();

    if (firestoreDB) {
      setDoc(doc(firestoreDB, 'appointments', newAppointment.appointment_id), newAppointment)
        .catch(err => handleFirestoreError(err, OperationType.CREATE, `appointments/${newAppointment.appointment_id}`));
    }

    return newAppointment;
  }

  cancelAppointment(appointment_id: string, user_id: string, isAdmin: boolean): Appointment {
    const aptIndex = this.state.appointments.findIndex(a => a.appointment_id === appointment_id);
    if (aptIndex === -1) {
      throw new Error('Appointment not found.');
    }

    const apt = this.state.appointments[aptIndex];
    if (!isAdmin && apt.patient_id !== user_id) {
      throw new Error('Unauthorized to cancel this appointment.');
    }

    if (apt.status !== 'Upcoming') {
      throw new Error(`Appointment cannot be cancelled as status is already '${apt.status}'.`);
    }

    const cancelledApt = { ...this.state.appointments[aptIndex], status: 'Cancelled' as const };
    this.state.appointments[aptIndex] = cancelledApt;
    this.saveLocal();

    if (firestoreDB) {
      setDoc(doc(firestoreDB, 'appointments', appointment_id), cancelledApt)
        .catch(err => handleFirestoreError(err, OperationType.UPDATE, `appointments/${appointment_id}`));
    }

    return cancelledApt;
  }

  // Admins Table
  getAdminByUsername(username: string): Admin | undefined {
    return this.state.admins.find(a => a.username.toLowerCase() === username.toLowerCase());
  }

  loginAdmin(username: string, passwordPlain: string): Admin {
    const admin = this.getAdminByUsername(username);
    if (!admin || admin.password_hash !== hashPassword(passwordPlain)) {
      throw new Error('Invalid Admin username or password.');
    }
    return admin;
  }
}

export const db = new DBStore();
