-- ====================================================================
-- WELLCARE HOSPITAL - UPGRADE SCRIPT (run once on an OLD database)
-- Use this if your patients table was created without address columns.
-- Does NOT delete existing patient rows.
-- ====================================================================

USE `wellcare_hospital_db`;

-- Patients: add address columns if missing (safe to run on already-updated DBs)
ALTER TABLE `patients`
  ADD COLUMN `address_line1` varchar(150) NOT NULL DEFAULT '' AFTER `phone`,
  ADD COLUMN `address_line2` varchar(150) DEFAULT NULL AFTER `address_line1`,
  ADD COLUMN `city` varchar(80) NOT NULL DEFAULT '' AFTER `address_line2`,
  ADD COLUMN `state` varchar(80) NOT NULL DEFAULT '' AFTER `city`,
  ADD COLUMN `postal_code` varchar(20) NOT NULL DEFAULT '' AFTER `state`,
  ADD COLUMN `country` varchar(80) NOT NULL DEFAULT 'India' AFTER `postal_code`;

-- Admins: add email + address columns if missing
ALTER TABLE `admins`
  ADD COLUMN `email` varchar(100) NOT NULL DEFAULT '' AFTER `username`,
  ADD COLUMN `address_line1` varchar(150) NOT NULL DEFAULT '' AFTER `email`,
  ADD COLUMN `address_line2` varchar(150) DEFAULT NULL AFTER `address_line1`,
  ADD COLUMN `city` varchar(80) NOT NULL DEFAULT '' AFTER `address_line2`,
  ADD COLUMN `state` varchar(80) NOT NULL DEFAULT '' AFTER `city`,
  ADD COLUMN `postal_code` varchar(20) NOT NULL DEFAULT '' AFTER `state`,
  ADD COLUMN `country` varchar(80) NOT NULL DEFAULT 'India' AFTER `postal_code`,
  ADD UNIQUE KEY `uq_admin_email` (`email`);

-- Fix seed admin password (admin / admin123)
UPDATE `admins`
SET `password_hash` = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9'
WHERE `admin_id` = 'admin-1';

-- Fix seed patient passwords (password123)
UPDATE `patients`
SET `password_hash` = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f'
WHERE `patient_id` IN ('patient-1', 'patient-2');
