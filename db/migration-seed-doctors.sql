-- ====================================================================
-- WELLCARE HOSPITAL - DOCTOR TABLE ENHANCEMENT & SEEDING
-- 
-- This migration:
-- 1. Adds missing columns to doctors table
-- 2. Seeds doctors for all 15 specialties
-- 3. Ensures every specialty has at least 1 active doctor
-- 4. Is idempotent (can run multiple times safely)
-- 
-- Run this after migration-new-features-fixed.sql
-- ====================================================================

USE `wellcare_hospital_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- ====================================================================
-- 1. ADD MISSING COLUMNS TO DOCTORS TABLE (IDEMPOTENT)
-- ====================================================================

-- Add qualification column
SET @column_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
    AND TABLE_NAME = 'doctors'
    AND COLUMN_NAME = 'qualification'
);

SET @sql = IF(@column_exists = 0,
    'ALTER TABLE `doctors` ADD COLUMN `qualification` varchar(200) DEFAULT NULL AFTER `specialty_id`',
    'SELECT "Column qualification already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add experience_years column
SET @column_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
    AND TABLE_NAME = 'doctors'
    AND COLUMN_NAME = 'experience_years'
);

SET @sql = IF(@column_exists = 0,
    'ALTER TABLE `doctors` ADD COLUMN `experience_years` int(11) DEFAULT NULL AFTER `qualification`',
    'SELECT "Column experience_years already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add consultation_fee column
SET @column_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
    AND TABLE_NAME = 'doctors'
    AND COLUMN_NAME = 'consultation_fee'
);

SET @sql = IF(@column_exists = 0,
    'ALTER TABLE `doctors` ADD COLUMN `consultation_fee` decimal(10,2) DEFAULT NULL AFTER `experience_years`',
    'SELECT "Column consultation_fee already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add email column
SET @column_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
    AND TABLE_NAME = 'doctors'
    AND COLUMN_NAME = 'email'
);

SET @sql = IF(@column_exists = 0,
    'ALTER TABLE `doctors` ADD COLUMN `email` varchar(100) DEFAULT NULL AFTER `consultation_fee`',
    'SELECT "Column email already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add phone column
SET @column_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
    AND TABLE_NAME = 'doctors'
    AND COLUMN_NAME = 'phone'
);

SET @sql = IF(@column_exists = 0,
    'ALTER TABLE `doctors` ADD COLUMN `phone` varchar(30) DEFAULT NULL AFTER `email`',
    'SELECT "Column phone already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add is_active column
SET @column_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
    AND TABLE_NAME = 'doctors'
    AND COLUMN_NAME = 'is_active'
);

SET @sql = IF(@column_exists = 0,
    'ALTER TABLE `doctors` ADD COLUMN `is_active` tinyint(1) NOT NULL DEFAULT 1 AFTER `phone`',
    'SELECT "Column is_active already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET FOREIGN_KEY_CHECKS = 1;

-- ====================================================================
-- 2. SEED DOCTORS FOR ALL 15 SPECIALTIES (INSERT IGNORE)
-- ====================================================================

-- Cardiology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-cardio-1', 'Dr. Rajesh Kumar', 'Cardiology', specialty_id, 'MBBS, MD (Cardiology)', 15,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM","03:00 PM"]',
800.00,
'dr.rajesh@wellcarehospital.com',
'+91-9876543210',
1,
'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Cardiology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-cardio-2', 'Dr. Priya Sharma', 'Cardiology', specialty_id, 'MBBS, MD (Cardiology), FACC', 20,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM","04:00 PM"]',
1000.00,
'dr.priya@wellcarehospital.com',
'+91-9876543211',
1,
'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Cardiology';

-- Pediatrics
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ped-1', 'Dr. Anjali Mehta', 'Pediatrics', specialty_id, 'MBBS, MD (Pediatrics)', 12,
'["Monday","Tuesday","Wednesday","Thursday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM","03:00 PM","04:00 PM"]',
500.00,
'dr.anjali@wellcarehospital.com',
'+91-9876543212',
1,
'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Pediatrics';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ped-2', 'Dr. Vikram Singh', 'Pediatrics', specialty_id, 'MBBS, MD (Pediatrics), DCH', 18,
'["Monday","Wednesday","Friday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
600.00,
'dr.vikram@wellcarehospital.com',
'+91-9876543213',
1,
'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Pediatrics';

-- Dermatology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-derm-1', 'Dr. Neha Gupta', 'Dermatology', specialty_id, 'MBBS, MD (Dermatology)', 10,
'["Tuesday","Thursday","Saturday"]',
'["09:00 AM","10:00 AM","02:00 PM","03:00 PM"]',
600.00,
'dr.neha@wellcarehospital.com',
'+91-9876543214',
1,
'https://images.unsplash.com/photo-1607990283143-e81e7a2c93ab?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Dermatology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-derm-2', 'Dr. Amit Verma', 'Dermatology', specialty_id, 'MBBS, MD (Dermatology), DVD', 14,
'["Monday","Wednesday","Friday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM","04:00 PM"]',
700.00,
'dr.amit@wellcarehospital.com',
'+91-9876543215',
1,
'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Dermatology';

-- Orthopedics
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ortho-1', 'Dr. Suresh Reddy', 'Orthopedics', specialty_id, 'MBBS, MS (Orthopedics)', 22,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM","03:00 PM"]',
900.00,
'dr.suresh@wellcarehospital.com',
'+91-9876543216',
1,
'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Orthopedics';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ortho-2', 'Dr. Kavita Nair', 'Orthopedics', specialty_id, 'MBBS, MS (Orthopedics), DNB', 16,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM","04:00 PM"]',
850.00,
'dr.kavita@wellcarehospital.com',
'+91-9876543217',
1,
'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Orthopedics';

-- Neurology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-neuro-1', 'Dr. Deepak Joshi', 'Neurology', specialty_id, 'MBBS, MD (Neurology), DM (Neurology)', 25,
'["Monday","Thursday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
1200.00,
'dr.deepak@wellcarehospital.com',
'+91-9876543218',
1,
'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Neurology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-neuro-2', 'Dr. Meera Iyer', 'Neurology', specialty_id, 'MBBS, MD (Neurology)', 11,
'["Tuesday","Wednesday","Friday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
1100.00,
'dr.meera@wellcarehospital.com',
'+91-9876543219',
1,
'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Neurology';

-- General Medicine
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-gen-1', 'Dr. Sanjay Kapoor', 'General Medicine', specialty_id, 'MBBS, MD (General Medicine)', 20,
'["Monday","Tuesday","Wednesday","Thursday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM","03:00 PM","04:00 PM"]',
400.00,
'dr.sanjay@wellcarehospital.com',
'+91-9876543220',
1,
'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'General Medicine';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-gen-2', 'Dr. Ritu Agarwal', 'General Medicine', specialty_id, 'MBBS, MD (General Medicine)', 8,
'["Monday","Wednesday","Friday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
350.00,
'dr.ritu@wellcarehospital.com',
'+91-9876543221',
1,
'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'General Medicine';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-gen-3', 'Dr. Arun Patel', 'General Medicine', specialty_id, 'MBBS, MD (General Medicine)', 15,
'["Tuesday","Thursday","Saturday"]',
'["09:00 AM","10:00 AM","02:00 PM","03:00 PM"]',
450.00,
'dr.arun@wellcarehospital.com',
'+91-9876543222',
1,
'https://images.unsplash.com/photo-1607990283143-e81e7a2c93ab?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'General Medicine';

-- Oncology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-onco-1', 'Dr. Madhuri Desai', 'Oncology', specialty_id, 'MBBS, MD (Oncology), DM (Medical Oncology)', 18,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
1500.00,
'dr.madhuri@wellcarehospital.com',
'+91-9876543223',
1,
'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Oncology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-onco-2', 'Dr. Rakesh Bansal', 'Oncology', specialty_id, 'MBBS, MD (Oncology)', 13,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
1400.00,
'dr.rakesh@wellcarehospital.com',
'+91-9876543224',
1,
'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Oncology';

-- Gastroenterology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-gastro-1', 'Dr. Venkat Rao', 'Gastroenterology', specialty_id, 'MBBS, MD (Medicine), DM (Gastroenterology)', 21,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM","03:00 PM"]',
1000.00,
'dr.venkat@wellcarehospital.com',
'+91-9876543225',
1,
'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Gastroenterology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-gastro-2', 'Dr. Lakshmi Prasad', 'Gastroenterology', specialty_id, 'MBBS, MD (Medicine), DM (Gastroenterology)', 9,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
950.00,
'dr.lakshmi@wellcarehospital.com',
'+91-9876543226',
1,
'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Gastroenterology';

-- Pulmonology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-pulm-1', 'Dr. Ashok Choudhary', 'Pulmonology', specialty_id, 'MBBS, MD (Pulmonary Medicine)', 17,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
900.00,
'dr.ashok@wellcarehospital.com',
'+91-9876543227',
1,
'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Pulmonology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-pulm-2', 'Dr. Sunita Mukherjee', 'Pulmonology', specialty_id, 'MBBS, MD (Pulmonary Medicine)', 12,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
850.00,
'dr.sunita@wellcarehospital.com',
'+91-9876543228',
1,
'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Pulmonology';

-- Endocrinology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-endo-1', 'Dr. Krishnan Nair', 'Endocrinology', specialty_id, 'MBBS, MD (Medicine), DM (Endocrinology)', 19,
'["Monday","Thursday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
1100.00,
'dr.krishnan@wellcarehospital.com',
'+91-9876543229',
1,
'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Endocrinology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-endo-2', 'Dr. Preethi Menon', 'Endocrinology', specialty_id, 'MBBS, MD (Medicine), DM (Endocrinology)', 7,
'["Tuesday","Wednesday","Friday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
1000.00,
'dr.preethi@wellcarehospital.com',
'+91-9876543230',
1,
'https://images.unsplash.com/photo-1607990283143-e81e7a2c93ab?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Endocrinology';

-- Nephrology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-neph-1', 'Dr. Srinivasan Iyengar', 'Nephrology', specialty_id, 'MBBS, MD (Nephrology), DM (Nephrology)', 23,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
1200.00,
'dr.srinivasan@wellcarehospital.com',
'+91-9876543231',
1,
'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Nephrology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-neph-2', 'Dr. Radhika Krishnan', 'Nephrology', specialty_id, 'MBBS, MD (Nephrology)', 10,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
1150.00,
'dr.radhika@wellcarehospital.com',
'+91-9876543232',
1,
'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Nephrology';

-- Ophthalmology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ophth-1', 'Dr. Meenakshi Sundaram', 'Ophthalmology', specialty_id, 'MBBS, MS (Ophthalmology)', 16,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM","03:00 PM"]',
700.00,
'dr.meenakshi@wellcarehospital.com',
'+91-9876543233',
1,
'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Ophthalmology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ophth-2', 'Dr. Karthik Rajan', 'Ophthalmology', specialty_id, 'MBBS, MS (Ophthalmology), FRCS', 14,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
800.00,
'dr.karthik@wellcarehospital.com',
'+91-9876543234',
1,
'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Ophthalmology';

-- ENT (Otolaryngology)
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ent-1', 'Dr. Shalini Verma', 'ENT (Otolaryngology)', specialty_id, 'MBBS, MS (ENT)', 13,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
600.00,
'dr.shalini@wellcarehospital.com',
'+91-9876543235',
1,
'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'ENT (Otolaryngology)';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-ent-2', 'Dr. Pradeep Kumar', 'ENT (Otolaryngology)', specialty_id, 'MBBS, MS (ENT), DNB', 19,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
700.00,
'dr.pradeep@wellcarehospital.com',
'+91-9876543236',
1,
'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'ENT (Otolaryngology)';

-- Psychiatry
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-psych-1', 'Dr. Anand Sharma', 'Psychiatry', specialty_id, 'MBBS, MD (Psychiatry)', 24,
'["Monday","Wednesday","Friday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
1000.00,
'dr.anand@wellcarehospital.com',
'+91-9876543237',
1,
'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Psychiatry';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-psych-2', 'Dr. Pooja Reddy', 'Psychiatry', specialty_id, 'MBBS, MD (Psychiatry)', 8,
'["Tuesday","Thursday","Saturday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
900.00,
'dr.pooja@wellcarehospital.com',
'+91-9876543238',
1,
'https://images.unsplash.com/photo-1607990283143-e81e7a2c93ab?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Psychiatry';

-- Rheumatology
INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-rheum-1', 'Dr. Chandrasekhar Rao', 'Rheumatology', specialty_id, 'MBBS, MD (Medicine), DM (Rheumatology)', 20,
'["Monday","Thursday"]',
'["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
1300.00,
'dr.chandra@wellcarehospital.com',
'+91-9876543239',
1,
'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Rheumatology';

INSERT IGNORE INTO `doctors` 
(`doctor_id`, `doctor_name`, `specialization`, `specialty_id`, `qualification`, `experience_years`, `available_days`, `available_slots`, `consultation_fee`, `email`, `phone`, `is_active`, `photo_url`)
SELECT 'doc-rheum-2', 'Dr. Kavitha Srinivasan', 'Rheumatology', specialty_id, 'MBBS, MD (Medicine), DM (Rheumatology)', 11,
'["Tuesday","Wednesday","Friday"]',
'["10:00 AM","11:00 AM","01:00 PM","03:00 PM"]',
1250.00,
'dr.kavithas@wellcarehospital.com',
'+91-9876543240',
1,
'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=400'
FROM specialties WHERE specialty_name = 'Rheumatology';

-- ====================================================================
-- 3. UPDATE EXISTING DOCTORS WITH SPECIALTY_ID (SAFE UPDATE)
-- ====================================================================
UPDATE doctors d
JOIN specialties s ON d.specialization = s.specialty_name
SET d.specialty_id = s.specialty_id
WHERE d.specialty_id IS NULL;

-- ====================================================================
-- 4. VERIFICATION REPORT
-- ====================================================================
SELECT '=== DOCTOR SEEDING VERIFICATION ===' AS '';

-- Count doctors per specialty
SELECT 
    s.specialty_name,
    COUNT(DISTINCT d.doctor_id) AS doctor_count,
    SUM(CASE WHEN d.is_active = 1 THEN 1 ELSE 0 END) AS active_doctors
FROM specialties s
LEFT JOIN doctors d ON s.specialty_id = d.specialty_id
GROUP BY s.specialty_id, s.specialty_name
ORDER BY doctor_count ASC;

-- Check for specialties with no doctors
SELECT 
    'Specialties with NO doctors' AS critical_issue,
    COUNT(*) AS count
FROM specialties s
WHERE NOT EXISTS (
    SELECT 1 FROM doctors d WHERE d.specialty_id = s.specialty_id
);

-- Total doctors
SELECT 
    'Total doctors in system' AS metric,
    COUNT(*) AS count
FROM doctors;

SELECT '=== MIGRATION COMPLETE ===' AS '';
