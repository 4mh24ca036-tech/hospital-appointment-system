import React, { useState, useEffect } from 'react';
import { Pill, Clock, Calendar, Plus, Edit2, Trash2, AlertCircle, CheckCircle2, X, Mail, Bell } from 'lucide-react';
import { UserSession, MedicineReminder } from '../types';

interface MedicineRemindersProps {
  session: UserSession | null;
}

export default function MedicineReminders({ session }: MedicineRemindersProps) {
  const [reminders, setReminders] = useState<MedicineReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingReminder, setEditingReminder] = useState<MedicineReminder | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [emailEnabled, setEmailEnabled] = useState(true);

  // Test notification
  const testNotification = async () => {
    if (!session) return;
    
    console.log('[MEDICINE REMINDERS] === TEST NOTIFICATION START ===');
    
    try {
      const response = await fetch('/api/notifications/test', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.id}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: 'medicine',
          title: 'Test Medicine Reminder',
          message: 'This is a test notification for medicine reminder system.',
          data: {
            medicine_name: 'Test Medicine',
            dosage: '1 tablet',
            reminder_time: '09:00 AM'
          }
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('[MEDICINE REMINDERS] Test notification created:', data);
        setSuccess('Test notification sent successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        throw new Error('Failed to create test notification');
      }
    } catch (err: any) {
      console.error('[MEDICINE REMINDERS] Test notification failed:', err);
      setError('Failed to send test notification');
      setTimeout(() => setError(''), 3000);
    }
    
    console.log('[MEDICINE REMINDERS] === TEST NOTIFICATION END ===');
  };

  // Fetch reminders
  useEffect(() => {
    if (session && session.type === 'patient') {
      fetchReminders();
    }
  }, [session]);

  const fetchReminders = async () => {
    if (!session) return;
    
    try {
      const response = await fetch('/api/medicine-reminders', {
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch reminders');
      
      const data = await response.json();
      setReminders(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setMedicineName('');
    setDosage('');
    setReminderTime('');
    setStartDate('');
    setEndDate('');
    setEmailEnabled(true);
    setEditingReminder(null);
    setShowForm(false);
    setError('');
    setSuccess('');
  };

  // Open form for editing
  const openEditForm = (reminder: MedicineReminder) => {
    setEditingReminder(reminder);
    setMedicineName(reminder.medicine_name);
    setDosage(reminder.dosage);
    setReminderTime(reminder.reminder_time);
    setStartDate(reminder.start_date);
    setEndDate(reminder.end_date || '');
    setEmailEnabled(reminder.email_enabled);
    setShowForm(true);
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    setError('');
    setSuccess('');

    try {
      const body = {
        medicine_name: medicineName,
        dosage,
        reminder_time: reminderTime,
        start_date: startDate,
        end_date: endDate || null,
        email_enabled: emailEnabled
      };

      let response;
      if (editingReminder) {
        response = await fetch(`/api/medicine-reminders/${editingReminder.reminder_id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.id}`
          },
          body: JSON.stringify(body)
        });
      } else {
        response = await fetch('/api/medicine-reminders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.id}`
          },
          body: JSON.stringify(body)
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save reminder');
      }

      setSuccess(editingReminder ? 'Reminder updated successfully!' : 'Reminder created successfully!');
      resetForm();
      fetchReminders();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Delete reminder
  const handleDelete = async (reminderId: number) => {
    if (!confirm('Are you sure you want to delete this reminder?')) return;
    if (!session) return;

    try {
      const response = await fetch(`/api/medicine-reminders/${reminderId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });

      if (!response.ok) throw new Error('Failed to delete reminder');

      setSuccess('Reminder deleted successfully!');
      fetchReminders();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!session || session.type !== 'patient') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl">
          <Pill className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600 font-semibold">Please sign in to access medicine reminders.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-left">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <p className="text-xs font-bold text-blue-600 font-mono uppercase tracking-widest">Patient Dashboard</p>
          <h2 className="text-2xl font-sans font-black text-slate-900">Medicine Reminders</h2>
          <p className="text-sm text-slate-500 mt-1">Manage your medication schedules and receive browser notifications</p>
        </div>
        <div className="flex space-x-2">
          {!showForm && (
            <>
              <button
                onClick={testNotification}
                className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                id="test-notification-btn"
              >
                <Bell className="h-4 w-4" />
                <span>Test Notification</span>
              </button>
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                id="add-reminder-btn"
              >
                <Plus className="h-4 w-4" />
                <span>Add Reminder</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm flex items-start space-x-2">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm flex items-start space-x-2">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-slate-900">
              {editingReminder ? 'Edit Reminder' : 'Add New Reminder'}
            </h3>
            <button
              onClick={resetForm}
              className="text-slate-400 hover:text-slate-600"
              id="close-form-btn"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Medicine Name</label>
                <input
                  type="text"
                  required
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm"
                  placeholder="e.g., Aspirin"
                  id="medicine-name-input"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Dosage</label>
                <input
                  type="text"
                  required
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm"
                  placeholder="e.g., 500mg"
                  id="dosage-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Reminder Time</label>
                <input
                  type="time"
                  required
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm"
                  id="reminder-time-input"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm"
                  min={new Date().toISOString().split('T')[0]}
                  id="start-date-input"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">End Date (Optional)</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 text-sm"
                min={startDate}
                id="end-date-input"
              />
            </div>

            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="email-enabled"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <label htmlFor="email-enabled" className="text-sm text-slate-600 flex items-center space-x-2">
                <Mail className="h-4 w-4" />
                <span>Enable email reminders</span>
              </label>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold uppercase tracking-widest rounded-xl transition-all"
                id="save-reminder-btn"
              >
                {editingReminder ? 'Update Reminder' : 'Create Reminder'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-3 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-sm font-semibold transition-all"
                id="cancel-reminder-btn"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reminders List */}
      {loading ? (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl">
          <div className="animate-spin h-8 w-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-slate-600">Loading reminders...</p>
        </div>
      ) : reminders.length === 0 ? (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl">
          <Pill className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600 font-semibold mb-2">No medicine reminders set</p>
          <p className="text-slate-500 text-sm">Click "Add Reminder" to create your first medication reminder</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reminders.map((reminder) => (
            <div
              key={reminder.reminder_id}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow"
              id={`reminder-card-${reminder.reminder_id}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <div className="h-10 w-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Pill className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{reminder.medicine_name}</h4>
                    <p className="text-xs text-slate-500">{reminder.dosage}</p>
                  </div>
                </div>
                {reminder.email_enabled && (
                  <div className="h-8 w-8 bg-emerald-100 rounded-lg flex items-center justify-center" title="Email reminders enabled">
                    <Mail className="h-4 w-4 text-emerald-600" />
                  </div>
                )}
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2 text-xs text-slate-600">
                  <Clock className="h-4 w-4 text-blue-500" />
                  <span className="font-semibold">Time:</span>
                  <span className="font-mono">{reminder.reminder_time}</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-slate-600">
                  <Calendar className="h-4 w-4 text-teal-500" />
                  <span className="font-semibold">Start:</span>
                  <span>{reminder.start_date}</span>
                </div>
                {reminder.end_date && (
                  <div className="flex items-center space-x-2 text-xs text-slate-600">
                    <Calendar className="h-4 w-4 text-purple-500" />
                    <span className="font-semibold">End:</span>
                    <span>{reminder.end_date}</span>
                  </div>
                )}
              </div>

              <div className="flex space-x-2 pt-4 border-t border-slate-100">
                <button
                  onClick={() => openEditForm(reminder)}
                  className="flex-1 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-semibold transition-all flex items-center justify-center space-x-1"
                  id={`edit-reminder-${reminder.reminder_id}`}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDelete(reminder.reminder_id)}
                  className="flex-1 py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold transition-all flex items-center justify-center space-x-1"
                  id={`delete-reminder-${reminder.reminder_id}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
