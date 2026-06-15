# WellCare Hospital - End-to-End Testing Procedure

## Symptom-Based Doctor Recommendation System Testing

### Prerequisites
- MySQL database running
- Node.js dependencies installed
- Fixed migration applied
- Development server running on port 3000

### Test Cases

### Test 1: Database Verification
**Objective:** Verify database tables are correctly populated

**Steps:**
1. Run verification script:
```bash
mysql -u root -p wellcare_hospital_db < db/verify-data.sql
```

**Expected Results:**
- specialties count: 15
- symptoms count: 58
- mappings count: > 50
- duplicate symptoms: 0
- doctors with specialty_id: > 0

**Pass Criteria:** All counts are non-zero, no duplicates

---

### Test 2: Symptom API Endpoint
**Objective:** Verify GET /api/symptoms returns correct data

**Steps:**
1. Open browser to http://localhost:3000
2. Open DevTools Console
3. Execute:
```javascript
fetch('/api/symptoms')
  .then(r => r.json())
  .then(data => console.log('Symptoms:', data.length, data.slice(0, 5)))
```

**Expected Results:**
- Returns array of 58 symptoms
- Each symptom has symptom_id and symptom_name
- Response time < 500ms

**Pass Criteria:** Correct count and structure

---

### Test 3: Recommendation API - Single Symptom
**Objective:** Verify recommendation with single symptom

**Steps:**
```javascript
fetch('/api/symptoms/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: ['chest pain'] })
})
  .then(r => r.json())
  .then(data => console.log('Recommendation:', data))
```

**Expected Results:**
- recommendedSpecialty: 'Cardiology'
- recommendedDoctors: Array of doctors
- matchedSymptoms: ['chest pain']
- ranking: { 'Cardiology': 1 }

**Pass Criteria:** Correct specialty recommendation

---

### Test 4: Recommendation API - Multiple Symptoms
**Objective:** Verify ranking algorithm with multiple symptoms

**Steps:**
```javascript
fetch('/api/symptoms/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: ['fever', 'cough', 'shortness of breath'] })
})
  .then(r => r.json())
  .then(data => console.log('Recommendation:', data))
```

**Expected Results:**
- recommendedSpecialty: 'Pulmonology' (highest match count)
- matchedSymptoms: ['fever', 'cough', 'shortness of breath']
- ranking shows multiple specialties with counts

**Pass Criteria:** Correct ranking algorithm

---

### Test 5: Recommendation API - Invalid Input
**Objective:** Verify error handling for invalid input

**Test 5a: Empty array**
```javascript
fetch('/api/symptoms/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: [] })
})
```

**Expected:** 400 error with "At least one symptom is required"

**Test 5b: Invalid format**
```javascript
fetch('/api/symptoms/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: "fever" })
})
```

**Expected:** 400 error with "Symptoms must be an array"

**Test 5c: Too many symptoms**
```javascript
fetch('/api/symptoms/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ symptoms: Array(15).fill('fever') })
})
```

**Expected:** 400 error with "Too many symptoms selected"

**Pass Criteria:** All error cases handled correctly

---

### Test 6: Frontend - Symptom Selection
**Objective:** Verify symptom selection UI

**Steps:**
1. Navigate to http://localhost:3000
2. Click "Symptom Check" in navigation
3. Click on "fever" symptom pill
4. Click on "headache" symptom pill
5. Verify selected symptoms summary

**Expected Results:**
- Selected symptoms count: 2
- Symptoms displayed: "fever, headache"
- Clear button visible
- Get Recommendations button enabled

**Pass Criteria:** UI updates correctly

---

### Test 7: Frontend - Recommendation Display
**Objective:** Verify recommendation results display

**Steps:**
1. Select symptoms: fever, cough, shortness of breath
2. Click "Get Doctor Recommendations"
3. Wait for results

**Expected Results:**
- Loading indicator shown during API call
- Recommended specialty displayed
- Matched symptoms shown as tags
- Specialty ranking displayed
- Doctor cards shown with booking buttons

**Pass Criteria:** All UI elements display correctly

---

### Test 8: Frontend - Empty States
**Objective:** Verify empty state handling

**Test 8a: No symptoms selected**
- Click "Get Doctor Recommendations" without selecting symptoms
- Expected: Error message "Please select at least one symptom"

**Test 8b: No doctors found**
- Select symptoms with no matching doctors
- Expected: "No doctors available" message

**Test 8c: API error**
- Stop MySQL server
- Try to get recommendations
- Expected: User-friendly error message

**Pass Criteria:** All empty states handled gracefully

---

### Test 9: Voice Recognition
**Objective:** Verify voice-to-symptom matching

**Prerequisites:** Chrome or Edge browser, microphone permission

**Steps:**
1. Navigate to Symptom Check page
2. Click microphone button
3. Speak: "I have fever and headache"
4. Wait for recognition to complete

**Expected Results:**
- Microphone button shows "Listening..."
- Transcript displayed
- Symptoms "fever" and "headache" auto-selected
- No error message

**Test 9b: Voice variations**
- Speak: "I have a headache and chest pain"
- Expected: "headache" and "chest pain" selected

**Test 9c: Unrecognized speech**
- Speak: "I want to see a doctor"
- Expected: Error message "No symptoms recognized"

**Pass Criteria:** Voice recognition works for common phrases

---

### Test 10: Booking Integration
**Objective:** Verify booking flow from recommendations

**Steps:**
1. Get recommendations for symptoms
2. Click "Book Appointment" on a recommended doctor
3. Verify redirect to patient portal
4. Verify doctor pre-selected in booking form

**Expected Results:**
- Redirects to patient portal
- Doctor information pre-filled
- Can complete booking process

**Pass Criteria:** Booking integration works

---

### Test 11: Specific Symptom Combinations

**Test 11a: Dermatology symptoms**
- Input: skin rash, itching, acne
- Expected: Dermatology specialty

**Test 11b: Cardiology symptoms**
- Input: chest pain, shortness of breath, heart palpitations
- Expected: Cardiology specialty

**Test 11c: Neurology symptoms**
- Input: headache, migraine, dizziness
- Expected: Neurology specialty

**Test 11d: General Medicine fallback**
- Input: fatigue, weakness
- Expected: General Medicine (or most matched specialty)

**Pass Criteria:** Correct specialty recommendations

---

### Test 12: Performance Testing

**Test 12a: API Response Time**
- Measure time for GET /api/symptoms
- Expected: < 500ms

**Test 12b: Recommendation API Time**
- Measure time for POST /api/symptoms/recommend
- Expected: < 1000ms

**Test 12c: Frontend Render Time**
- Measure time from click to display
- Expected: < 2000ms

**Pass Criteria:** Performance within acceptable limits

---

### Test 13: Cross-Browser Testing

**Browsers to test:**
- Chrome (latest)
- Edge (latest)
- Firefox (latest)
- Safari (latest)

**Test each browser for:**
- Symptom selection
- Recommendation display
- Voice recognition (Chrome/Edge only)

**Pass Criteria:** Core functionality works in all browsers

---

### Test 14: Logging Verification

**Steps:**
1. Open server console
2. Make recommendation request
3. Verify logs contain:
   - [API] POST /api/symptoms/recommend - Request received
   - [RECOMMENDATION] Input symptoms
   - [RECOMMENDATION] Matched specialties
   - [RECOMMENDATION] Specialty ranking
   - [RECOMMENDATION] Selected specialty
   - [RECOMMENDATION] Doctors found
   - [RECOMMENDATION] Execution time

**Pass Criteria:** All expected logs present

---

## Test Summary Checklist

- [ ] Database tables correctly populated
- [ ] No duplicate symptoms
- [ ] All mappings created
- [ ] Doctors have specialty_id
- [ ] GET /api/symptoms works
- [ ] POST /api/symptoms/recommend works
- [ ] Ranking algorithm correct
- [ ] Error handling works
- [ ] Frontend symptom selection works
- [ ] Recommendation display works
- [ ] Empty states handled
- [ ] Voice recognition works
- [ ] Booking integration works
- [ ] Performance acceptable
- [ ] Cross-browser compatible
- [ ] Logging functional

## Sign-off

**Tester:** _______________
**Date:** _______________
**Result:** PASS / FAIL
**Notes:** _______________
