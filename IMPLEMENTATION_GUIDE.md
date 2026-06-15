# WellCare Hospital - Implementation Guide

## NEW FEATURES IMPLEMENTATION SUMMARY

This document describes the new features implemented for the WellCare Hospital Appointment Management System.

---

## 1. SYMPTOM-BASED DOCTOR RECOMMENDATION SYSTEM

### Overview
Patients can describe their symptoms (via text or voice) and receive AI-powered doctor recommendations based on their symptoms.

### Database Changes
Run `db/migration-new-features.sql` to create:
- `specialties` table - Medical specialties
- `symptoms` table - Common symptoms
- `symptom_specialty_mapping` table - Links symptoms to specialties
- Updated `doctors` table with `specialty_id` foreign key

### Backend API

**GET /api/symptoms**
- Returns all available symptoms
- No authentication required

**POST /api/symptoms/recommend**
- Request: `{ symptoms: string[] }`
- Response: `{ recommendedSpecialty: string, recommendedDoctors: Doctor[] }`
- Logic: Matches symptoms to specialties, finds most common specialty, returns doctors

### Frontend Component
**File:** `src/components/SymptomDoctorRecommendation.tsx`

**Features:**
- Symptom selection pills
- Voice input using Web Speech API
- Real-time symptom matching
- Doctor recommendation display
- Direct booking integration

**Voice Support:**
- Uses browser Web Speech API
- Chrome/Edge: Full support
- Firefox/Safari: Limited support
- Fallback to manual selection

---

## 2. AI CHATBOT INTEGRATION

### Overview
AI-powered chatbot assistant for hospital information, appointment guidance, and general queries.

### Backend API

**POST /api/chat**
- Request: `{ message: string }`
- Response: `{ reply: string }`
- Uses Google Gemini (gemini-1.5-flash)
- Requires GEMINI_API_KEY in .env

### Frontend Component
**File:** `src/components/ChatbotWidget.tsx`

**Features:**
- Floating chat button (bottom-right)
- Expandable chat window
- Message history
- Typing indicator
- Minimize/maximize
- Responsive design

---

## 3. MEDICINE REMINDER SYSTEM

### Overview
Patients can set medication reminders with optional email notifications.

### Database Changes
Run `db/migration-new-features.sql` to create:
- `medicine_reminders` table with patient_id, medicine_name, dosage, reminder_time, start_date, end_date, email_enabled

### Backend API

**GET /api/medicine-reminders**
- Requires authentication
- Returns patient's reminders

**POST /api/medicine-reminders**
- Requires authentication
- Creates new reminder
- Request: `{ medicine_name, dosage, reminder_time, start_date, end_date, email_enabled }`

**PUT /api/medicine-reminders/:id**
- Requires authentication
- Updates existing reminder

**DELETE /api/medicine-reminders/:id**
- Requires authentication
- Deletes reminder

### Email Scheduler
- Uses node-cron to check every minute
- Sends email reminders at scheduled times
- Requires email configuration in .env

### Frontend Component
**File:** `src/components/MedicineReminders.tsx`

**Features:**
- CRUD operations for reminders
- Email toggle
- Date/time pickers
- Responsive grid layout

---

## 4. VOICE SUPPORT FOR SYMPTOM ENTRY

### Implementation
Integrated into SymptomDoctorRecommendation component using Web Speech API.

**Browser Support:**
- Chrome/Edge: Full support
- Firefox: Partial support
- Safari: Partial support
- Mobile: Varies by browser

**Fallback:**
Manual symptom selection always available.

---

## DEPLOYMENT INSTRUCTIONS

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Google Gemini API key (for chatbot)
- SMTP email server (for reminders)

### Installation Steps

1. **Install Dependencies**
```bash
npm install
```

2. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your values
```

3. **Setup Database**
```bash
# Create database
mysql -u root -p
CREATE DATABASE wellcare_hospital_db;

# Run initial schema
mysql -u root -p wellcare_hospital_db < db/database.sql

# Run migration for new features
mysql -u root -p wellcare_hospital_db < db/migration-new-features.sql
```

4. **Start Development Server**
```bash
npm run dev
```

5. **Build for Production**
```bash
npm run build
npm run start
```

---

## ENVIRONMENT VARIABLES

Required variables in `.env`:

```env
# Database
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=wellcare_hospital_db

# Google Gemini (for chatbot)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-1.5-flash

# Email (for medicine reminders)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=noreply@wellcarehospital.com
```

---

## API DOCUMENTATION

### Authentication
Most endpoints require Bearer token in Authorization header:
```
Authorization: Bearer {patient_id or admin_id}
```

### New Endpoints

**Symptom Recommendation**
- `GET /api/symptoms` - Get all symptoms
- `POST /api/symptoms/recommend` - Get doctor recommendations

**Medicine Reminders**
- `GET /api/medicine-reminders` - Get patient reminders
- `POST /api/medicine-reminders` - Create reminder
- `PUT /api/medicine-reminders/:id` - Update reminder
- `DELETE /api/medicine-reminders/:id` - Delete reminder

**Chatbot**
- `POST /api/chat` - Send message to AI assistant

---

## TESTING

### Manual Testing Steps

1. **Symptom Recommendation**
   - Navigate to "Symptom Check"
   - Select symptoms manually or use voice
   - Verify doctor recommendations
   - Test booking from recommendations

2. **Chatbot**
   - Click floating chat button
   - Send test messages
   - Verify AI responses
   - Test various question types

3. **Medicine Reminders**
   - Login as patient
   - Navigate to "My Reminders"
   - Create, edit, delete reminders
   - Test email notifications (requires email setup)

4. **Voice Input**
   - Test in Chrome/Edge
   - Test symptom recognition
   - Verify fallback in unsupported browsers

---

## SECURITY CONSIDERATIONS

1. **Password Hashing**
   - Currently uses SHA-256 (should upgrade to bcrypt)
   - No salt used (security concern)

2. **Authentication**
   - Simple token-based (not JWT)
   - No token expiration
   - Consider implementing JWT with refresh tokens

3. **SQL Injection**
   - Uses prepared statements
   - Parameterized queries in mysqlStore.ts

4. **API Keys**
   - Store in environment variables
   - Never commit to git
   - Rotate regularly

5. **Email Security**
   - Use app-specific passwords
   - Enable TLS/SSL
   - Validate email addresses

---

## TROUBLESHOOTING

### Common Issues

**Database Connection Failed**
- Check MySQL is running
- Verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD
- Ensure database exists

**Gemini API Errors**
- Verify GEMINI_API_KEY is valid
- Check API quota/billing
- Ensure network connectivity

**Email Not Sending**
- Verify SMTP credentials
- Check EMAIL_HOST, EMAIL_PORT
- Ensure app password (not regular password) for Gmail
- Check firewall settings

**Voice Recognition Not Working**
- Use Chrome or Edge
- Check microphone permissions
- Verify HTTPS (required for voice in some browsers)

---

## ARCHITECTURE DIAGRAMS

### System Architecture
```
┌─────────────────────────────────────────────────────────┐
│                     React Frontend                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Navbar     │  │   Components  │  │   Chatbot    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│                  Express.js Backend                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Routes     │  │ Middleware   │  │   Services   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                            │                              │
│                            ▼                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   MySQL      │  │   Gemini     │  │   Nodemailer │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Data Flow: Symptom Recommendation
```
User → Select Symptoms → POST /api/symptoms/recommend
                              ↓
                    MySQLStore.recommendDoctorsBySymptoms()
                              ↓
                    Query symptom_specialty_mapping
                              ↓
                    Find most common specialty
                              ↓
                    Query doctors by specialty
                              ↓
                    Return recommended doctors
                              ↓
                    Display to user with booking option
```

### Data Flow: Medicine Reminder Email
```
Cron Job (every minute)
         ↓
MySQLStore.getDueReminders()
         ↓
Query medicine_reminders with current time
         ↓
For each due reminder:
         ↓
Nodemailer.sendEmail()
         ↓
Send email to patient
         ↓
Log success/failure
```

---

## FILE STRUCTURE

### New Files Created
```
src/
├── components/
│   ├── SymptomDoctorRecommendation.tsx  # Symptom-based doctor recommendation
│   ├── MedicineReminders.tsx            # Medicine reminder CRUD
│   └── ChatbotWidget.tsx                # AI chatbot widget

db/
└── migration-new-features.sql          # Database migration for new features

IMPLEMENTATION_GUIDE.md                 # This file
TECHNICAL_ANALYSIS.md                   # Existing system analysis
```

### Modified Files
```
package.json                            # Added dependencies
server.ts                               # Added API routes and cron job
src/types.ts                            # Added new type definitions
src/db/mysqlStore.ts                    # Added database methods
src/App.tsx                             # Integrated new components
src/components/Navbar.tsx               # Added navigation items
.env.example                            # Added new environment variables
```

---

## PERFORMANCE CONSIDERATIONS

1. **Database Queries**
   - Use indexes on frequently queried columns
   - Consider connection pooling (already implemented)
   - Monitor slow queries

2. **API Response Time**
   - Gemini API may add latency (~1-3 seconds)
   - Implement caching for static data (symptoms, specialties)
   - Consider loading states for better UX

3. **Email Sending**
   - Batch emails if sending many at once
   - Use queue system for production
   - Implement retry logic for failed emails

---

## FUTURE ENHANCEMENTS

1. **Authentication**
   - Implement JWT with refresh tokens
   - Add password reset functionality
   - Two-factor authentication

2. **Symptom System**
   - Add more symptoms and mappings
   - Implement severity levels
   - Add symptom history tracking

3. **Chatbot**
   - Add context awareness
   - Implement conversation memory
   - Add multi-language support

4. **Medicine Reminders**
   - Add push notifications
   - Integrate with pharmacy systems
   - Add medication interaction checks

5. **General**
   - Add analytics dashboard
   - Implement audit logging
   - Add data export functionality

---

## SUPPORT

For issues or questions:
1. Check this documentation
2. Review error logs
3. Verify environment configuration
4. Test database connectivity
5. Check API key validity

---

## LICENSE

© 2026 WellCare Hospital Ltd. All rights reserved.
