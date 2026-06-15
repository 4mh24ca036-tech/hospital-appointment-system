-- ====================================================================
-- WELLCARE HOSPITAL - REMINDER COMPLETION TRACKING MIGRATION
-- 
-- This migration adds completion tracking columns to medicine_reminders table
-- to fix the infinite reminder notification loop issue.
-- 
-- Run this in MySQL Workbench after the initial database setup
-- ====================================================================

USE `wellcare_hospital_db`;

-- --------------------------------------------------------------------
-- ADD COMPLETION TRACKING COLUMNS TO medicine_reminders TABLE
-- --------------------------------------------------------------------

-- Check if column exists before adding (idempotent migration)
SET @col_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
  AND TABLE_NAME = 'medicine_reminders'
  AND COLUMN_NAME = 'is_taken'
);

SET @sql = IF(@col_exists = 0,
  'ALTER TABLE medicine_reminders ADD COLUMN is_taken BOOLEAN DEFAULT FALSE',
  'SELECT ''Column is_taken already exists'' AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
  AND TABLE_NAME = 'medicine_reminders'
  AND COLUMN_NAME = 'taken_at'
);

SET @sql = IF(@col_exists = 0,
  'ALTER TABLE medicine_reminders ADD COLUMN taken_at DATETIME NULL',
  'SELECT ''Column taken_at already exists'' AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
  AND TABLE_NAME = 'medicine_reminders'
  AND COLUMN_NAME = 'notification_sent'
);

SET @sql = IF(@col_exists = 0,
  'ALTER TABLE medicine_reminders ADD COLUMN notification_sent BOOLEAN DEFAULT FALSE',
  'SELECT ''Column notification_sent already exists'' AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
  AND TABLE_NAME = 'medicine_reminders'
  AND COLUMN_NAME = 'last_notification_sent'
);

SET @sql = IF(@col_exists = 0,
  'ALTER TABLE medicine_reminders ADD COLUMN last_notification_sent DATETIME NULL',
  'SELECT ''Column last_notification_sent already exists'' AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- --------------------------------------------------------------------
-- ADD INDEXES FOR PERFORMANCE
-- --------------------------------------------------------------------

SET @index_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
  AND TABLE_NAME = 'medicine_reminders'
  AND INDEX_NAME = 'idx_is_taken'
);

SET @sql = IF(@index_exists = 0,
  'CREATE INDEX idx_is_taken ON medicine_reminders(is_taken)',
  'SELECT ''Index idx_is_taken already exists'' AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @index_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
  AND TABLE_NAME = 'medicine_reminders'
  AND INDEX_NAME = 'idx_notification_sent'
);

SET @sql = IF(@index_exists = 0,
  'CREATE INDEX idx_notification_sent ON medicine_reminders(notification_sent)',
  'SELECT ''Index idx_notification_sent already exists'' AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- --------------------------------------------------------------------
-- VERIFICATION
-- --------------------------------------------------------------------

-- Check updated table structure
DESCRIBE medicine_reminders;

-- Verify new columns exist
SELECT 
  COLUMN_NAME, 
  DATA_TYPE, 
  IS_NULLABLE, 
  COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'wellcare_hospital_db'
AND TABLE_NAME = 'medicine_reminders'
AND COLUMN_NAME IN ('is_taken', 'taken_at', 'notification_sent', 'last_notification_sent')
ORDER BY ORDINAL_POSITION;
