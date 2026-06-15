import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import AboutUs from './components/AboutUs';
import DoctorDirectory from './components/DoctorDirectory';
import ContactUs from './components/ContactUs';
import PatientPortal from './components/PatientPortal';
import AdminPortal from './components/AdminPortal';
import SymptomDoctorRecommendation from './components/SymptomDoctorRecommendation';
import MedicineReminders from './components/MedicineReminders';
import ChatbotWidget from './components/ChatbotWidget';
import NotificationCenter from './components/NotificationCenter';
import { Doctor, UserSession } from './types';
import { ShieldCheck, HeartPulse, Stethoscope, ChevronRight, Phone, Mail, Clock } from 'lucide-react';

export default function App() {
  // Navigation internal
  const [currentTab, setCurrentTab] = useState<string>('home');
  
  // Sessions state
  const [session, setSession] = useState<UserSession | null>(null);
  
  // Doctors Catalog state
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  // Pre-selected Doctor context for redirecting to booking form
  const [preSelectedDoctor, setPreSelectedDoctor] = useState<Doctor | null>(null);

  // Trigger loads from backend
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Initialize session from local storage if available
  useEffect(() => {
    const savedSession = localStorage.getItem('wellcare_session');
    if (savedSession) {
      try {
        setSession(JSON.parse(savedSession));
      } catch (e) {
        localStorage.removeItem('wellcare_session');
      }
    }
  }, []);

  // Fetch doctors list from Express API
  useEffect(() => {
    fetch('/api/doctors')
      .then(res => {
        if (!res.ok) throw new Error('Response error loading doctor database.');
        return res.json();
      })
      .then(data => {
        setDoctors(Array.isArray(data) ? data : []);
        setLoadingDoctors(false);
      })
      .catch(err => {
        console.error('Error fetching doctors list:', err);
        setLoadingDoctors(false);
      });
  }, [refreshTrigger]);

  // Handle Login Success
  const handleLoginSuccess = (userSession: UserSession) => {
    setSession(userSession);
    localStorage.setItem('wellcare_session', JSON.stringify(userSession));
    if (userSession.type === 'admin') {
      setCurrentTab('admin-portal');
    } else {
      setCurrentTab('patient-portal');
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem('wellcare_session');
    setCurrentTab('home');
  };

  // Redirect from doctor directory to patient portal with doctor selected
  const handleBookDoctorRedirect = (doctor: Doctor) => {
    setPreSelectedDoctor(doctor);
    if (session && session.type === 'patient') {
      setCurrentTab('patient-portal');
    } else {
      // Prompt sign-in first
      alert(`To book an appointment with ${doctor.doctor_name}, please sign in or create a patient account first.`);
      setCurrentTab('patient-portal');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/35 overflow-x-hidden text-gray-800 antialiased font-sans" id="application-root">
      
      {/* 1. Nav header */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        session={session}
        onLogout={handleLogout}
      />

      {/* 2. Main Content tab layouts router */}
      <main className="flex-1">
        {currentTab === 'home' && (
          <div className="animate-fade-in" id="home-tab-content">
            {/* Top Hero Banner */}
            <Hero
              onBookAppointmentClick={() => setCurrentTab('patient-portal')}
              onExploreDoctorsClick={() => setCurrentTab('doctors')}
            />

            {/* Inpatient features highlight panel */}
            <div className="py-16 bg-white border-t border-b border-gray-100" id="home-features">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                  <div className="p-6 bg-slate-50/50 rounded-2xl border border-gray-100 flex items-start space-x-4">
                    <div className="h-10 w-10 bg-blue-100 text-blue-650 rounded-xl flex items-center justify-center shrink-0">
                      <HeartPulse className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Emergency Admissions</h4>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">Our trauma center, pathology testing, and clinical assessment teams maintain active shifts 24/7/365.</p>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50/50 rounded-2xl border border-gray-100 flex items-start space-x-4">
                    <div className="h-10 w-10 bg-teal-100 text-teal-600 rounded-xl flex items-center justify-center shrink-0">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Specialist Consultations</h4>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">Access certified consults in Cardiology, Pediatrics, Dermatology, Orthopedics, and Neurology.</p>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50/50 rounded-2xl border border-gray-100 flex items-start space-x-4">
                    <div className="h-10 w-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Pre-Accredited Insurance</h4>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">Coordinated claims systems ensure hassle-free checkout validation with top public/private carriers.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Predefined quick listings of physicians */}
            {loadingDoctors ? (
              <div className="py-20 text-center text-gray-400 text-sm">Loading physician catalogs...</div>
            ) : (
              <div className="py-16 bg-gray-50/30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex justify-between items-end mb-8">
                    <div className="text-left">
                      <p className="text-xs font-bold text-blue-600 font-mono uppercase tracking-widest">Available Panel</p>
                      <h3 className="text-2xl font-bold text-gray-900 mt-1">Featured Doctors</h3>
                    </div>
                    <button
                      onClick={() => setCurrentTab('doctors')}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center space-x-0.5 cursor-pointer hover:underline"
                    >
                      <span>See all doctors</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Top 3 Doctor Showcase */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {doctors.slice(0, 3).map((doc) => (
                      <div key={doc.doctor_id} className="bg-white border border-gray-150 rounded-2xl p-4 flex flex-col justify-between align-start hover:shadow-xs transition-shadow text-left">
                        <div>
                          <img
                            src={doc.photo_url || "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400"}
                            alt={doc.doctor_name}
                            className="w-full h-48 object-cover object-top rounded-xl mb-4"
                            referrerPolicy="no-referrer"
                          />
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-lg uppercase tracking-wider">{doc.specialization}</span>
                          <h4 className="text-base font-bold text-gray-900 mt-2">{doc.doctor_name}</h4>
                          <p className="text-xs text-gray-550 mt-1">Operational Days: {doc.available_days.slice(0, 2).join(', ')}...</p>
                        </div>
                        <button
                          onClick={() => handleBookDoctorRedirect(doc)}
                          className="mt-4 w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Book Slot
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {currentTab === 'about' && (
          <div className="animate-fade-in" id="about-tab-content">
            <AboutUs />
          </div>
        )}

        {currentTab === 'doctors' && (
          <div className="animate-fade-in" id="doctors-tab-content">
            <DoctorDirectory
              doctors={doctors}
              onBookDoctor={handleBookDoctorRedirect}
            />
          </div>
        )}

        {currentTab === 'contact' && (
          <div className="animate-fade-in" id="contact-tab-content">
            <ContactUs />
          </div>
        )}

        {currentTab === 'symptom-check' && (
          <div className="animate-fade-in" id="symptom-check-tab-content">
            <SymptomDoctorRecommendation
              session={session}
              onBookDoctor={handleBookDoctorRedirect}
            />
          </div>
        )}

        {currentTab === 'medicine-reminders' && (
          <div className="animate-fade-in" id="medicine-reminders-tab-content">
            <MedicineReminders session={session} />
          </div>
        )}

        {currentTab === 'patient-portal' && (
          <div className="animate-fade-in" id="patient-portal-tab-content">
            <PatientPortal
              session={session}
              onLoginSuccess={handleLoginSuccess}
              doctors={doctors}
              preSelectedDoctor={preSelectedDoctor}
              clearPreSelectedDoctor={() => setPreSelectedDoctor(null)}
            />
          </div>
        )}

        {currentTab === 'admin-portal' && (
          <div className="animate-fade-in" id="admin-portal-tab-content">
            <AdminPortal
              session={session}
              onLoginSuccess={handleLoginSuccess}
              doctors={doctors}
              refreshDoctors={() => setRefreshTrigger(t => t + 1)}
            />
          </div>
        )}
      </main>

      {/* 3. Global Footer Component */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-12" id="application-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 text-left mb-10 pb-10 border-b border-slate-800">
            {/* Column 1: Hospital Logo */}
            <div className="md:col-span-5 space-y-4">
              <span className="flex items-center space-x-2 text-white font-bold text-lg tracking-tight">
                <HeartPulse className="h-6 w-6 text-blue-500" />
                <span>WellCare <span className="text-blue-400">Hospital</span></span>
              </span>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                WellCare Hospital represents modern clinical expertise and patient-first scheduling technology. Explore doctor directories, book consultation hours instantly, and track appointments in real time.
              </p>
              <p className="text-xs text-slate-500 font-mono">
                Development Host: <span className="text-blue-400">Port 3000 Ingress</span>
              </p>
            </div>

            {/* Column 2: Useful portal links */}
            <div className="md:col-span-3 space-y-3">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider font-sans">Quick Portals</h4>
              <ul className="space-y-1 text-xs">
                <li><button onClick={() => setCurrentTab('home')} className="hover:text-white cursor-pointer py-1 block">Hospital Homepage</button></li>
                <li><button onClick={() => setCurrentTab('about')} className="hover:text-white cursor-pointer py-1 block">Clinical Personnel & Values</button></li>
                <li><button onClick={() => setCurrentTab('doctors')} className="hover:text-white cursor-pointer py-1 block">Specialists Directory</button></li>
                <li><button onClick={() => setCurrentTab('symptom-check')} className="hover:text-white cursor-pointer py-1 block">AI Symptom Check</button></li>
                <li><button onClick={() => setCurrentTab('patient-portal')} className="hover:text-white cursor-pointer py-1 block">Patient Dashboard Hub</button></li>
                <li><button onClick={() => setCurrentTab('admin-portal')} className="hover:text-white cursor-pointer py-1 block">Administrative Dashboard</button></li>
              </ul>
            </div>

            {/* Column 3: Contacts */}
            <div className="md:col-span-4 space-y-3 text-xs">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider font-sans">Helpdesk coordinates</h4>
              <div className="space-y-2">
                <span className="flex items-start space-x-2">
                  <Phone className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Clinical Hotline: +1 (800) WELLCARE (935-5227)</span>
                </span>
                <span className="flex items-start space-x-2">
                  <Mail className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" />
                  <span>Administrative Queries: billing@wellcarehospital.com</span>
                </span>
                <span className="flex items-start space-x-2">
                  <Clock className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                  <span>Accredited Trauma Admissions: Active 24/7/365</span>
                </span>
              </div>
            </div>
          </div>

          {/* Social licenses and disclaimer */}
          <div className="flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-500 gap-4">
            <p>© {new Date().getFullYear()} WellCare Hospital Ltd. All clinical rights reserved.</p>
            <p>Accredited Joint Commission (JCI) No. 891-238491-NY</p>
          </div>
        </div>
      </footer>

      {/* 4. Global Chatbot Widget */}
      <ChatbotWidget />

      {/* 5. Global Notification Center */}
      <NotificationCenter session={session} />

    </div>
  );
}
