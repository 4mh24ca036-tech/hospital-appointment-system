-- ====================================================================
-- WELLCARE HOSPITAL - COMPLETE DATABASE SETUP (CORRECTED)
-- Compatible with MySQL 5.7+ / MariaDB 10.1+ (XAMPP / WAMP / Workbench)
-- ====================================================================
--
-- HOW PATIENT DATA IS STORED
-- --------------------------
-- 1. FIRST TIME SETUP: Run this entire file once in MySQL Workbench.
--    It creates tables + 2 demo patients (John Doe, Jane Smith).
--
-- 2. WEBSITE REGISTRATION (Create Account tab):
--    When a new patient registers on http://localhost:3000, the Node.js
--    app runs an INSERT into the `patients` table automatically.
--    You do NOT need to edit this .sql file for each new patient.
--
-- 3. VIEW ALL PATIENTS (demo + website registrations):
--      USE wellcare_hospital_db;
--      SELECT * FROM patients ORDER BY created_at DESC;
--
-- 4. LOGIN vs CREATE ACCOUNT:
--    - Login        = checks existing patient (NO new row added)
--    - Create Account = INSERT new row into patients table
--
-- 5. WARNING: Re-running this file DELETES all existing patients
--    (DROP TABLE). Use migrate-legacy-schema.sql to upgrade instead.
-- ====================================================================

CREATE DATABASE IF NOT EXISTS `wellcare_hospital_db`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `wellcare_hospital_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------------------
-- 1. PATIENTS TABLE (matches website INSERT exactly)
-- --------------------------------------------------------------------
DROP TABLE IF EXISTS `appointments`;
DROP TABLE IF EXISTS `patients`;

CREATE TABLE `patients` (
  `patient_id`    varchar(50)  NOT NULL,
  `full_name`     varchar(100) NOT NULL,
  `email`         varchar(100) NOT NULL,
  `phone`         varchar(30)  NOT NULL,
  `address_line1` varchar(150) NOT NULL DEFAULT '',
  `address_line2` varchar(150) DEFAULT NULL,
  `city`          varchar(80)  NOT NULL DEFAULT '',
  `state`         varchar(80)  NOT NULL DEFAULT '',
  `postal_code`   varchar(20)  NOT NULL DEFAULT '',
  `country`       varchar(80)  NOT NULL DEFAULT 'India',
  `password_hash` varchar(256) NOT NULL,
  `created_at`    timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`patient_id`),
  UNIQUE KEY `uq_patient_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 2. DOCTORS TABLE
-- --------------------------------------------------------------------
DROP TABLE IF EXISTS `doctors`;

CREATE TABLE `doctors` (
  `doctor_id`        varchar(50)  NOT NULL,
  `doctor_name`      varchar(100) NOT NULL,
  `specialization`   varchar(100) NOT NULL,
  `available_days`   text         NOT NULL,
  `available_slots`  text         NOT NULL,
  `photo_url`        text         DEFAULT NULL,
  PRIMARY KEY (`doctor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 3. APPOINTMENTS TABLE
-- --------------------------------------------------------------------
CREATE TABLE `appointments` (
  `appointment_id`   varchar(50) NOT NULL,
  `patient_id`       varchar(50) NOT NULL,
  `doctor_id`        varchar(50) NOT NULL,
  `appointment_date` date        NOT NULL,
  `appointment_time` varchar(20) NOT NULL,
  `status`           enum('Upcoming','Completed','Cancelled') NOT NULL DEFAULT 'Upcoming',
  PRIMARY KEY (`appointment_id`),
  KEY `fk_appt_patient` (`patient_id`),
  KEY `fk_appt_doctor` (`doctor_id`),
  CONSTRAINT `fk_appt_doctor`  FOREIGN KEY (`doctor_id`)  REFERENCES `doctors`  (`doctor_id`)  ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_appt_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`patient_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 4. ADMINS TABLE
-- --------------------------------------------------------------------
DROP TABLE IF EXISTS `admins`;

CREATE TABLE `admins` (
  `admin_id`      varchar(50)  NOT NULL,
  `username`      varchar(50)  NOT NULL,
  `email`         varchar(100) NOT NULL DEFAULT '',
  `address_line1` varchar(150) NOT NULL DEFAULT '',
  `address_line2` varchar(150) DEFAULT NULL,
  `city`          varchar(80)  NOT NULL DEFAULT '',
  `state`         varchar(80)  NOT NULL DEFAULT '',
  `postal_code`   varchar(20)  NOT NULL DEFAULT '',
  `country`       varchar(80)  NOT NULL DEFAULT 'India',
  `password_hash` varchar(256) NOT NULL,
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `uq_admin_username` (`username`),
  UNIQUE KEY `uq_admin_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ====================================================================
-- APPLICATION DATABASE USER (matches .env in the project)
-- Run as MySQL root. Skip if user already exists.
-- ====================================================================
CREATE USER IF NOT EXISTS 'wellcare_app'@'localhost' IDENTIFIED BY 'Wellcare@123';
GRANT SELECT, INSERT, UPDATE, DELETE ON `wellcare_hospital_db`.* TO 'wellcare_app'@'localhost';
FLUSH PRIVILEGES;

-- ====================================================================
-- SEED DATA
-- ====================================================================

-- Admin: username = admin, password = admin123
INSERT INTO `admins`
  (`admin_id`, `username`, `email`, `address_line1`, `city`, `state`, `postal_code`, `country`, `password_hash`)
VALUES
  ('admin-1', 'admin', 'admin@wellcarehospital.com', 'WellCare Hospital Admin Office', 'Mumbai', 'Maharashtra', '400001', 'India',
   '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9');

-- Demo patients: password = password123 for both
INSERT INTO `patients`
  (`patient_id`, `full_name`, `email`, `phone`, `address_line1`, `address_line2`, `city`, `state`, `postal_code`, `country`, `password_hash`, `created_at`)
VALUES
  ('patient-1', 'John Doe',  'john@example.com', '555-0199',
   '12 Park Street', NULL, 'Mumbai', 'Maharashtra', '400001', 'India',
   'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', '2026-05-01 09:00:00'),

  ('patient-2', 'Jane Smith', 'jane@example.com', '555-0211',
   '44 Lake Road', NULL, 'Pune', 'Maharashtra', '411001', 'India',
   'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', '2026-05-15 11:30:00');

-- Doctors
INSERT INTO `doctors`
  (`doctor_id`, `doctor_name`, `specialization`, `available_days`, `available_slots`, `photo_url`)
VALUES
  ('doc-1', 'Dr. Sarah Jenkins', 'Cardiology',
   '["Monday","Wednesday","Friday"]',
   '["09:00 AM","10:00 AM","11:00 AM","02:00 PM","03:00 PM"]',
   'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'),

  ('doc-2', 'Dr. Robert Chen', 'Pediatrics',
   '["Monday","Tuesday","Thursday"]',
   '["10:00 AM","11:00 AM","01:00 PM","02:00 PM","04:00 PM"]',
   'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=400'),

  ('doc-3', 'Dr. Emily Taylor', 'Dermatology',
   '["Tuesday","Thursday"]',
   '["09:00 AM","10:00 AM","02:00 PM","03:00 PM"]',
   'https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=400'),

  ('doc-4', 'Dr. James Wilson', 'Orthopedics',
   '["Wednesday","Friday"]',
   '["11:00 AM","01:00 PM","03:00 PM","04:00 PM"]',
   'https://images.unsplash.com/photo-1607990283143-e81e7a2c93ab?auto=format&fit=crop&q=80&w=400'),

  ('doc-5', 'Dr. Sophia Patel', 'Neurology',
   '["Monday","Thursday"]',
   '["09:00 AM","10:00 AM","11:00 AM","02:00 PM"]',
   'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=400');

-- Appointments
INSERT INTO `appointments`
  (`appointment_id`, `patient_id`, `doctor_id`, `appointment_date`, `appointment_time`, `status`)
VALUES
  ('apt-1', 'patient-1', 'doc-1', '2026-06-15', '10:00 AM', 'Upcoming'),
  ('apt-2', 'patient-2', 'doc-3', '2026-06-16', '02:00 PM', 'Upcoming'),
  ('apt-3', 'patient-1', 'doc-2', '2026-05-20', '11:00 AM', 'Completed');

-- ====================================================================
-- MANUAL PATIENT INSERT TEMPLATE (optional — same format as the website)
-- Password below is SHA-256 of "password123". Change email to something unique.
-- ====================================================================
/*
INSERT INTO `patients`
  (`patient_id`, `full_name`, `email`, `phone`, `address_line1`, `address_line2`, `city`, `state`, `postal_code`, `country`, `password_hash`, `created_at`)
VALUES
  ('patient-3', 'Alex Kumar', 'alex@example.com', '555-0300',
   '88 Main Road', NULL, 'Delhi', 'Delhi', '110001', 'India',
   'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', NOW());
*/

-- ====================================================================
-- VERIFY — run after setup or after website Create Account
-- ====================================================================
SELECT * FROM patients ORDER BY created_at DESC;
