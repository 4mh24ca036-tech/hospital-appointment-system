# WellCare Hospital - Production Testing Guide

## PHASE 1: DOCTOR RECOMMENDATION SYSTEM TESTING

### Test 1.1: Database Verification
```bash
# Run the doctor seeding migration
mysql -u root -p wellcare_hospital_db < db/migration-seed-doctors.sql

# Verify doctor count per specialty
mysql -u root -p wellcare_hospital_db -e "
SELECT s.specialty_name, COUNT(d.doctor_id) AS doctor_count
FROM specialties s
LEFT JOIN doctors d ON s.specialty_id = d.specialty_id
GROUP BY s.specialty_id, s.specialty_name
ORDER BY doctor_count;
"
```

**Expected Result:** All 15 specialties have at least 2 doctors

### Test 1.2: Recommendation Flow - Cardiology
```javascript
fetch('/api/symptoms/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: ['chest pain', 'shortness of breath'] })
})
  .then(r => r.json())
  .then(data => console.log(data));
```

**Expected Result:**
- recommendedSpecialty: 'Cardiology'
- recommendedDoctors: Array of 2+ doctors
- matchedSymptoms: ['chest pain', 'shortness of breath']

### Test 1.3: Recommendation Flow - All Specialties
Test each specialty with relevant symptoms:
- Pediatrics: fever, cough, sore throat
- Dermatology: skin rash, itching
- Orthopedics: joint pain, back pain
- Neurology: headache, migraine, dizziness
- General Medicine: fever, fatigue
- Oncology: (no direct symptoms, should default)
- Gastroenterology: abdominal pain, diarrhea
- Pulmonology: shortness of breath, cough
- Endocrinology: weight loss, frequent urination
- Nephrology: blood in urine, kidney pain
- Ophthalmology: blurred vision, eye pain
- ENT: ear pain, sore throat
- Psychiatry: depression, anxiety
- Rheumatology: joint pain, swelling

**Expected Result:** All specialties return doctors

---

## PHASE 2: MEDICINE REMINDER SYSTEM TESTING

### Test 2.1: Email Service Startup Validation
```bash
# Start the server
npm run dev
```

**Expected Console Output:**
```
[EMAIL] ✓ Email service connected successfully
[EMAIL] SMTP Host: smtp.gmail.com:587
[EMAIL] From: noreply@wellcarehospital.com
[CRON] ✓ Medicine reminder email scheduler started (runs every minute)
```

### Test 2.2: Test Email Endpoint
```bash
curl -X POST http://localhost:3000/api/reminders/test-email \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'
```

**Expected Result:**
```json
{
  "success": true,
  "message": "Test email sent successfully",
  "email": "test@example.com",
  "timestamp": "2026-06-13T..."
}
```

### Test 2.3: Create Medicine Reminder
```bash
curl -X POST http://localhost:3000/api/medicine-reminders \
  -H "Content-Type: application/json" \
  -d '{
    "medicine_name": "Aspirin",
    "dosage": "100mg",
    "reminder_time": "09:00",
    "start_date": "2026-06-14",
    "end_date": "2026-06-20",
    "email_enabled": true
  }'
```

**Expected Result:** Reminder created successfully

### Test 2.4: Email Delivery Test
1. Create a reminder with current time + 1 minute
2. Wait for cron job to trigger
3. Check console logs for email delivery

**Expected Console Output:**
```
[CRON] Found 1 due reminder(s) at 2026-06-13T...
[EMAIL] ✓ Reminder ID X: Email sent to patient@example.com
[EMAIL]   Medicine: Aspirin, Dosage: 100mg
[EMAIL]   Patient: John Doe
[EMAIL]   Execution time: 450ms
```

---

## PHASE 3: VOICE RECOGNITION TESTING

### Test 3.1: Real-Time Recognition
1. Navigate to Symptom Check page
2. Click "Start Voice Input"
3. Speak: "I have fever and headache"
4. Observe real-time transcript display

**Expected Result:**
- Live transcript appears while speaking
- Symptoms highlight in green as detected
- Symptoms auto-select without button click
- Recommendation button becomes active immediately

### Test 3.2: Continuous Mode
1. Click "Start Voice Input"
2. Speak: "I have fever"
3. Pause briefly
4. Continue: "and headache"
5. Continue: "and cough"

**Expected Result:**
- Recognition continues through pauses
- All symptoms detected and selected
- No need to restart recognition

### Test 3.3: Symptom Variations
Test common speech variations:
- "head ache" → headache
- "can't breathe" → shortness of breath
- "throwing up" → vomiting
- "tired" → fatigue

**Expected Result:** All variations correctly mapped to symptoms

---

## PHASE 4: END-TO-END INTEGRATION TESTING

### Test 4.1: Complete Patient Flow
1. Patient logs in
2. Navigates to Symptom Check
3. Uses voice input: "I have fever and cough"
4. Clicks "Get Doctor Recommendations"
5. Selects a doctor
6. Books appointment

**Expected Result:** Complete flow works without errors

### Test 4.2: Medicine Reminder Flow
1. Patient logs in
2. Navigates to Medicine Reminders
3. Adds reminder with email enabled
4. Verifies reminder saved
5. Waits for reminder time
6. Receives email

**Expected Result:** Complete flow works without errors

---

## PERFORMANCE BENCHMARKS

### Expected Response Times
- GET /api/symptoms: < 500ms
- POST /api/symptoms/recommend: < 1000ms
- POST /api/reminders/test-email: < 2000ms
- Voice recognition interim results: < 300ms
- Symptom matching: < 100ms

### Expected Console Logs
All operations should log with appropriate prefixes:
- [RECOMMENDATION] - Backend recommendation logic
- [API] - API endpoint calls
- [FRONTEND] - Frontend operations
- [VOICE] - Voice recognition events
- [EMAIL] - Email operations
- [CRON] - Cron job operations

---

## DEPLOYMENT CHECKLIST

- [ ] Database migrations applied
- [ ] Doctor seeding migration run
- [ ] Email service configured in .env
- [ ] SMTP credentials verified
- [ ] Cron job started
- [ ] Voice recognition tested in Chrome/Edge
- [ ] All specialty recommendations tested
- [ ] Email delivery tested
- [ ] Frontend reminder UI verified
- [ ] Performance benchmarks met
- [ ] Console logs verified
- [ ] Error handling tested

---

## SECURITY CONSIDERATIONS

### Email Configuration
- Use app-specific passwords for Gmail
- Never commit EMAIL_PASSWORD to version control
- Use environment variables for all credentials
- Enable TLS/SSL for email transmission

### Database
- Use prepared statements (already implemented)
- Validate all user inputs
- Implement rate limiting for API endpoints
- Use HTTPS in production

### Authentication
- Passwords hashed with SHA-256 (consider upgrading to bcrypt)
- Session tokens should expire
- Implement refresh token rotation

---

## MONITORING IN PRODUCTION

### Key Metrics to Monitor
- API response times
- Email delivery success rate
- Voice recognition accuracy
- Database query performance
- Error rates by endpoint

### Alert Thresholds
- API response time > 2000ms
- Email delivery failure rate > 5%
- Database connection failures
- Unhandled exceptions

### Log Aggregation
- Centralize logs using ELK stack or similar
- Set up alerts for error patterns
- Monitor cron job execution
- Track email delivery statistics
