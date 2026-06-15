# WellCare Hospital - Reminder Lifecycle Audit

**Date:** 2026-06-14
**Status:** AUDIT COMPLETE
**Component:** Medicine Reminder System

---

# CURRENT REMINDER LIFECYCLE

## Database Schema (medicine_reminders table)

```sql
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
```

**CRITICAL MISSING COLUMNS:**
- `is_taken` - to track if reminder was marked as taken
- `taken_at` - to track when reminder was marked as taken
- `notification_sent` - to track if notification was sent
- `last_notification_sent` - to track when notification was last sent

---

## Scheduler Query (getDueReminders in mysqlStore.ts)

```typescript
async getDueReminders(): Promise<MedicineReminder[]> {
  const now = new Date();
  const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
  const currentDate = now.toISOString().slice(0, 10); // YYYY-MM-DD format

  const [rows] = await pool.execute(
    `SELECT mr.*, p.email, p.full_name
     FROM medicine_reminders mr
     INNER JOIN patients p ON mr.patient_id = p.patient_id
     WHERE mr.reminder_time = ?
     AND mr.start_date <= ?
     AND (mr.end_date IS NULL OR mr.end_date >= ?)`,
    [currentTime, currentDate, currentDate]
  );
  return rows as MedicineReminder[];
}
```

**CRITICAL ISSUE:**
- Query does NOT check if reminder is taken (`is_taken`)
- Query does NOT check if notification was already sent (`notification_sent`)
- Query does NOT check if reminder is within notification window
- This causes completed reminders to be detected repeatedly

---

## Scheduler Logic (server.ts)

```typescript
cron.schedule('* * * * *', async () => {
  try {
    const dueReminders = await db.getDueReminders();
    
    if (dueReminders.length === 0) {
      return; // No reminders due
    }

    console.log(`[CRON] Found ${dueReminders.length} due reminder(s) at ${new Date().toISOString()}`);
    
    for (const reminder of dueReminders as any[]) {
      // Create browser notification instead of sending email
      await db.createNotification(
        reminder.patient_id,
        'medicine',
        'Medicine Reminder',
        `Time to take ${reminder.medicine_name} - ${reminder.dosage}`,
        {
          reminder_id: reminder.reminder_id,
          medicine_name: reminder.medicine_name,
          dosage: reminder.dosage,
          reminder_time: reminder.reminder_time
        }
      );
      
      console.log(`[CRON] Created notification for patient ${reminder.patient_id}: ${reminder.medicine_name}`);
    }
  } catch (error: any) {
    console.error('[CRON] Error processing medicine reminders:', error.message);
  }
});
```

**CRITICAL ISSUE:**
- Does NOT update reminder state after creating notification
- Does NOT set `notification_sent = TRUE`
- Does NOT set `last_notification_sent`
- This causes duplicate notifications every minute

---

## Mark as Taken Handler (NotificationCenter.tsx)

```typescript
const handlePopupAction = async (action: 'taken' | 'later' | 'dismiss') => {
  console.log('[NOTIFICATION CENTER] === POPUP ACTION START ===');
  console.log('[NOTIFICATION CENTER] Action:', action);
  console.log('[NOTIFICATION CENTER] Notification:', popupNotification?.title);
  
  if (!popupNotification) return;
  
  if (action === 'taken') {
    await markAsRead(popupNotification.id);
    console.log('[NOTIFICATION CENTER] Medicine marked as taken');
  } else if (action === 'dismiss') {
    await dismissNotification(popupNotification.id);
    console.log('[NOTIFICATION CENTER] Notification dismissed');
  } else if (action === 'later') {
    // Just close popup, notification remains unread
    console.log('[NOTIFICATION CENTER] Remind me later selected');
  }
  
  setShowPopup(false);
  setPopupNotification(null);
  
  console.log('[NOTIFICATION CENTER] === POPUP ACTION END ===');
};
```

**CRITICAL ISSUE:**
- Only marks notification as read
- Does NOT update reminder state
- Does NOT set `is_taken = TRUE`
- Does NOT set `taken_at`
- This causes scheduler to keep detecting the reminder

---

## Remind Me Later Handler (NotificationCenter.tsx)

```typescript
else if (action === 'later') {
  // Just close popup, notification remains unread
  console.log('[NOTIFICATION CENTER] Remind me later selected');
}
```

**CRITICAL ISSUE:**
- Does NOT postpone reminder time
- Does NOT reset notification_sent flag
- Does not implement any actual "later" logic

---

# ROOT CAUSE ANALYSIS

## Primary Issue
The reminder lifecycle is incomplete. When a user marks a reminder as taken, only the notification state is updated, but the reminder state remains unchanged.

## Secondary Issue
The scheduler does not track whether a notification has been sent for a reminder, causing duplicate notifications every minute.

## Tertiary Issue
There is no "Remind Me Later" implementation - it's just a UI action with no backend logic.

---

# CURRENT LIFECYCLE DIAGRAM

```
Reminder Created
↓
Reminder Due (scheduler detects)
↓
Notification Generated
↓
Browser Notification Appears
↓
User Clicks "Mark as Taken"
↓
Notification Marked as Read (ONLY)
↓
Reminder State UNCHANGED
↓
Scheduler Runs Again
↓
Reminder Still Detected as Due
↓
New Notification Created
↓
INFINITE LOOP
```

---

# REQUIRED LIFECYCLE DIAGRAM

```
Reminder Created
↓
Reminder Due (scheduler detects: is_taken=FALSE, notification_sent=FALSE)
↓
Notification Generated
↓
Update Reminder: notification_sent=TRUE, last_notification_sent=NOW
↓
Browser Notification Appears
↓
User Clicks "Mark as Taken"
↓
Update Reminder: is_taken=TRUE, taken_at=NOW
↓
Notification Marked as Read
↓
Scheduler Runs Again
↓
Reminder Skipped (is_taken=TRUE)
↓
NO FURTHER NOTIFICATIONS
```

---

# MISSING STATE TRANSITIONS

1. **Reminder Created → Notification Sent**
   - Missing: `notification_sent = TRUE`
   - Missing: `last_notification_sent = NOW`

2. **User Marks as Taken → Reminder Completed**
   - Missing: `is_taken = TRUE`
   - Missing: `taken_at = NOW`

3. **User Clicks Remind Me Later → Reminder Postponed**
   - Missing: `notification_sent = FALSE`
   - Missing: `reminder_time = NOW + 10 MINUTES`

4. **Scheduler Query → Skip Completed Reminders**
   - Missing: `WHERE is_taken = FALSE`
   - Missing: `WHERE notification_sent = FALSE`

---

# AUDIT SUMMARY

**Files Inspected:**
- `db/migration-new-features.sql` - medicine_reminders table schema
- `src/db/mysqlStore.ts` - getDueReminders method
- `server.ts` - scheduler cron job
- `src/components/NotificationCenter.tsx` - Mark as Taken handler

**Issues Found:**
1. Database schema missing completion tracking columns
2. Scheduler query does not check reminder completion state
3. Scheduler does not update notification_sent flag
4. Mark as Taken only updates notification state, not reminder state
5. Remind Me Later has no implementation

**Root Cause:**
Reminder state is never updated when user marks as taken, causing scheduler to keep detecting the reminder as due.

**Impact:**
- Infinite reminder notification loop
- Duplicate notifications
- Poor user experience
- Notification bell spam
- Loss of user trust

---

**Next Steps:**
1. PHASE 2: Add database columns for completion tracking
2. PHASE 3: Fix Mark as Taken to update reminder state
3. PHASE 4: Fix scheduler query to skip completed reminders
4. PHASE 5: Implement duplicate notification prevention
5. PHASE 6: Update notification_sent flag when notification created
6. PHASE 7: Implement Remind Me Later logic
7. PHASE 8: Verify notification bell synchronization
8. PHASE 9: Add comprehensive logging
9. PHASE 10: End-to-end validation
