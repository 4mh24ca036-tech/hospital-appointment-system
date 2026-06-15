# Medical Guidance System Documentation

**Project:** WellCare Hospital Management System
**Component:** Medical Guidance Assistant (Rule-Based)
**Version:** 1.0.0
**Date:** 2026-06-15
**Status:** Production Ready

---

## Executive Summary

The WellCare Hospital AI chatbot has been successfully replaced with a fully offline, rule-based Medical Guidance Assistant. This system provides educational symptom guidance using a predefined knowledge base without requiring any Generative AI, LLM, internet access, or external APIs.

**Key Changes:**
- ✅ Removed all Gemini and OpenAI dependencies
- ✅ Implemented local knowledge base with 20 medical symptoms
- ✅ Created deterministic search engine with exact, phrase, and alias matching
- ✅ Updated API from `/api/chat` to `/api/medical-guidance`
- ✅ Maintained existing chatbot UI with updated messaging
- ✅ Implemented comprehensive safety requirements (no diagnosis, no cure, no prescriptions)

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     Frontend (React)                            │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │           ChatbotWidget.tsx                               │  │
│  │  - User Input                                             │  │
│  │  - Message Display                                        │  │
│  │  - Response Formatting                                    │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP POST /api/medical-guidance
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    Backend (Express.js)                          │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │           server.ts                                        │  │
│  │  - POST /api/medical-guidance                            │  │
│  │  - GET /api/medical-guidance/health                      │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Import
                              │
┌─────────────────────────────────────────────────────────────────┐
│         Medical Guidance Service (Local)                        │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │     medicalGuidanceService.ts                             │  │
│  │  - normalizeText()                                        │  │
│  │  - findSymptom()                                         │  │
│  │  - getMedicalGuidance()                                  │  │
│  └───────────────────────────────────────────────────────────┘  │
                              │
                              │ Read
                              │
┌─────────────────────────────────────────────────────────────────┐
│         Symptom Knowledge Base (JSON)                           │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │     symptomKnowledgeBase.json                            │  │
│  │  - 20 Medical Symptoms                                   │  │
│  │  - Precautions                                           │  │
│  │  - Emergency Warning Signs                               │  │
│  │  - When to Consult Doctor                                │  │
│  │  - Medical Disclaimer                                    │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## API Documentation

### POST /api/medical-guidance

**Endpoint:** `POST /api/medical-guidance`

**Description:** Provides educational medical guidance based on user symptom input.

**Request:**
```json
{
  "message": "fever"
}
```

**Response (Success):**
```json
{
  "success": true,
  "symptom": "Fever",
  "precautions": [
    "Drink plenty of fluids to stay hydrated",
    "Rest adequately to help your body fight infection",
    "Wear lightweight clothing and keep room comfortable",
    "Use lukewarm sponge bath if fever is high",
    "Monitor temperature regularly"
  ],
  "emergencyWarningSigns": [
    "Fever above 103°F (39.4°C) in adults",
    "Fever lasting more than 3 days",
    "Difficulty breathing or chest pain",
    "Severe headache or neck stiffness",
    "Confusion or extreme irritability",
    "Seizures or loss of consciousness"
  ],
  "whenToConsultDoctor": [
    "Fever above 102°F (38.9°C) in adults",
    "Fever lasting more than 3 days",
    "Fever with severe symptoms (stiff neck, confusion, difficulty breathing)",
    "Fever in infants under 3 months old (any fever)",
    "Fever with rash or other concerning symptoms"
  ],
  "disclaimer": "This information is for educational purposes only and is not a medical diagnosis. Consult a healthcare provider for proper medical evaluation and treatment."
}
```

**Response (Unknown Symptom):**
```json
{
  "success": false,
  "message": "Symptom information not available. Please consult a healthcare professional.",
  "disclaimer": "This information is for educational purposes only and is not a medical diagnosis."
}
```

**Status Codes:**
- `200 OK` - Request processed successfully
- `400 Bad Request` - Message is required
- `500 Internal Server Error` - Failed to process request

---

### GET /api/medical-guidance/health

**Endpoint:** `GET /api/medical-guidance/health`

**Description:** Health check endpoint for the Medical Guidance system.

**Response:**
```json
{
  "status": "healthy",
  "provider": "Local Knowledge Base",
  "configured": true,
  "timestamp": "2026-06-15T00:00:00.000Z"
}
```

---

## Knowledge Base Documentation

### File Location
`symptomKnowledgeBase.json` (project root)

### Structure
```json
{
  "symptoms": [
    {
      "symptomName": "Symptom Name",
      "aliases": ["alias1", "alias2", "alias3"],
      "precautions": ["precaution1", "precaution2"],
      "emergencyWarningSigns": ["warning1", "warning2"],
      "whenToConsultDoctor": ["condition1", "condition2"],
      "disclaimer": "Medical disclaimer text"
    }
  ]
}
```

### Supported Symptoms (20 Total)

1. **Heart Attack Symptoms**
   - Aliases: heart attack, cardiac arrest, myocardial infarction, chest pain emergency
   - Emergency: Call 911, chew aspirin, stay calm

2. **Fever**
   - Aliases: fever, high temperature, elevated temperature, pyrexia
   - Precautions: Drink fluids, rest, monitor temperature

3. **Headache**
   - Aliases: headache, cephalgia, head pain, migraine
   - Precautions: Rest in dark room, apply compresses

4. **Cough**
   - Aliases: cough, tussis, persistent cough, dry cough, wet cough
   - Precautions: Stay hydrated, use honey, elevate head

5. **Common Cold**
   - Aliases: cold, common cold, upper respiratory infection, rhinovirus
   - Precautions: Rest, fluids, saline nasal drops

6. **Diabetes**
   - Aliases: diabetes, high blood sugar, hyperglycemia, diabetes mellitus
   - Precautions: Monitor blood sugar, follow medication regimen

7. **Asthma**
   - Aliases: asthma, bronchial asthma, asthma attack, wheezing
   - Precautions: Use inhaler, avoid triggers

8. **High Blood Pressure**
   - Aliases: high blood pressure, hypertension, high bp, elevated blood pressure
   - Precautions: Monitor BP, low sodium diet, exercise

9. **Stomach Pain**
   - Aliases: stomach pain, abdominal pain, belly pain, tummy pain
   - Precautions: Rest, avoid solid foods, apply heat

10. **Dehydration**
    - Aliases: dehydration, dehydrated, lack of fluids, fluid loss
    - Precautions: Drink clear fluids, avoid caffeine

11. **Skin Rash**
    - Aliases: skin rash, rash, dermatitis, skin irritation
    - Precautions: Avoid scratching, keep area clean

12. **Chest Pain**
    - Aliases: chest pain, chest discomfort, chest tightness, thoracic pain
    - Precautions: Rest, take medications, stay calm

13. **Sore Throat**
    - Aliases: sore throat, throat pain, pharyngitis, throat irritation
    - Precautions: Gargle salt water, drink warm fluids

14. **Migraine**
    - Aliases: migraine, migraine headache, severe headache, vascular headache
    - Precautions: Rest in dark room, apply compresses

15. **Diarrhea**
    - Aliases: diarrhea, loose stools, frequent bowel movements, runny stool
    - Precautions: Stay hydrated, eat bland foods

16. **Vomiting**
    - Aliases: vomiting, throwing up, emesis, nausea and vomiting
    - Precautions: Rest, sip clear fluids, avoid triggers

17. **Dizziness**
    - Aliases: dizziness, lightheadedness, vertigo, feeling faint
    - Precautions: Sit/lie down, rise slowly, stay hydrated

18. **Back Pain**
    - Aliases: back pain, backache, lower back pain, spine pain
    - Precautions: Rest, apply ice/heat, maintain posture

19. **Joint Pain**
    - Aliases: joint pain, arthralgia, joint discomfort, joint stiffness
    - Precautions: Rest joint, apply ice/heat, maintain weight

20. **Fatigue**
    - Aliases: fatigue, tiredness, exhaustion, lack of energy, lethargy
    - Precautions: Adequate sleep, hydration, balanced diet

---

## Search Engine Documentation

### Matching Strategy

The search engine uses a three-tier matching approach:

#### 1. Exact Match
- Compares normalized user input with normalized symptom name
- Example: "fever" → "Fever" (exact match)

#### 2. Phrase Match
- Checks if symptom name is contained in user message
- Example: "I have a fever" → "Fever" (phrase match)

#### 3. Alias Match
- Checks if any alias matches the user input
- Example: "high bp" → "High Blood Pressure" (alias match)

### Normalization Process

```typescript
function normalizeText(text: string): string {
  return text.toLowerCase().trim().replace(/[^\w\s]/g, '');
}
```

- Converts to lowercase
- Trims whitespace
- Removes special characters

---

## Installation Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- MySQL database

### Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd wellcare-hospital-unpacked
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your database configuration
   ```

4. **Set up MySQL database**
   ```bash
   mysql -u root -p < db/database.sql
   mysql -u root -p wellcare_hospital_db < db/migration-new-features-fixed.sql
   ```

5. **Verify symptom knowledge base**
   ```bash
   # Ensure symptomKnowledgeBase.json exists in project root
   cat symptomKnowledgeBase.json
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Medical Guidance API: http://localhost:3000/api/medical-guidance
   - Health Check: http://localhost:3000/api/medical-guidance/health

---

## Testing Guide

### Manual Testing

#### Test 1: Fever (Exact Match)
```bash
curl -X POST http://localhost:3000/api/medical-guidance \
  -H "Content-Type: application/json" \
  -d '{"message": "fever"}'
```

**Expected Response:**
```json
{
  "success": true,
  "symptom": "Fever",
  "precautions": [...],
  "emergencyWarningSigns": [...],
  "whenToConsultDoctor": [...],
  "disclaimer": "..."
}
```

#### Test 2: High Blood Pressure (Alias Match)
```bash
curl -X POST http://localhost:3000/api/medical-guidance \
  -H "Content-Type: application/json" \
  -d '{"message": "high bp"}'
```

**Expected Response:**
```json
{
  "success": true,
  "symptom": "High Blood Pressure",
  ...
}
```

#### Test 3: Heart Attack (Alias Match)
```bash
curl -X POST http://localhost:3000/api/medical-guidance \
  -H "Content-Type: application/json" \
  -d '{"message": "heart attack"}'
```

**Expected Response:**
```json
{
  "success": true,
  "symptom": "Heart Attack Symptoms",
  ...
}
```

#### Test 4: Unknown Symptom (Fallback)
```bash
curl -X POST http://localhost:3000/api/medical-guidance \
  -H "Content-Type: application/json" \
  -d '{"message": "xyz123"}'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Symptom information not available. Please consult a healthcare professional.",
  "disclaimer": "This information is for educational purposes only and is not a medical diagnosis."
}
```

#### Test 5: Health Check
```bash
curl http://localhost:3000/api/medical-guidance/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "provider": "Local Knowledge Base",
  "configured": true,
  "timestamp": "..."
}
```

### Frontend Testing

1. Open http://localhost:3000 in browser
2. Click the chatbot button (bottom-right)
3. Verify welcome message: "Hello! I'm your WellCare Medical Guidance Assistant..."
4. Type "fever" and send
5. Verify formatted response with precautions, warnings, and disclaimer
6. Type "xyz123" and send
7. Verify fallback message for unknown symptom
8. Verify "Medical Guidance Assistant • Educational information only" footer text

---

## Deployment Guide

### Production Build

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Verify build output**
   ```bash
   ls dist/
   # Should contain server.cjs and frontend build files
   ```

3. **Environment Configuration**
   ```bash
   # Set production environment variables
   export NODE_ENV=production
   export DB_HOST=your-production-db-host
   export DB_PORT=3306
   export DB_USER=your-db-user
   export DB_PASSWORD=your-db-password
   export DB_NAME=wellcare_hospital_db
   ```

4. **Start production server**
   ```bash
   npm start
   ```

### Deployment Checklist

- [ ] Remove AI-related environment variables from production environment
- [ ] Verify symptomKnowledgeBase.json is deployed with application
- [ ] Test all API endpoints in production environment
- [ ] Verify health check endpoint returns healthy status
- [ ] Test frontend chatbot with known symptoms
- [ ] Test frontend chatbot with unknown symptoms
- [ ] Verify no external API calls are made
- [ ] Verify no AI/LLM dependencies are loaded
- [ ] Monitor server logs for any errors
- [ ] Verify medical disclaimers are displayed in all responses

---

## Safety Requirements

### System Never Claims
- ❌ Medical diagnosis
- ❌ Medical cure
- ❌ Prescription medication recommendations
- ❌ Replacement for doctor consultation
- ❌ Unknown medical content generation

### System Always Provides
- ✅ Educational information only
- ✅ Medical disclaimer in every response
- ✅ Precautions for symptom management
- ✅ Emergency warning signs
- ✅ When to consult a doctor guidance
- ✅ Recommendation to seek professional medical care

### Response Validation
All responses are sourced exclusively from the approved knowledge base (`symptomKnowledgeBase.json`). No dynamic content generation occurs.

---

## Files Modified

### Removed Files
- `src/services/geminiService.ts` - Removed Gemini integration

### Modified Files
- `server.ts` - Updated API endpoints from `/api/chat` to `/api/medical-guidance`
- `package.json` - Removed `@google/genai` dependency
- `.env.example` - Removed AI-related environment variables
- `src/components/ChatbotWidget.tsx` - Updated API endpoint and messaging

### New Files
- `src/services/medicalGuidanceService.ts` - Medical guidance service
- `symptomKnowledgeBase.json` - Symptom knowledge base with 20 symptoms

---

## Validation Results

### Backend API Tests
- ✅ "fever" → Returns Fever guidance
- ✅ "high bp" → Returns High Blood Pressure guidance
- ✅ "heart attack" → Returns Heart Attack Symptoms guidance
- ✅ "xyz123" → Returns fallback message with disclaimer

### Frontend Tests
- ✅ Chatbot UI unchanged visually
- ✅ Welcome message updated to reflect medical guidance
- ✅ API endpoint updated to `/api/medical-guidance`
- ✅ Response formatting displays structured medical information
- ✅ Footer text updated to "Medical Guidance Assistant"

### Safety Validation
- ✅ No diagnosis claims in any response
- ✅ No cure claims in any response
- ✅ No prescription recommendations in any response
- ✅ Medical disclaimer included in all responses
- ✅ All responses sourced from knowledge base only

---

## Security Review

### Data Security
- ✅ No external API calls
- ✅ No third-party service dependencies
- ✅ No sensitive data transmitted externally
- ✅ Knowledge base stored locally (JSON file)

### System Security
- ✅ No AI/LLM vulnerabilities
- ✅ No prompt injection attacks possible
- ✅ No model poisoning risks
- ✅ Deterministic behavior (no randomness in responses)

### Access Control
- ✅ No API keys required
- ✅ No external authentication needed
- ✅ System works entirely offline

---

## Troubleshooting

### Issue: Knowledge base not loading
**Solution:** Verify `symptomKnowledgeBase.json` exists in project root and has valid JSON syntax.

### Issue: Symptom not found
**Solution:** Check if the symptom is in the knowledge base. Try using an alias or check spelling.

### Issue: API returns 500 error
**Solution:** Check server logs for error messages. Verify medical guidance service is correctly imported.

### Issue: Frontend not updating
**Solution:** Clear browser cache and reload. Verify API endpoint is correct in ChatbotWidget.tsx.

---

## Maintenance

### Adding New Symptoms

1. Open `symptomKnowledgeBase.json`
2. Add new symptom object to the `symptoms` array
3. Include all required fields: symptomName, aliases, precautions, emergencyWarningSigns, whenToConsultDoctor, disclaimer
4. Restart server to load updated knowledge base

### Updating Existing Symptoms

1. Open `symptomKnowledgeBase.json`
2. Locate the symptom to update
3. Modify the required fields
4. Restart server to load updated knowledge base

### Monitoring

- Monitor server logs for any errors
- Track API response times
- Monitor knowledge base loading at startup
- Check health endpoint regularly

---

## Support

For issues or questions:
1. Check this documentation
2. Review server logs
3. Verify symptomKnowledgeBase.json syntax
4. Test API endpoints independently
5. Check frontend console for errors

---

## Version History

### Version 1.0.0 (2026-06-15)
- Initial release
- Replaced AI chatbot with rule-based medical guidance system
- Implemented 20 symptom knowledge base
- Created deterministic search engine
- Updated API endpoints
- Maintained existing chatbot UI
- Implemented comprehensive safety requirements
