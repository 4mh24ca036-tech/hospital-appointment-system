-- ====================================================================
-- WELLCARE HOSPITAL - NEW FEATURES DATABASE MIGRATION
-- 
-- This migration adds support for:
-- 1. Symptom-based Doctor Recommendation System
-- 2. Medicine Reminder System
-- 
-- Run this in MySQL Workbench after the initial database.sql setup
-- ====================================================================

USE `wellcare_hospital_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------------------
-- 1. SPECIALTIES TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `specialties` (
  `specialty_id`      int(11)      NOT NULL AUTO_INCREMENT,
  `specialty_name`    varchar(100) NOT NULL,
  `description`       text         DEFAULT NULL,
  PRIMARY KEY (`specialty_id`),
  UNIQUE KEY `uq_specialty_name` (`specialty_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 2. SYMPTOMS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `symptoms` (
  `symptom_id`        int(11)      NOT NULL AUTO_INCREMENT,
  `symptom_name`      varchar(100) NOT NULL,
  PRIMARY KEY (`symptom_id`),
  UNIQUE KEY `uq_symptom_name` (`symptom_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 3. SYMPTOM_SPECIALTY_MAPPING TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `symptom_specialty_mapping` (
  `mapping_id`        int(11)      NOT NULL AUTO_INCREMENT,
  `symptom_id`        int(11)      NOT NULL,
  `specialty_id`      int(11)      NOT NULL,
  PRIMARY KEY (`mapping_id`),
  KEY `fk_mapping_symptom` (`symptom_id`),
  KEY `fk_mapping_specialty` (`specialty_id`),
  CONSTRAINT `fk_mapping_symptom` FOREIGN KEY (`symptom_id`) REFERENCES `symptoms` (`symptom_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mapping_specialty` FOREIGN KEY (`specialty_id`) REFERENCES `specialties` (`specialty_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY `uq_symptom_specialty` (`symptom_id`, `specialty_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 4. UPDATE DOCTORS TABLE - ADD SPECIALTY_ID
-- --------------------------------------------------------------------
ALTER TABLE `doctors`
ADD COLUMN `specialty_id` int(11) DEFAULT NULL AFTER `specialization`,
ADD KEY `fk_doctor_specialty` (`specialty_id`),
ADD CONSTRAINT `fk_doctor_specialty` FOREIGN KEY (`specialty_id`) REFERENCES `specialties` (`specialty_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- --------------------------------------------------------------------
-- 5. MEDICINE_REMINDERS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `medicine_reminders` (
  `reminder_id`       int(11)      NOT NULL AUTO_INCREMENT,
  `patient_id`        varchar(50)  NOT NULL,
  `medicine_name`     varchar(200) NOT NULL,
  `dosage`            varchar(100) NOT NULL,
  `reminder_time`     time         NOT NULL,
  `start_date`        date         NOT NULL,
  `end_date`          date         DEFAULT NULL,
  `email_enabled`     tinyint(1)   NOT NULL DEFAULT 1,
  `created_at`        timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`reminder_id`),
  KEY `fk_reminder_patient` (`patient_id`),
  CONSTRAINT `fk_reminder_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`patient_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY `idx_reminder_time` (`reminder_time`),
  KEY `idx_reminder_dates` (`start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ====================================================================
-- SEED DATA FOR SPECIALTIES
-- ====================================================================
INSERT INTO `specialties` (`specialty_name`, `description`) VALUES
('Cardiology', 'Diagnosis and treatment of heart and cardiovascular system disorders'),
('Pediatrics', 'Medical care of infants, children, and adolescents'),
('Dermatology', 'Diagnosis and treatment of skin, hair, and nail conditions'),
('Orthopedics', 'Diagnosis and treatment of musculoskeletal system disorders'),
('Neurology', 'Diagnosis and treatment of nervous system disorders'),
('General Medicine', 'General health care and primary medical services'),
('Oncology', 'Diagnosis and treatment of cancer and tumors'),
('Gastroenterology', 'Diagnosis and treatment of digestive system disorders'),
('Pulmonology', 'Diagnosis and treatment of respiratory system disorders'),
('Endocrinology', 'Diagnosis and treatment of hormonal and metabolic disorders'),
('Nephrology', 'Diagnosis and treatment of kidney diseases'),
('Ophthalmology', 'Diagnosis and treatment of eye disorders'),
('ENT (Otolaryngology)', 'Diagnosis and treatment of ear, nose, and throat conditions'),
('Psychiatry', 'Diagnosis and treatment of mental health disorders'),
('Rheumatology', 'Diagnosis and treatment of autoimmune and rheumatic diseases');

-- ====================================================================
-- SEED DATA FOR SYMPTOMS
-- ====================================================================
INSERT INTO `symptoms` (`symptom_name`) VALUES
('chest pain'),
('shortness of breath'),
('heart palpitations'),
('high blood pressure'),
('fever'),
('cough'),
('sore throat'),
('runny nose'),
('congestion'),
('headache'),
('migraine'),
('dizziness'),
('nausea'),
('vomiting'),
('abdominal pain'),
('diarrhea'),
('constipation'),
('skin rash'),
('itching'),
('acne'),
('dry skin'),
('joint pain'),
('back pain'),
('muscle pain'),
('bone fracture'),
('swelling'),
('numbness'),
('tingling'),
('seizures'),
('memory loss'),
('confusion'),
('depression'),
('anxiety'),
('fatigue'),
('weakness'),
('weight loss'),
('weight gain'),
('excessive thirst'),
('frequent urination'),
('blurred vision'),
('eye pain'),
('red eyes'),
('ear pain'),
('hearing loss'),
('sore throat'),
('hoarseness'),
('difficulty swallowing'),
('stomach pain'),
('bloating'),
('acid reflux'),
('difficulty breathing'),
('wheezing'),
('chronic cough'),
('blood in urine'),
('frequent urination'),
('kidney pain'),
('swollen legs'),
('irregular heartbeat'),
('fainting'),
('chest tightness');

-- ====================================================================
-- SEED DATA FOR SYMPTOM-SPECIALTY MAPPING
-- ====================================================================
-- Cardiology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('chest pain', 'shortness of breath', 'heart palpitations', 'high blood pressure', 'irregular heartbeat', 'fainting', 'chest tightness')
AND sp.specialty_name = 'Cardiology';

-- Pediatrics mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('fever', 'cough', 'sore throat', 'runny nose', 'congestion', 'ear pain', 'rash')
AND sp.specialty_name = 'Pediatrics';

-- Dermatology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('skin rash', 'itching', 'acne', 'dry skin')
AND sp.specialty_name = 'Dermatology';

-- Orthopedics mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('joint pain', 'back pain', 'muscle pain', 'bone fracture', 'swelling')
AND sp.specialty_name = 'Orthopedics';

-- Neurology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('headache', 'migraine', 'dizziness', 'seizures', 'memory loss', 'confusion', 'numbness', 'tingling')
AND sp.specialty_name = 'Neurology';

-- General Medicine mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('fever', 'fatigue', 'weakness', 'nausea', 'vomiting', 'headache')
AND sp.specialty_name = 'General Medicine';

-- Gastroenterology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('abdominal pain', 'diarrhea', 'constipation', 'nausea', 'vomiting', 'bloating', 'acid reflux')
AND sp.specialty_name = 'Gastroenterology';

-- Pulmonology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('shortness of breath', 'cough', 'wheezing', 'chronic cough', 'difficulty breathing')
AND sp.specialty_name = 'Pulmonology';

-- Endocrinology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('weight loss', 'weight gain', 'excessive thirst', 'frequent urination', 'fatigue')
AND sp.specialty_name = 'Endocrinology';

-- Nephrology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('blood in urine', 'frequent urination', 'kidney pain', 'swollen legs')
AND sp.specialty_name = 'Nephrology';

-- Ophthalmology mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('blurred vision', 'eye pain', 'red eyes')
AND sp.specialty_name = 'Ophthalmology';

-- ENT mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('ear pain', 'hearing loss', 'sore throat', 'hoarseness', 'difficulty swallowing')
AND sp.specialty_name = 'ENT (Otolaryngology)';

-- Psychiatry mappings
INSERT INTO `symptom_specialty_mapping` (symptom_id, specialty_id)
SELECT s.symptom_id, sp.specialty_id 
FROM symptoms s, specialties sp 
WHERE s.symptom_name IN ('depression', 'anxiety', 'memory loss', 'confusion')
AND sp.specialty_name = 'Psychiatry';

-- ====================================================================
-- UPDATE EXISTING DOCTORS WITH SPECIALTY_ID
-- ====================================================================
-- Map existing doctors to their specialties based on specialization field
UPDATE doctors d
JOIN specialties s ON d.specialization = s.specialty_name
SET d.specialty_id = s.specialty_id;

-- ====================================================================
-- VERIFICATION QUERIES
-- ====================================================================
-- Check specialties
-- SELECT * FROM specialties;

-- Check symptoms
-- SELECT * FROM symptoms;

-- Check mappings
-- SELECT s.symptom_name, sp.specialty_name 
-- FROM symptom_specialty_mapping m
-- JOIN symptoms s ON m.symptom_id = s.symptom_id
-- JOIN specialties sp ON m.specialty_id = sp.specialty_id;

-- Check medicine reminders table structure
-- DESCRIBE medicine_reminders;

-- Check doctors with specialty_id
-- SELECT d.doctor_name, d.specialization, d.specialty_id, s.specialty_name
-- FROM doctors d
-- LEFT JOIN specialties s ON d.specialty_id = s.specialty_id;
