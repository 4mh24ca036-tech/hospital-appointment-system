import React, { useState, useEffect } from 'react';
import { ShieldCheck, Plus, Edit2, Trash2, Users, Calendar, Clock, BarChart3, Search, ShieldAlert, Lock, User, PlusCircle, Save, Trash, FileSpreadsheet, Activity } from 'lucide-react';
import { Doctor, Appointment, Patient, UserSession } from '../types';

interface AdminPortalProps {
  session: UserSession | null;
  onLoginSuccess: (session: UserSession) => void;
  doctors: Doctor[];
  refreshDoctors: () => void;
}

export default function AdminPortal({ session, onLoginSuccess, doctors, refreshDoctors }: AdminPortalProps) {
  
  // Login credentials
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  
  // Loading & logs
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // View sections
  // 'doctors' | 'patients' | 'appointments' | 'reports'
  const [activeAdminSubTab, setActiveAdminSubTab] = useState<'doctors' | 'patients' | 'appointments' | 'reports'>('reports');

  // Load patient states from backend
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [reportsData, setReportsData] = useState<any | null>(null);
  const [dashboardTrigger, setDashboardTrigger] = useState(0);

  // Manage Doctors Edit mode states
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  
  // Doctor form fields
  const [docName, setDocName] = useState('');
  const [docSpecialization, setDocSpecialization] = useState('');
  const [docPhotoUrl, setDocPhotoUrl] = useState('');
  const [docDays, setDocDays] = useState<string[]>(['Monday', 'Wednesday', 'Friday']);
  const [docSlots, setDocSlots] = useState<string[]>([
    '09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM'
  ]);

  const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const COMMON_SLOTS = [
    '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'
  ];

  // Fetch admin dashboards
  useEffect(() => {
    if (session && session.type === 'admin') {
      const headers = { 'Authorization': `Bearer ${session.id}` };
      
      // 1. Fetch Patients
      fetch('/api/patients', { headers })
        .then(res => res.json())
        .then(data => setPatients(Array.isArray(data) ? data : []))
        .catch(err => console.error('Error fetching patients:', err));

      // 2. Fetch Appointments
      fetch(`/api/appointments?search=${searchQuery}`, { headers })
        .then(res => res.json())
        .then(data => setAppointments(Array.isArray(data) ? data : []))
        .catch(err => console.error('Error fetching appointments:', err));

      // 3. Fetch Reports
      fetch('/api/reports', { headers })
        .then(res => res.json())
        .then(data => setReportsData(data))
        .catch(err => console.error('Error fetching reports:', err));
    }
  }, [session, searchQuery, dashboardTrigger]);

  // Handle Admin Auth
  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: adminUsername, password: adminPassword })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Admin credentials authorization rejected.');
      }

      setSuccessMessage('Administrator credentials verified!');
      onLoginSuccess({
        type: 'admin',
        id: data.user.id,
        nameOrUsername: data.user.name
      });
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Days select handers
  const toggleDayChoice = (day: string) => {
    if (docDays.includes(day)) {
      setDocDays(docDays.filter(d => d !== day));
    } else {
      setDocDays([...docDays, day]);
    }
  };

  // Slots toggle
  const toggleSlotChoice = (slot: string) => {
    if (docSlots.includes(slot)) {
      setDocSlots(docSlots.filter(s => s !== slot));
    } else {
      setDocSlots([...docSlots, slot]);
    }
  };

  // Open Form to Edit Doctor
  const startEditDoctor = (doc: Doctor) => {
    setEditingDoctorId(doc.doctor_id);
    setIsAddingDoctor(true);
    setDocName(doc.doctor_name);
    setDocSpecialization(doc.specialization);
    setDocPhotoUrl(doc.photo_url || '');
    setDocDays(doc.available_days);
    setDocSlots(doc.available_slots);
  };

  // Reset doc form
  const resetDoctorForm = () => {
    setIsAddingDoctor(false);
    setEditingDoctorId(null);
    setDocName('');
    setDocSpecialization('');
    setDocPhotoUrl('');
    setDocDays(['Monday', 'Wednesday', 'Friday']);
    setDocSlots(['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM']);
  };

  // Save / Add Doctor Submit handler
  const handleSaveDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setErrorMessage('');
    setSuccessMessage('');

    if (docDays.length === 0) {
      setErrorMessage('Please select at least one available operational day for the physician.');
      return;
    }
    if (docSlots.length === 0) {
      setErrorMessage('Please select at least one active clinic time slot.');
      return;
    }

    setLoading(true);
    const bodyArgs = {
      name: docName,
      specialization: docSpecialization,
      availableDays: docDays,
      availableSlots: docSlots,
      photoUrl: docPhotoUrl
    };

    try {
      let response;
      if (editingDoctorId) {
        response = await fetch(`/api/doctors/${editingDoctorId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.id}`
          },
          body: JSON.stringify(bodyArgs)
        });
      } else {
        response = await fetch('/api/doctors', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.id}`
          },
          body: JSON.stringify(bodyArgs)
        });
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed saving doctor resource.');
      }

      setSuccessMessage(editingDoctorId ? 'Doctor profile details saved!' : 'New Doctor successfully registered in directory!');
      resetDoctorForm();
      refreshDoctors();
      setDashboardTrigger(t => t + 1);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete doctor logic handles
  const handleDeleteDoctor = async (docId: string) => {
    if (!session) return;
    if (!confirm('Are you absolutely sure you want to delete this doctor? This action will permanently remove them from clinical booking rosters, and will cancel all upcoming appointments scheduled under them.')) return;

    try {
      const response = await fetch(`/api/doctors/${docId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove doctor.');
      }

      setSuccessMessage('Doctor resource successfully purged.');
      refreshDoctors();
      setDashboardTrigger(v => v + 1);
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Cancel any appointment from central register
  const handleAdminCancelAppointment = async (aptId: string) => {
    if (!session) return;
    if (!confirm('Are you sure you want to cancel this appointment slot in administration panel? The patient account will receive automated notice.')) return;

    try {
      const response = await fetch(`/api/appointments/${aptId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed cancelling appointment.');
      }

      setSuccessMessage('Appointment status changed manually to Cancelled.');
      setDashboardTrigger(t => t + 1);
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-left" id="admin-portal-page">
      
      {/* 1. NOT LOGGED IN: Admin Auth screen */}
      {!session && (
        <div className="max-w-md mx-auto" id="admin-auth-box">
          <div className="bg-slate-900 border border-slate-800 rounded-[28px] shadow-2xl p-8 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full pointer-events-none"></div>
            
            <div className="text-center mb-6">
              <div className="h-12 w-12 bg-red-650/15 border border-red-500/25 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <h2 className="text-2xl font-sans font-black tracking-tight text-white">Administration Console</h2>
              <p className="text-[9px] uppercase font-mono font-bold tracking-widest text-slate-400 mt-1">Authorized Medical Panel Access Only</p>
            </div>

            {/* Notification logs alerts */}
            {errorMessage && (
              <div className="mb-4 bg-red-950/40 border border-red-900/60 text-red-100 p-4 rounded-xl text-[11px] font-medium flex items-start space-x-2">
                <ShieldAlert className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
            {successMessage && (
              <div className="mb-4 bg-emerald-950/40 border border-emerald-900/60 text-emerald-100 p-4 rounded-xl text-[11px] font-medium flex items-start space-x-2">
                <ShieldCheck className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleAdminAuthSubmit} className="space-y-4" id="admin-login-form">
              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-bold text-slate-350 uppercase tracking-wider">Username</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                  <input
                    required
                    type="text"
                    placeholder="admin"
                    className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-700 bg-slate-800 text-xs text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    id="admin-username"
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-bold text-slate-350 uppercase tracking-wider">System Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                  <input
                    required
                    type="password"
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-700 bg-slate-800 text-xs text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    id="admin-password"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold uppercase tracking-widest rounded-xl transition-all hover:-translate-y-0.5 cursor-pointer shadow-md"
                  id="admin-auth-submit"
                >
                  {loading ? 'Authorizing Console...' : 'Authorize Admin Credentials'}
                </button>
              </div>
            </form>

            <div className="text-center mt-6 text-[9px] text-slate-500 font-semibold uppercase tracking-wider">
              Protected Root Shell. Log actions are recorded.
            </div>

          </div>
        </div>
      )}

      {/* 2. LOGGED IN: Admin Panel dashboard */}
      {session && session.type === 'admin' && (
        <div className="space-y-8" id="admin-dashboard-container">
          
          {/* Header row */}
          <div className="bg-slate-900 text-white p-8 rounded-[28px] border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full pointer-events-none"></div>
            <div className="space-y-2 relative z-10">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 text-[9px] rounded-full font-bold uppercase tracking-widest text-red-500 bg-red-950/20 border border-red-900/50">
                <ShieldCheck className="h-4 w-4" />
                <span>Authorized Admin Console</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-sans font-black tracking-tight text-white">Welcome back, {session.nameOrUsername}!</h2>
              <p className="text-xs sm:text-sm text-slate-400 font-medium">Database monitoring, catalog scheduling, patient logs compilation tables.</p>
            </div>
            
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700/80 text-xs text-slate-300 shrink-0 relative z-10 text-left">
              <span className="block font-mono text-slate-500 text-[9px] uppercase font-bold">Clinical Root ID</span>
              <span className="font-mono text-emerald-400 font-bold">{session.id}</span>
            </div>
          </div>

          {/* Action alerts */}
          {(errorMessage || successMessage) && (
            <div className="space-y-2 text-left">
              {errorMessage && (
                <div className="bg-red-50 border border-red-155 text-red-755 p-4 rounded-xl text-xs font-semibold flex items-start space-x-2">
                  <ShieldAlert className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {successMessage && (
                <div className="bg-emerald-50 border border-emerald-155 text-emerald-755 p-4 rounded-xl text-xs font-semibold flex items-start space-x-2">
                  <ShieldCheck className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}
            </div>
          )}

          {/* Sub Navigation Bar for Admin dashboards */}
          <div className="flex flex-wrap border-b border-gray-200">
            {[
              { id: 'reports', label: 'Clinical Reports', icon: BarChart3 },
              { id: 'doctors', label: 'Manage Doctors', icon: Plus },
              { id: 'patients', label: 'Patients Registry', icon: Users },
              { id: 'appointments', label: 'Appointments Board', icon: Calendar }
            ].map((subTab) => {
              const Icon = subTab.icon;
              return (
                <button
                  key={subTab.id}
                  onClick={() => {
                    setActiveAdminSubTab(subTab.id as any);
                    setErrorMessage('');
                    setSuccessMessage('');
                    resetDoctorForm();
                  }}
                  className={`flex items-center space-x-2 px-6 py-4 border-b-2 text-[10px] font-bold uppercase tracking-widest cursor-pointer transition-colors ${
                    activeAdminSubTab === subTab.id
                      ? 'border-blue-600 text-blue-600 bg-slate-50'
                      : 'border-transparent text-slate-450 hover:text-blue-600 hover:bg-slate-50/40'
                  }`}
                  id={`btn-admin-subtab-${subTab.id}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{subTab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-Tab 1: CLINICAL APPOINTMENT REPORTS */}
          {activeAdminSubTab === 'reports' && reportsData && (
            <div className="space-y-8 animate-fade-in" id="reports-dashboard">
              
              {/* Stats Cards Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm">
                  <p className="text-[10px] text-slate-400 font-mono font-black uppercase tracking-wider">Total Bookings</p>
                  <p className="text-3xl font-sans font-black text-slate-900 mt-2 font-mono" id="stat-total-apts">
                    {reportsData.summary.total_appointments}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm">
                  <p className="text-[10px] text-blue-600 font-mono font-black uppercase tracking-wider">Upcoming Enrolled</p>
                  <p className="text-3xl font-sans font-black text-blue-600 mt-2 font-mono" id="stat-upcoming-apts">
                    {reportsData.summary.upcoming_appointments}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm">
                  <p className="text-[10px] text-emerald-650 font-mono font-black uppercase tracking-wider">Completed Care</p>
                  <p className="text-3xl font-sans font-black text-emerald-600 mt-2 font-mono" id="stat-completed-apts">
                    {reportsData.summary.completed_appointments}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm">
                  <p className="text-[10px] text-red-650 font-mono font-black uppercase tracking-wider">Cancellations</p>
                  <p className="text-3xl font-sans font-black text-red-650 mt-2 font-mono" id="stat-cancelled-apts">
                    {reportsData.summary.cancelled_appointments}
                  </p>
                </div>
              </div>

              {/* Advanced visual distributions stats cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Doctor Consultations Tallies */}
                <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center space-x-2">
                    <Activity className="h-5 w-5 text-blue-600 shrink-0" />
                    <span>Consultations Volume per Physician</span>
                  </h3>
                  
                  <div className="space-y-4" id="doctor-consultations-ranking">
                    {reportsData.doctors.map((doc: any, index: number) => {
                      // calculations
                      const pct = reportsData.summary.total_appointments > 0 
                        ? Math.round((doc.total_appointments / reportsData.summary.total_appointments) * 100) 
                        : 0;
                      return (
                        <div key={index} className="space-y-1 text-left">
                          <div className="flex justify-between text-[11px] font-bold text-slate-700">
                            <span>{doc.doctor_name} ({doc.specialization})</span>
                            <span className="font-mono text-slate-500">{doc.total_appointments} consults ({pct}%)</span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Specialty Demand compiles */}
                <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center space-x-2">
                    <Users className="h-5 w-5 text-teal-600 shrink-0" />
                    <span>Specialization Demand & Clinic Volume</span>
                  </h3>

                  <div className="grid grid-cols-2 gap-3" id="specialization-demand-grid">
                    {reportsData.specializations.map((spec: any, idx: number) => (
                      <div key={idx} className="bg-slate-50 border border-slate-150 p-4 rounded-2xl text-left">
                        <span className="text-[9px] font-mono font-black text-teal-700 block uppercase tracking-wider">{spec.specialization}</span>
                        <div className="flex items-baseline space-x-1.5 mt-1">
                          <span className="text-2xl font-black text-slate-800 font-mono">{spec.count}</span>
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Bookings</span>
                        </div>
                      </div>
                    ))}
                    {reportsData.specializations.length === 0 && (
                      <div className="col-span-2 text-center py-8 text-slate-400 text-xs font-semibold uppercase tracking-wider font-mono">No specialization records compiled.</div>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* Sub-Tab 2: MANAGE DOCTOR COMPOSITION (Add/Edit/Delete) */}
          {activeAdminSubTab === 'doctors' && (
            <div className="space-y-6 animate-fade-in" id="admin-doctors-tab">
              
              {/* Layout splits if currently editing/creating doctor */}
              {isAddingDoctor ? (
                <div className="bg-white border border-slate-200 p-8 rounded-[24px] shadow-sm max-w-2xl text-left" id="doctor-admin-form-block">
                  <h3 className="text-base font-sans font-black text-slate-900 mb-1">
                    {editingDoctorId ? 'Edit Doctor Profile' : 'Register New Medical Expert'}
                  </h3>
                  <p className="text-xs text-slate-400 mb-6 font-semibold">Specify specialty details, weekly operational day locks, and hour slots.</p>

                  <form onSubmit={handleSaveDoctorSubmit} className="space-y-4" id="doctor-save-form">
                    
                    {/* Doctor Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 text-left block">Doctor Name</label>
                      <input
                        required
                        type="text"
                        placeholder="Dr. Alexander Flemming"
                        className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-800 font-semibold focus:ring-2 focus:ring-blue-105"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        id="doc-form-name"
                      />
                    </div>

                    {/* Specialization */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 text-left block">Specialty / Department Category</label>
                      <select
                        required
                        className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-805 font-semibold focus:ring-2 focus:ring-blue-105 cursor-pointer"
                        value={docSpecialization}
                        onChange={(e) => setDocSpecialization(e.target.value)}
                        id="doc-form-specialization"
                      >
                        <option value="">-- Choose Specialization --</option>
                        <option value="Cardiology">Cardiology</option>
                        <option value="Pediatrics">Pediatrics</option>
                        <option value="Dermatology">Dermatology</option>
                        <option value="Orthopedics">Orthopedics</option>
                        <option value="Neurology">Neurology</option>
                        <option value="General Medicine">General Medicine</option>
                        <option value="Oncology">Oncology</option>
                      </select>
                    </div>

                    {/* Photo URL */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 text-left block">Professional Portrait Cover URL (Optional)</label>
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/photo-..."
                        className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-800 font-mono"
                        value={docPhotoUrl}
                        onChange={(e) => setDocPhotoUrl(e.target.value)}
                        id="doc-form-photourl"
                      />
                    </div>

                    {/* Available Days Weekday Locks */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 text-left block">Available Days of Service</label>
                      <div className="flex flex-wrap gap-2" id="day-select-checkboxes">
                        {WEEKDAYS.map((day) => {
                          const isSelected = docDays.includes(day);
                          return (
                            <button
                              type="button"
                              key={day}
                              onClick={() => toggleDayChoice(day)}
                              className={`px-3 py-2.5 rounded-xl text-[10px] uppercase font-bold cursor-pointer transition-colors ${
                                isSelected 
                                  ? 'bg-blue-600 text-white font-bold' 
                                  : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-200'
                              }`}
                              id={`check-day-${day.toLowerCase()}`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Available Time Slots Selector list */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-600 text-left block">Active Consultation Slot Blocks</label>
                      <div className="flex flex-wrap gap-1.5" id="slot-select-checkboxes">
                        {COMMON_SLOTS.map((slot) => {
                          const isSelected = docSlots.includes(slot);
                          return (
                            <button
                              type="button"
                              key={slot}
                              onClick={() => toggleSlotChoice(slot)}
                              className={`px-2 py-1 rounded-md text-[10px] font-mono transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-600 text-white font-bold tracking-tight'
                                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                              }`}
                              id={`check-slot-${slot.replace(/\s+|:/g, '')}`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                                </div>

                    {/* Form Controls Buttons */}
                    <div className="flex space-x-3 pt-4 border-t border-slate-100">
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white text-[10px] uppercase font-bold tracking-widest rounded-xl transition-transform hover:-translate-y-0.5 cursor-pointer shadow-xs"
                        id="btn-save-doctor"
                      >
                        {loading ? 'Saving...' : 'Save Doctor Profile'}
                      </button>
                      <button
                        type="button"
                        onClick={resetDoctorForm}
                        className="px-5 py-3 border border-slate-250 text-slate-600 hover:bg-slate-50 text-[10px] uppercase font-bold tracking-widest rounded-xl cursor-pointer"
                        id="btn-cancel-doctor"
                      >
                        Cancel / Back
                      </button>
                    </div>

                  </form>
                </div>
              ) : (
                /* Doctor registries summaries table */
                <div className="space-y-4" id="doctors-admin-summaries">
                  <div className="flex justify-between items-center bg-slate-50 p-5 border border-slate-200 rounded-2xl">
                    <div className="text-left">
                      <h4 className="text-sm font-sans font-black text-slate-800 uppercase tracking-wide">Physician Catalog ({doctors.length})</h4>
                      <p className="text-xs text-slate-400 mt-1 font-semibold leading-relaxed">All registered active healthcare panel specialists.</p>
                    </div>
                    <button
                      onClick={() => setIsAddingDoctor(true)}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[10px] uppercase font-bold tracking-widest cursor-pointer inline-flex items-center space-x-1.5 shadow-xs transition-transform active:translate-y-0.5"
                      id="btn-add-doctor-panel"
                    >
                      <PlusCircle className="h-4 w-4" />
                      <span>Add New Doctor</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="doctors-admin-cards">
                    {doctors.map((doc) => (
                      <div key={doc.doctor_id} className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm flex justify-between items-start gap-4 hover:border-slate-300 transition-colors">
                        <div className="flex items-start space-x-3.5 text-left">
                          <img
                            src={doc.photo_url || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400'}
                            alt={doc.doctor_name}
                            className="w-14 h-14 object-cover rounded-2xl border border-slate-100"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <h4 className="font-sans font-black text-slate-900 text-sm leading-tight mb-1">{doc.doctor_name}</h4>
                            <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-105 rounded-full text-[9px] font-bold uppercase tracking-widest">{doc.specialization}</span>
                            
                            <p className="text-[10px] text-slate-500 mt-3 font-medium"><strong>Days:</strong> {doc.available_days.join(', ')}</p>
                            <p className="text-[10px] text-slate-500 font-medium"><strong>Hours:</strong> {doc.available_slots.join(', ')}</p>
                          </div>
                        </div>

                        <div className="flex space-x-1.5 shrink-0">
                          <button
                            onClick={() => startEditDoctor(doc)}
                            className="p-2.5 border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-500 hover:text-blue-600 rounded-xl cursor-pointer transition-colors"
                            title="Edit profile"
                            id={`btn-edit-doctor-${doc.doctor_id}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteDoctor(doc.doctor_id)}
                            className="p-2.5 border border-red-100 hover:border-red-300 hover:bg-red-50 text-red-400 hover:text-red-650 rounded-xl cursor-pointer transition-colors"
                            title="Delete doctor"
                            id={`btn-delete-doctor-${doc.doctor_id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* Sub-Tab 3: PATIENT REGISTRY LIST */}
          {activeAdminSubTab === 'patients' && (
            <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm animate-fade-in text-left" id="admin-patients-tab">
              <h3 className="text-base font-sans font-black text-slate-900 pb-3 border-b border-slate-105 mb-5 uppercase tracking-wide">
                Registered Patient Accounts ({patients.length})
              </h3>

              {patients.length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-bold uppercase tracking-widest font-mono text-[10px]">No patient registrations found in the database.</div>
              ) : (
                <div className="overflow-x-auto rounded-[18px] border border-slate-150" id="patients-master-table">
                  <table className="min-w-full text-xs text-left text-slate-600">
                    <thead className="text-[9px] uppercase font-black text-slate-400 tracking-widest bg-slate-50 border-b border-slate-150">
                      <tr>
                        <th className="px-5 py-3.5 rounded-l-xl">Patient ID</th>
                        <th className="px-5 py-3.5">Full Name</th>
                        <th className="px-5 py-3.5">Email Address</th>
                        <th className="px-5 py-3.5">Phone Coordinates</th>
                        <th className="px-5 py-3.5 rounded-r-xl">Registration Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patients.map((pat) => (
                        <tr key={pat.patient_id} className="border-b border-slate-100 hover:bg-slate-50/40">
                          <td className="px-5 py-3.5 font-mono text-slate-400 font-bold text-[10px]">{pat.patient_id}</td>
                          <td className="px-5 py-3.5 font-sans font-bold text-slate-900">{pat.full_name}</td>
                          <td className="px-5 py-3.5 font-mono font-bold text-slate-600 text-[11px]">{pat.email}</td>
                          <td className="px-5 py-3.5 font-mono font-semibold text-slate-600">{pat.phone}</td>
                          <td className="px-5 py-3.5 text-slate-400 font-medium">{new Date(pat.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Sub-Tab 4: APPOINTMENTS GLOBAL REGISTRY WITH SEARCH */}
          {activeAdminSubTab === 'appointments' && (
            <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm animate-fade-in text-left" id="admin-appointments-tab">
              
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-105 pb-5 mb-6">
                <div>
                  <h3 className="text-base font-sans font-black text-slate-900 uppercase tracking-wide">Clinical Booking Logs ({appointments.length})</h3>
                  <p className="text-xs text-slate-400 mt-1 font-semibold leading-relaxed">Live monitoring of doctor workload and patient admissions.</p>
                </div>
                
                {/* Search query box */}
                <div className="relative w-full sm:max-w-xs">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by physician, patient..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-105 font-medium shadow-xs"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    id="admin-search-appointments-input"
                  />
                </div>
              </div>

              {appointments.length === 0 ? (
                <div className="text-center py-12 text-slate-400 font-bold uppercase tracking-widest font-mono text-[10px]">No active bookings match filters.</div>
              ) : (
                <div className="overflow-x-auto rounded-[18px] border border-slate-150" id="appointments-master-table">
                  <table className="min-w-full text-xs text-left text-slate-600">
                    <thead className="text-[9px] uppercase font-black text-slate-400 tracking-widest bg-slate-50 border-b border-slate-150">
                      <tr>
                        <th className="px-5 py-3.5 rounded-l-xl">ID</th>
                        <th className="px-5 py-3.5">Patient Details</th>
                        <th className="px-5 py-3.5">Assigned Specialist</th>
                        <th className="px-5 py-3.5">Schedule Date/Time</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 rounded-r-xl text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((apt) => (
                        <tr key={apt.appointment_id} className="border-b border-slate-100 hover:bg-slate-50/40">
                          <td className="px-5 py-3.5 font-mono text-[10px] text-slate-400 font-bold">#{apt.appointment_id}</td>
                          <td className="px-5 py-3.5 text-left">
                            <p className="font-sans font-bold text-slate-900 leading-snug">{apt.patient_name}</p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">{apt.patient_email} | {apt.patient_phone || 'N/A'}</p>
                          </td>
                          <td className="px-5 py-3.5 text-left">
                            <p className="font-sans font-bold text-slate-800 leading-snug">{apt.doctor_name}</p>
                            <p className="text-[9px] text-slate-450 uppercase font-black tracking-widest mt-0.5">{apt.specialization}</p>
                          </td>
                          <td className="px-5 py-3.5 font-medium text-left">
                            <span className="font-semibold text-slate-700">{apt.appointment_date}</span>
                            <span className="block text-[9px] font-mono text-blue-600 font-bold mt-0.5">{apt.appointment_time}</span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              apt.status === 'Upcoming'
                                ? 'bg-blue-50 text-blue-700 border border-blue-105'
                                : apt.status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-105'
                                : 'bg-red-50 text-red-600 border border-red-105'
                            }`}>
                              {apt.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {apt.status === 'Upcoming' && (
                              <button
                                onClick={() => handleAdminCancelAppointment(apt.appointment_id)}
                                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-650 rounded-lg text-[9px] font-bold tracking-widest uppercase transition-all cursor-pointer border border-red-150 inline-flex items-center active:scale-95"
                                id={`btn-admin-cancel-${apt.appointment_id}`}
                              >
                                Force Cancel
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>
      )}

    </div>
  );
}
