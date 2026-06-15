import { readFileSync } from 'fs';
import { join } from 'path';

// Load symptom knowledge base
const knowledgeBasePath = join(process.cwd(), 'symptomKnowledgeBase.json');
let knowledgeBase: any = null;

try {
  const data = readFileSync(knowledgeBasePath, 'utf-8');
  knowledgeBase = JSON.parse(data);
  console.log('[MEDICAL GUIDANCE] Knowledge base loaded successfully');
  console.log('[MEDICAL GUIDANCE] Total symptoms:', knowledgeBase.symptoms.length);
} catch (error) {
  console.error('[MEDICAL GUIDANCE] Failed to load knowledge base:', error);
}

interface MedicalGuidanceResponse {
  success: boolean;
  symptom?: string;
  precautions?: string[];
  emergencyWarningSigns?: string[];
  whenToConsultDoctor?: string[];
  disclaimer?: string;
  message?: string;
}

/**
 * Normalize user input for matching
 */
function normalizeText(text: string): string {
  return text.toLowerCase().trim().replace(/[^\w\s]/g, '');
}

/**
 * Find matching symptom from knowledge base
 */
function findSymptom(userMessage: string): any {
  if (!knowledgeBase || !knowledgeBase.symptoms) {
    return null;
  }

  const normalizedMessage = normalizeText(userMessage);

  // Try exact match on symptom name
  for (const symptom of knowledgeBase.symptoms) {
    if (normalizeText(symptom.symptomName) === normalizedMessage) {
      return symptom;
    }
  }

  // Try phrase match (check if symptom name is contained in message)
  for (const symptom of knowledgeBase.symptoms) {
    if (normalizedMessage.includes(normalizeText(symptom.symptomName))) {
      return symptom;
    }
  }

  // Try alias match
  for (const symptom of knowledgeBase.symptoms) {
    if (symptom.aliases) {
      for (const alias of symptom.aliases) {
        if (normalizedMessage.includes(normalizeText(alias))) {
          return symptom;
        }
      }
    }
  }

  return null;
}

/**
 * Get medical guidance based on user message
 */
export function getMedicalGuidance(message: string): MedicalGuidanceResponse {
  console.log('[MEDICAL GUIDANCE] Processing message:', message);

  const symptom = findSymptom(message);

  if (!symptom) {
    console.log('[MEDICAL GUIDANCE] No symptom match found');
    return {
      success: false,
      message: 'Symptom information not available. Please consult a healthcare professional.',
      disclaimer: 'This information is for educational purposes only and is not a medical diagnosis.'
    };
  }

  console.log('[MEDICAL GUIDANCE] Symptom matched:', symptom.symptomName);

  return {
    success: true,
    symptom: symptom.symptomName,
    precautions: symptom.precautions,
    emergencyWarningSigns: symptom.emergencyWarningSigns,
    whenToConsultDoctor: symptom.whenToConsultDoctor,
    disclaimer: symptom.disclaimer
  };
}

/**
 * Check if medical guidance service is available
 */
export function isMedicalGuidanceAvailable(): boolean {
  return knowledgeBase !== null;
}

/**
 * Get total number of symptoms in knowledge base
 */
export function getSymptomCount(): number {
  return knowledgeBase ? knowledgeBase.symptoms.length : 0;
}
