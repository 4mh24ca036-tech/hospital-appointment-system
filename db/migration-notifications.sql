-- Migration: Browser Notification System
-- This migration creates the notifications table to replace email-based reminders
-- with browser-based notifications

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  notification_id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
  patient_id VARCHAR(255) NOT NULL,
  type ENUM('medicine', 'appointment', 'general') NOT NULL DEFAULT 'general',
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  data JSON,
  is_read BOOLEAN DEFAULT FALSE,
  created_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(patient_id) ON DELETE CASCADE,
  INDEX idx_patient_id (patient_id),
  INDEX idx_is_read (is_read),
  INDEX idx_created_time (created_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verification queries
SELECT 'Notifications table created' AS status;
SELECT COUNT(*) AS notification_count FROM notifications;
