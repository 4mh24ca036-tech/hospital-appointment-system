# WellCare Hospital - Complete Technical Analysis

## PART 1: EXISTING PROJECT ANALYSIS

### 1. FRONTEND ANALYSIS

#### Framework/Library Used
- **React 19** - UI framework with TypeScript
- **Vite 6.2.3** - Build tool and development server
- **TailwindCSS 4.1.14** - Utility-first CSS framework
- **Lucide React 0.546.0** - Icon library
- **Motion 12.23.24** - Animation library

#### Folder Structure
```
src/
├── components/
│   ├── AboutUs.tsx          - About page component
│   ├── AdminPortal.tsx     - Admin dashboard
│   ├── ContactUs.tsx        - Contact page
│   ├── DoctorDirectory.tsx  - Doctor listing page
│   ├── Hero.tsx            - Homepage hero section
│   ├── Navbar.tsx          - Navigation component
│   └── PatientPortal.tsx   - Patient dashboard
├── db/
│   ├── mysqlStore.ts       - Database operations
│   └── store.ts           - Alternative store (Firebase)
├── App.tsx                - Main application component
├── index.css              - Global styles
├── main.tsx               - Application entry point
└── types.ts               - TypeScript type definitions
```

#### Routing System
- **Client-side routing** using React state (`currentTab`)
- No external routing library (React Router not used)
- Tab-based navigation: home, about, doctors, contact, patient-portal, admin-portal
- State managed in `App.tsx` and passed down via props

#### Components
- **App.tsx** - Root component with routing logic and state management
- **Navbar.tsx** - Navigation with responsive mobile menu
- **Hero.tsx** - Homepage hero section
- **AboutUs.tsx** - About page content
- **DoctorDirectory.tsx** - Doctor listing with search and filters
- **ContactUs.tsx** - Contact form and information
- **PatientPortal.tsx** - Patient authentication and dashboard
- **AdminPortal.tsx** - Admin authentication and dashboard

#### State Management
- **React Hooks** (useState, useEffect) for local component state
- **Prop drilling** for passing state down component tree
- **localStorage** for session persistence
- No global state management library (Redux, Context API not used)

#### API Integration
- **Fetch API** for all HTTP requests
- RESTful endpoints:
  - `/api/auth/register` - Patient registration
  - `/api/auth/login` - Patient login
  - `/api/auth/admin-login` - Admin login
  - `/api/doctors` - Get/Add doctors
  - `/api/patients` - Get patients (admin only)
  - `/api/appointments` - Get/Book appointments
  - `/api/reports` - Get reports (admin only)

#### Forms and Validation
- **Controlled components** for form inputs
- **Client-side validation** (required fields, email format)
- **HTML5 validation** attributes
- Custom validation for doctor availability and appointment conflicts

#### UI Libraries
- **TailwindCSS** - Styling and responsive design
- **Lucide React** - Icons
- **Motion** - Animations (fade-in effects)

#### Authentication Pages
- **PatientPortal.tsx** - Login/Register tabs
- **AdminPortal.tsx** - Admin login form
- Session management via localStorage

#### Appointment Pages
- **PatientPortal.tsx** - Booking form with doctor selection
- Date/time picker with availability validation
- Appointment list with upcoming/past sections
- Cancellation functionality

#### Dashboard Pages
- **PatientPortal.tsx** - Patient dashboard with appointments
- **AdminPortal.tsx** - Admin dashboard with:
  - Reports (statistics, doctor rankings, specialty demand)
  - Doctor management (add/edit/delete)
  - Patient registry
  - Appointments board

#### Architecture Diagram
```
┌─────────────────────────────────────────────────────────┐
│                     React App (App.tsx)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Navbar     │  │   Hero       │  │  Components  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│              Express.js Backend (server.ts)              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Routes     │  │ Middleware   │  │  Controllers │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│              MySQL Database (mysqlStore.ts)              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Patients   │  │   Doctors    │  │ Appointments │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
```

#### Data Flow Explanation
1. User interacts with UI components
2. Component state updates via React hooks
3. API calls made via fetch to Express backend
4. Backend processes requests and queries MySQL
5. Data returned to frontend and component state updated
6. UI re-renders with new data

#### Component Hierarchy
```
App
├── Navbar
├── Hero
├── AboutUs
├── DoctorDirectory
├── ContactUs
├── PatientPortal
│   ├── LoginForm
│   ├── RegisterForm
│   ├── BookingForm
│   └── AppointmentList
└── AdminPortal
    ├── AdminLoginForm
    ├── ReportsDashboard
    ├── DoctorManagement
    ├── PatientRegistry
    └── AppointmentsBoard
```

---

### 2. BACKEND ANALYSIS

#### Runtime Environment
- **Node.js** with TypeScript
- **Express.js 4.21.2** - Web framework
- **MySQL2 3.22.5** - Database driver
- **tsx 4.21.0** - TypeScript execution

#### Framework
- **Express.js** - RESTful API framework
- Single-file architecture (server.ts)
- Middleware for JSON parsing, authentication, error handling

#### API Architecture
- **RESTful API** design
- JSON request/response format
- Token-based authentication (Bearer token)
- Role-based access control (patient/admin)

#### Controllers
- Integrated in server.ts (no separate controller files)
- Route handlers directly in Express route definitions
- Async/await pattern with error handling

#### Services
- **MySQLStore class** in mysqlStore.ts
- Database operations abstracted in service layer
- Methods: getPatients, getDoctors, bookAppointment, etc.

#### Middleware
- **express.json()** - JSON body parser
- **express.urlencoded()** - URL-encoded parser
- **authenticate()** - Authentication middleware
- **requireAdmin()** - Admin-only guard
- **asyncHandler()** - Async error wrapper

#### Authentication Implementation
- **Token-based authentication** (not JWT)
- Token = patient_id or admin_id
- Bearer token in Authorization header
- Session stored in localStorage on frontend
- SHA-256 password hashing

#### Error Handling
- Global error handler in Express
- try-catch blocks in async handlers
- Custom error messages
- HTTP status codes (400, 401, 403, 500)

#### Validation
- Request body validation in route handlers
- Required field checks
- Email format validation
- Appointment conflict detection
- Doctor availability validation

#### Email Services
- **Not implemented** in current system
- No email notifications for appointments

#### Database Integration
- **MySQL2 promise wrapper**
- Connection pooling (10 connections)
- Prepared statements for SQL injection prevention
- Transaction support (not currently used)

#### API Flow Diagram
```
Client Request
    │
    ▼
Express Middleware (JSON parser)
    │
    ▼
Authentication Middleware (Bearer token)
    │
    ▼
Route Handler (Controller)
    │
    ▼
Service Layer (MySQLStore)
    │
    ▼
MySQL Database
    │
    ▼
Response (JSON)
```

#### Request Lifecycle Explanation
1. Client sends HTTP request with Bearer token
2. Express parses JSON body
3. Authentication middleware verifies token
4. Route handler processes request
5. Service layer executes database query
6. MySQL returns data
7. Response formatted and sent to client
8. Client updates UI with response data

---

### 3. DATABASE ANALYSIS

#### Database Type
- **MySQL** (wellcare_hospital_db)
- InnoDB engine with foreign key constraints
- UTF8MB4 character set for Unicode support

#### Tables

##### patients
```sql
patient_id (PK, varchar(50))
full_name (varchar(100))
email (varchar(100), UNIQUE)
phone (varchar(30))
address_line1 (varchar(150))
address_line2 (varchar(150), NULL)
city (varchar(80))
state (varchar(80))
postal_code (varchar(20))
country (varchar(80), DEFAULT 'India')
password_hash (varchar(256))
created_at (timestamp)
```

##### doctors
```sql
doctor_id (PK, varchar(50))
doctor_name (varchar(100))
specialization (varchar(100))
available_days (text, JSON array)
available_slots (text, JSON array)
photo_url (text, NULL)
```

##### appointments
```sql
appointment_id (PK, varchar(50))
patient_id (FK → patients.patient_id)
doctor_id (FK → doctors.doctor_id)
appointment_date (date)
appointment_time (varchar(20))
status (enum: 'Upcoming', 'Completed', 'Cancelled')
```

##### admins
```sql
admin_id (PK, varchar(50))
username (varchar(50), UNIQUE)
email (varchar(100), UNIQUE)
address_line1 (varchar(150))
address_line2 (varchar(150), NULL)
city (varchar(80))
state (varchar(80))
postal_code (varchar(20))
country (varchar(80), DEFAULT 'India')
password_hash (varchar(256))
```

#### Relationships
- **appointments.patient_id** → **patients.patient_id** (CASCADE DELETE)
- **appointments.doctor_id** → **doctors.doctor_id** (CASCADE DELETE)

#### Primary Keys
- patients: patient_id
- doctors: doctor_id
- appointments: appointment_id
- admins: admin_id

#### Foreign Keys
- appointments.patient_id → patients.patient_id
- appointments.doctor_id → doctors.doctor_id

#### Constraints
- UNIQUE: patients.email, admins.username, admins.email
- NOT NULL: All required fields
- DEFAULT: country = 'India', status = 'Upcoming'
- ENUM: status in appointments

#### Indexes
- PRIMARY KEY on all tables
- UNIQUE index on email fields
- FOREIGN KEY indexes automatically created

#### ER Diagram
```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   patients   │1       *│ appointments │*       1│   doctors    │
├──────────────┤         ├──────────────┤         ├──────────────┤
│ patient_id  │◄────────│ patient_id   │────────►│ doctor_id    │
│ full_name    │         │ doctor_id    │         │ doctor_name  │
│ email        │         │ appointment_ │         │ specialization│
│ password_hash│         │   date       │         │ available_   │
│ ...          │         │ appointment_ │         │   days       │
└──────────────┘         │   time       │         │ available_   │
                          │ status       │         │   slots      │
                          └──────────────┘         └──────────────┘

┌──────────────┐
│    admins    │
├──────────────┤
│ admin_id     │
│ username     │
│ password_hash│
│ ...          │
└──────────────┘
```

#### Complete Database Schema Documentation
See `db/database.sql` for complete schema with seed data.

---

### 4. AUTHENTICATION ANALYSIS

#### Registration Flow
1. User fills registration form (name, email, phone, password)
2. Frontend validates required fields
3. POST /api/auth/register with user data
4. Backend checks if email already exists
5. Password hashed with SHA-256
6. Patient record inserted into database
7. Returns user data with patient_id
8. Frontend stores session in localStorage
9. User redirected to patient dashboard

#### Login Flow
1. User fills login form (email, password)
2. POST /api/auth/login with credentials
3. Backend queries patient by email
4. Password hash compared with stored hash
5. If match, returns user data with patient_id
6. Frontend stores session in localStorage
7. User redirected to patient dashboard

#### Password Hashing
- **SHA-256** cryptographic hash function
- Implemented in mysqlStore.ts: `hashPassword()`
- No salt (security concern - should use bcrypt)
- Hash stored in password_hash field

#### JWT Implementation
- **NOT IMPLEMENTED** - Uses simple token-based auth
- Token = patient_id or admin_id
- Sent in Authorization header: `Bearer {patient_id}`
- No expiration time
- No refresh tokens

#### Session Management
- **localStorage** for session persistence
- Session object: `{ type, id, nameOrUsername, email }`
- Session restored on page load from localStorage
- Logout clears localStorage and redirects to home

#### Authorization Roles
- **Patient** - Can book/view own appointments
- **Admin** - Full access to all data and management
- Role determined by token prefix (admin- for admins)

#### Protected Routes
- `/api/appointments` - Requires authentication
- `/api/patients` - Requires admin authentication
- `/api/reports` - Requires admin authentication
- Doctor management - Requires admin authentication

#### Authentication Sequence Diagram
```
User          Frontend         Backend         Database
 │              │                │                │
 │─Register─────▶│                │                │
 │              │─POST /register─▶│                │
 │              │                │─SELECT email──▶│
 │              │                │◀─result────────│
 │              │                │─INSERT patient─▶│
 │              │                │◀─success───────│
 │              │◀─user data─────│                │
 │◀─success─────│                │                │
 │              │                │                │
 │─Login────────▶│                │                │
 │              │─POST /login───▶│                │
 │              │                │─SELECT email──▶│
 │              │                │◀─patient data──│
 │              │                │─compare hash───│
 │              │◀─user data─────│                │
 │◀─redirect────│                │                │
 │              │                │                │
 │─API Request─▶│                │                │
 │              │─Bearer token──▶│                │
 │              │                │─validate token─│
 │              │                │─process request│
 │              │◀─data──────────│                │
 │◀─display─────│                │                │
```

---

### 5. APPOINTMENT BOOKING ANALYSIS

#### Doctor Listing Process
1. GET /api/doctors fetches all doctors
2. Data stored in component state
3. DoctorDirectory component displays grid of doctors
4. Search and filter functionality
5. Each doctor card shows: name, specialization, availability

#### Doctor Availability Retrieval
- Available days stored as JSON array in doctors table
- Available slots stored as JSON array in doctors table
- Frontend parses JSON and displays
- Booking form validates selected date against available days

#### Slot Generation
- Pre-defined slots in admin form
- Common slots: 09:00 AM to 05:00 PM
- Stored as JSON array in database
- No dynamic slot generation based on calendar

#### Appointment Creation
1. Patient selects doctor, date, and time
2. Frontend validates date matches doctor's available days
3. POST /api/appointments with booking data
4. Backend checks for conflicts:
   - Doctor already booked at that time
   - Patient already has appointment at that time
5. If no conflicts, insert appointment record
6. Return confirmation with appointment details
7. Display receipt to user

#### Appointment Confirmation
- Confirmation receipt displayed after booking
- Shows: appointment ID, doctor name, date, time
- Reference code for verification
- User can dismiss receipt to return to dashboard

#### Cancellation Process
1. Patient views upcoming appointments
2. Clicks "Cancel" button
3. Confirmation dialog shown
4. POST /api/appointments/:id/cancel
5. Backend verifies:
   - Appointment exists
   - User owns appointment (or is admin)
   - Status is 'Upcoming'
6. Update status to 'Cancelled'
7. Refresh appointment list

#### Appointment Booking Flow Diagram
```
Patient          Frontend         Backend         Database
 │                 │                │                │
 │─View Doctors───▶│                │                │
 │                 │─GET /doctors──▶│                │
 │                 │                │─SELECT doctors│
 │                 │                │◀─doctor list───│
 │                 │◀─data──────────│                │
 │◀─display────────│                │                │
 │                 │                │                │
 │─Select Doctor──▶│                │                │
 │─Select Date────▶│                │                │
 │─Select Time────▶│                │                │
 │                 │                │                │
 │─Book───────────▶│                │                │
 │                 │─POST /appoint.─▶│                │
 │                 │                │─check conflicts│
 │                 │                │─SELECT apt.────▶│
 │                 │                │◀─result────────│
 │                 │                │─INSERT apt.────▶│
 │                 │                │◀─success───────│
 │                 │◀─confirmation──│                │
 │◀─receipt────────│                │                │
 │                 │                │                │
 │─Cancel─────────▶│                │                │
 │                 │─POST /cancel───▶│                │
 │                 │                │─UPDATE status──▶│
 │                 │                │◀─success───────│
 │                 │◀─success───────│                │
 │◀─refreshed list─│                │                │
```

---

## END OF PART 1 ANALYSIS
