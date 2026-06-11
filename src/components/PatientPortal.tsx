import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, Phone, Mail, Lock, CheckCircle2, ChevronRight, AlertCircle, XCircle, FileText } from 'lucide-react';
import { Doctor, Appointment, UserSession } from '../types';

interface PatientPortalProps {
  session: UserSession | null;
  onLoginSuccess: (session: UserSession) => void;
  doctors: Doctor[];
  preSelectedDoctor: Doctor | null;
  clearPreSelectedDoctor: () => void;
}

const SERVER_UNAVAILABLE_MSG =
  'Cannot reach the server. Start MySQL and run "npm run dev" in the project folder, then refresh this page.';

async function parseApiResponse(response: Response) {
  try {
    return await response.json();
  } catch {
    throw new Error(SERVER_UNAVAILABLE_MSG);
  }
}

function getRequestError(err: unknown, fallback: string): string {
  if (err instanceof TypeError || (err instanceof Error && err.message === 'Failed to fetch')) {
    return SERVER_UNAVAILABLE_MSG;
  }
  if (err instanceof Error) {
    return err.message || fallback;
  }
  return fallback;
}

export default function PatientPortal({ session, onLoginSuccess, doctors, preSelectedDoctor, clearPreSelectedDoctor }: PatientPortalProps) {
  // Navigation internal
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Login States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Register States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  
  // Global form errors / successes
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Dashboard Data
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patientsList, setPatientsList] = useState<any[]>([]); // internal patient state
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Booking Form States
  const [bookingDoctorId, setBookingDoctorId] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [selectedDoctorObj, setSelectedDoctorObj] = useState<Doctor | null>(null);
  const [confirmationReceipt, setConfirmationReceipt] = useState<any | null>(null);

  // Watch pre-selected doctor
  useEffect(() => {
    if (preSelectedDoctor && session && session.type === 'patient') {
      setBookingDoctorId(preSelectedDoctor.doctor_id);
      setSelectedDoctorObj(preSelectedDoctor);
      clearPreSelectedDoctor();
    }
  }, [preSelectedDoctor, session]);

  // Load appointments when session is active or refreshed
  useEffect(() => {
    if (session && session.type === 'patient') {
      fetch('/api/appointments', {
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load appointments.');
        return res.json();
      })
      .then(data => {
        // Sort by date/time
        const sorted = data.sort((a: any, b: any) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime());
        setAppointments(sorted);
      })
      .catch(err => {
        console.error(err);
      });
    }
  }, [session, refreshTrigger]);

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await parseApiResponse(response);

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      setSuccessMessage('Logged in successfully!');
      onLoginSuccess({
        type: 'patient',
        id: data.user.id,
        nameOrUsername: data.user.name,
        email: data.user.email
      });
    } catch (err: unknown) {
      setErrorMessage(getRequestError(err, 'Authentication failed.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle Register
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword
        })
      });
      const data = await parseApiResponse(response);

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed.');
      }

      setSuccessMessage('Patient account created successfully! Signing you in...');
      onLoginSuccess({
        type: 'patient',
        id: data.user.id,
        nameOrUsername: data.user.name,
        email: data.user.email
      });
    } catch (err: unknown) {
      setErrorMessage(getRequestError(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle active doctor change in booking form
  const handleDoctorChange = (docId: string) => {
    setBookingDoctorId(docId);
    setBookingTime('');
    const doc = doctors.find(d => d.doctor_id === docId);
    setSelectedDoctorObj(doc || null);
  };

  // Validate Date for Selected Doctor's Available Days
  const getSelectedDoctorAvailableDaysText = () => {
    if (!selectedDoctorObj) return '';
    return selectedDoctorObj.available_days.join(', ');
  };

  const isChosenDateValid = () => {
    if (!bookingDate || !selectedDoctorObj) return true;
    const dateObj = new Date(bookingDate);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const chosenDayName = dayNames[dateObj.getDay()];
    return selectedDoctorObj.available_days.includes(chosenDayName);
  };

  // Handle Booking Submit
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setErrorMessage('');
    setSuccessMessage('');

    if (!isChosenDateValid()) {
      setErrorMessage(`The chosen date does not align with the selected doctor's available days (${getSelectedDoctorAvailableDaysText()}). Please select a valid day.`);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.id}`
        },
        body: JSON.stringify({
          doctor_id: bookingDoctorId,
          date: bookingDate,
          time: bookingTime
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to complete booking.');
      }

      setSuccessMessage('Appointment booked successfully!');
      setConfirmationReceipt(data.appointment);
      
      // Reset form variables
      setBookingDoctorId('');
      setBookingDate('');
      setBookingTime('');
      setSelectedDoctorObj(null);
      setRefreshTrigger(p => p + 1);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle Cancellation
  const handleCancelClick = async (aptId: string) => {
    if (!session) return;
    if (!confirm('Are you sure you want to cancel this appointment slot? Once cancelled, the time slot will be visible to other patient accounts.')) return;

    try {
      const response = await fetch(`/api/appointments/${aptId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.id}`
        }
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel appointment.');
      }

      setSuccessMessage('Appointment cancelled successfully.');
      setRefreshTrigger(p => p + 1);
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Categorize Appointments
  const upcomingAppointments = appointments.filter(a => a.status === 'Upcoming');
  const pastAppointments = appointments.filter(a => a.status !== 'Upcoming');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-left" id="patient-portal-page">
      
      {/* 1. NOT LOGGED IN: Authentication Screen */}
      {!session && (
        <div className="max-w-md mx-auto py-10" id="auth-box">
          <div className="bg-white border border-slate-200 rounded-[24px] shadow-sm overflow-hidden">
            
            {/* Header Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-50">
              <button
                onClick={() => { setIsRegistering(false); setErrorMessage(''); setSuccessMessage(''); }}
                className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider text-center cursor-pointer transition-all ${
                  !isRegistering
                    ? 'bg-white text-blue-600 border-r border-slate-200 font-black'
                    : 'text-slate-500 hover:text-slate-850'
                }`}
                id="btn-tab-login"
              >
                Sign In
              </button>
              <button
                onClick={() => { setIsRegistering(true); setErrorMessage(''); setSuccessMessage(''); }}
                className={`flex-1 py-4 text-xs font-bold uppercase tracking-wider text-center cursor-pointer transition-all ${
                  isRegistering
                    ? 'bg-white text-blue-600 border-l border-slate-200 font-black'
                    : 'text-slate-500 hover:text-slate-850'
                }`}
                id="btn-tab-register"
              >
                Create Account
              </button>
            </div>

            {/* Portal Banner Headings */}
            <div className="p-8 pb-4 text-center">
              <h2 className="text-xl font-sans font-black text-slate-900">
                {isRegistering ? 'Join WellCare Hospital' : 'Patient Portal Hub'}
              </h2>
              <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-mono font-bold">
                {isRegistering ? 'Register as a new clinical patient' : 'Access credentials & schedule checks'}
              </p>
            </div>

            <div className="p-8 pt-0">
              {/* Notifications Alert messages */}
              {errorMessage && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-750 p-4 rounded-xl text-xs flex items-start space-x-2">
                  <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {successMessage && (
                <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-750 p-4 rounded-xl text-xs flex items-start space-x-2">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Login form */}
              {!isRegistering ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4 text-left" id="login-form">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        type="email"
                        placeholder="patient@example.com"
                        className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        id="login-email"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        type="password"
                        placeholder="••••••••"
                        className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        id="login-password"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-widest transition-transform hover:-translate-y-0.5 duration-100 cursor-pointer"
                    id="login-submit-btn"
                  >
                    {loading ? 'Authenticating...' : 'Sign In To Portal'}
                  </button>
                </form>
              ) : (
                /* Registration form */
                <form onSubmit={handleRegisterSubmit} className="space-y-4 text-left" id="register-form">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        type="text"
                        placeholder="Jane Smith"
                        className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        id="reg-name"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        type="email"
                        placeholder="jane.smith@example.com"
                        className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        id="reg-email"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        type="tel"
                        placeholder="555-0100"
                        className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        id="reg-phone"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-600">Create Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        type="password"
                        placeholder="••••••••"
                        className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        id="reg-password"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-widest transition-transform hover:-translate-y-0.5 duration-100 cursor-pointer"
                    id="register-submit-btn"
                  >
                    {loading ? 'Creating account...' : 'Create My Account'}
                  </button>
                </form>
              )}
            </div>

            <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Secure patient encryption active. All records private.
            </div>
          </div>
        </div>
      )}

      {/* 2. LOGGED IN: Patient Dashboard Area */}
      {session && session.type === 'patient' && (
        <div className="space-y-10" id="patient-dashboard">
          
          {/* Welcome Alert chips / header */}
          <div className="bg-white border border-slate-200 p-8 rounded-[24px] shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full pointer-events-none"></div>
            <div>
              <p className="text-xs font-bold text-blue-600 font-mono tracking-widest uppercase mb-1">WellCare Patient Hub</p>
              <h2 className="text-2xl sm:text-3xl font-sans font-black text-slate-900">Welcome Back, {session.nameOrUsername}!</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium leading-relaxed">Manage scheduled consults, make new appointments, and review clinical checkout receipts.</p>
            </div>
            <div className="flex space-x-3 text-xs bg-slate-50 rounded-xl p-4 border border-slate-200 relative z-10 shrink-0">
              <div>
                <span className="block text-[9px] font-mono font-bold text-slate-400 uppercase">PATIENT ID</span>
                <span className="font-mono font-bold text-slate-750 text-xs">{session.id}</span>
              </div>
              <div className="border-l border-slate-200 pl-4">
                <span className="block text-[9px] font-mono font-bold text-slate-400 uppercase">PATIENT EMAIL</span>
                <span className="font-mono font-bold text-slate-750 text-xs">{session.email}</span>
              </div>
            </div>
          </div>

          {/* Response Notification banner */}
          {(errorMessage || successMessage) && (
            <div className="space-y-2">
              {errorMessage && (
                <div className="bg-red-50 border border-red-200 text-red-755 p-4 rounded-xl text-xs font-semibold flex items-start space-x-2">
                  <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {successMessage && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-755 p-4 rounded-xl text-xs font-semibold flex items-start space-x-2">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}
            </div>
          )}

          {/* Confirmation Receipt Overlay Display */}
          {confirmationReceipt && (
            <div className="bg-emerald-50/50 border border-emerald-200 p-8 rounded-[24px] shadow-sm relative overflow-hidden" id="appointment-receipt">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full pointer-events-none"></div>
              <div className="flex items-center space-x-2 mb-4 text-emerald-700 relative z-10">
                <CheckCircle2 className="h-5.5 w-5.5 animate-bounce text-emerald-600" />
                <h3 className="text-base font-sans font-black">Appointment Confirmation Receipt Generated</h3>
              </div>
              
              <div className="bg-white border border-slate-200 rounded-[22px] p-6 shadow-sm max-w-xl relative z-10">
                <div className="flex justify-between border-b border-dashed border-slate-200 pb-4 mb-4">
                  <div>
                    <h4 className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">ORGANIZATION</h4>
                    <p className="text-sm font-sans font-black text-slate-900">WellCare Hospital</p>
                  </div>
                  <div className="text-right">
                    <h4 className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">APPOINTMENT REF ID</h4>
                    <p className="text-sm font-bold font-mono text-slate-705">{confirmationReceipt.appointment_id}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs mb-4">
                  <div>
                    <p className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">DESIGNATED SPECIALIST</p>
                    <p className="font-bold text-slate-900 mt-0.5">{confirmationReceipt.doctor_name}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono font-bold mt-0.5">{confirmationReceipt.specialization}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">SCHEDULED CONSULTATION</p>
                    <p className="font-bold text-slate-900 mt-0.5">{confirmationReceipt.appointment_date}</p>
                    <p className="text-[10px] text-blue-600 font-mono font-black uppercase tracking-widest mt-0.5">{confirmationReceipt.appointment_time}</p>
                  </div>
                </div>

                <div className="bg-slate-50 p-4.5 rounded-xl text-xs text-slate-600 border border-slate-220 flex items-start space-x-2">
                  <FileText className="h-4.5 w-4.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-semibold text-[11px]"><strong>Verification Requirement:</strong> Present this secure receipt reference code at our greeting reception desk upon arrival. If you must adjust these timings, please perform cancellations prior.</span>
                </div>
              </div>

              <button
                onClick={() => setConfirmationReceipt(null)}
                className="mt-5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest cursor-pointer shadow-xs relative z-10 transition-transform active:translate-y-0.5 inline-block"
                id="btn-dismiss-receipt"
              >
                Done / Back to Dashboard
              </button>
            </div>
          )}

          {/* Split Content layout: Left is Core Actions & Booking form, Right is Appointment Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Box: Booking Board Form */}
            <div className="lg:col-span-5 bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm relative overflow-hidden" id="booking-board-panel">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full pointer-events-none"></div>
              <h3 className="text-base font-sans font-black text-slate-900 mb-1">Book a New Consultation</h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed font-semibold">Lock your clinical slot instantly. Double-booking prevention guards are active.</p>

              <form onSubmit={handleBookingSubmit} className="space-y-4" id="doctor-booking-form">
                
                {/* 1. Select Doctor */}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-slate-600">Select Physician / Specialist</label>
                  <select
                    required
                    className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-800 font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-105 cursor-pointer"
                    value={bookingDoctorId}
                    onChange={(e) => handleDoctorChange(e.target.value)}
                    id="booking-select-doctor"
                  >
                    <option value="">-- Choose Specialist --</option>
                    {doctors.map(doc => (
                      <option key={doc.doctor_id} value={doc.doctor_id}>
                        {doc.doctor_name} ({doc.specialization})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Doctor Helper Guide (Always visible if doctor chosen) */}
                {selectedDoctorObj && (
                  <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-xl text-left text-xs space-y-1.5" id="doc-available-schedule-helper">
                    <p className="font-bold text-blue-900 uppercase font-sans text-[9px] tracking-wider">Availability Summary ({selectedDoctorObj.doctor_name})</p>
                    <p className="text-blue-800 text-xs font-medium leading-relaxed">
                      <strong>Consultation Days: </strong> {getSelectedDoctorAvailableDaysText()}<br />
                      <strong>Time Window Slots: </strong> {selectedDoctorObj.available_slots.join(', ')}
                    </p>
                  </div>
                )}

                {/* 2. Select Date */}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-slate-600">Preferred Appointment Date</label>
                  <input
                    required
                    type="date"
                    disabled={!bookingDoctorId}
                    className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-850 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105 disabled:bg-slate-50 disabled:text-slate-405 cursor-pointer"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]} // prevent booking yesterday
                    id="booking-select-date"
                  />
                  {bookingDate && !isChosenDateValid() && (
                    <p className="text-red-500 text-[10px] font-bold mt-1.5 inline-flex items-center space-x-1" id="date-validation-message">
                      <AlertCircle className="h-3.5 w-3.5 animate-pulse" />
                      <span>Chosen Day is not an available day of service!</span>
                    </p>
                  )}
                </div>

                {/* 3. Select Time Slot */}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-slate-600">Select Available Time Slot</label>
                  <select
                    required
                    disabled={!bookingDoctorId}
                    className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-850 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105 disabled:bg-slate-50 disabled:text-slate-405 cursor-pointer"
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    id="booking-select-time"
                  >
                    <option value="">-- Select Spot --</option>
                    {selectedDoctorObj?.available_slots.map((slot, index) => (
                      <option key={index} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 text-left">
                  <button
                    type="submit"
                    disabled={loading || !bookingDoctorId || !isChosenDateValid()}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-transform hover:-translate-y-0.5 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-100 disabled:transform-none shadow-xs"
                    id="booking-form-submit"
                  >
                    {loading ? 'Processing...' : 'Confirm Patient Booking'}
                  </button>
                </div>
              </form>
            </div>

            {/* Right Box: Schedules Tracker lists */}
            <div className="lg:col-span-7 space-y-6" id="dashboard-listings-panel">
              
              {/* Upcoming section */}
              <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm text-left">
                <h3 className="text-base font-sans font-black text-slate-900 border-b border-slate-100 pb-3 mb-4">Upcoming Consultations</h3>
                
                {upcomingAppointments.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200" id="no-upcoming-appointments">
                    <Calendar className="h-8 w-8 text-slate-350 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">No scheduled consultations ahead.</p>
                    <p className="text-[11px] text-slate-400 mt-1">Select a doctor and date to place your first booking.</p>
                  </div>
                ) : (
                  <div className="space-y-3" id="upcoming-items-list">
                    {upcomingAppointments.map((apt) => (
                      <div key={apt.appointment_id} className="p-5 border border-blue-150 bg-blue-50/20 rounded-[18px] flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-[9px] font-bold font-mono tracking-widest text-blue-650">CONFIRMED SLOT</p>
                          <h4 className="font-sans font-black text-slate-900 text-sm leading-tight mt-1">{apt.doctor_name}</h4>
                          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">{apt.specialization}</p>
                          
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-605 font-medium pt-2">
                            <span className="flex items-center space-x-1.5">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              <span>{apt.appointment_date}</span>
                            </span>
                            <span className="flex items-center space-x-1.5 font-mono font-bold text-primary">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              <span>{apt.appointment_time}</span>
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleCancelClick(apt.appointment_id)}
                          className="px-3.5 py-2 border border-red-200 hover:border-red-300 text-red-650 hover:bg-red-50 text-[10px] uppercase font-bold tracking-wider rounded-xl transition-all cursor-pointer"
                          id={`btn-cancel-apt-${apt.appointment_id}`}
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* History / Past Section */}
              <div className="bg-white border border-slate-200 p-6 rounded-[24px] shadow-sm text-left">
                <h3 className="text-base font-sans font-black text-slate-900 border-b border-slate-100 pb-3 mb-4">Historical Records</h3>
                
                {pastAppointments.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-150" id="no-historical-appointments">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">No completed or cancelled history found.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto" id="historical-appointments-table">
                    <table className="min-w-full text-xs text-left text-slate-500">
                      <thead className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50/80 border-b border-slate-100">
                        <tr>
                          <th className="px-4 py-3 rounded-l-xl">Doctor</th>
                          <th className="px-4 py-3">Scheduled Slot</th>
                          <th className="px-4 py-3 rounded-r-xl">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pastAppointments.map((apt) => (
                          <tr key={apt.appointment_id} className="border-b border-slate-100 hover:bg-slate-50/40">
                            <td className="px-4 py-3.5">
                              <p className="font-bold text-slate-800">{apt.doctor_name}</p>
                              <p className="text-[10px] text-slate-400 block font-medium uppercase mt-0.5">{apt.specialization}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-slate-700">{apt.appointment_date}</p>
                              <p className="text-[10px] text-slate-450 font-mono font-bold">{apt.appointment_time}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-widest uppercase ${
                                apt.status === 'Completed'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                  : 'bg-slate-100 text-slate-600'
                              }`}>
                                {apt.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
