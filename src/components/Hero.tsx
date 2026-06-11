import React from 'react';
import { Calendar, Phone, Activity, Clock, ShieldCheck, HeartPulse } from 'lucide-react';

interface HeroProps {
  onBookAppointmentClick: () => void;
  onExploreDoctorsClick: () => void;
}

export default function Hero({ onBookAppointmentClick, onExploreDoctorsClick }: HeroProps) {
  return (
    <div className="bg-slate-50 py-10" id="hero-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {/* Main Blue Card */}
        <div className="bg-blue-600 rounded-[32px] p-8 sm:p-12 lg:p-16 text-white relative overflow-hidden shadow-2xl shadow-blue-900/10">
          
          {/* Decorative Geometry */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-blue-400 rounded-full opacity-20 pointer-events-none"></div>
          <div className="absolute bottom-0 right-12 w-64 h-64 border-[24px] border-blue-400/10 rounded-full pointer-events-none animate-pulse"></div>
          <div className="absolute top-1/2 left-1/3 w-32 h-32 border-4 border-blue-300/10 rounded-full pointer-events-none"></div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
            
            {/* Text Content */}
            <div className="lg:col-span-7 space-y-6 text-left" id="hero-text-block">
              <div className="inline-flex items-center space-x-2 bg-blue-500/30 backdrop-blur-md border border-blue-400/50 px-3.5 py-1.5 rounded-full text-white text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4" />
                <span>Accredited Modern Healthcare Facility</span>
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-sans font-black text-white tracking-tight leading-tight">
                World-Class <br className="hidden sm:inline" />
                Medical Care.
              </h1>
              
              <p className="text-sm sm:text-base text-blue-100 max-w-xl font-medium leading-relaxed">
                Access top-rated specialists, manage your health history, and book appointments 24/7 with WellCare's streamlined patient portal and clinical diagnostics center.
              </p>

              {/* CTA buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <button
                  onClick={onBookAppointmentClick}
                  className="inline-flex items-center justify-center space-x-2 px-6 py-3.5 bg-white text-blue-600 hover:bg-blue-50 font-bold rounded-xl shadow-lg shadow-blue-900/20 cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0 duration-150"
                  id="hero-book-cta"
                >
                  <Calendar className="h-5 w-5" />
                  <span>Book Appointment</span>
                </button>
                
                <button
                  onClick={onExploreDoctorsClick}
                  className="inline-flex items-center justify-center space-x-2 px-6 py-3.5 bg-blue-500/30 backdrop-blur-md border border-blue-400 text-white font-bold rounded-xl hover:bg-blue-500/50 cursor-pointer transition-colors"
                  id="hero-doctors-cta"
                >
                  <span>Explore Specialists</span>
                </button>
              </div>

              {/* Core Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-blue-450/40">
                <div className="flex items-center space-x-3">
                  <div className="bg-blue-500/30 p-2.5 rounded-xl text-white">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-blue-200 font-mono font-bold uppercase tracking-wider">EMERGENCY RUNS</p>
                    <p className="text-sm font-black text-white">24/7 Service</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="bg-blue-500/30 p-2.5 rounded-xl text-white">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-blue-200 font-mono font-bold uppercase tracking-wider">HELPLINE FAST</p>
                    <p className="text-sm font-black text-white">1-800-WELLCARE</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="bg-blue-500/30 p-2.5 rounded-xl text-white">
                    <HeartPulse className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-blue-200 font-mono font-bold uppercase tracking-wider">PANEL LIST</p>
                    <p className="text-sm font-black text-white">50+ Specialists</p>
                  </div>
                </div>
              </div>

            </div>

            {/* Graphical/Image Container */}
            <div className="lg:col-span-5 relative" id="hero-graphic-block">
              <div className="absolute inset-0 bg-blue-400 rounded-3xl transform rotate-3 scale-102 opacity-30 blur-xs"></div>
              <img 
                src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=600" 
                alt="Medical Staff" 
                className="relative z-10 w-full h-[320px] sm:h-[400px] object-cover rounded-3xl shadow-2xl border-4 border-white/20"
                referrerPolicy="no-referrer"
                id="hero-cover-img"
              />
              
              {/* Live Indicator overlay decoration */}
              <div className="absolute -bottom-6 -left-6 z-20 bg-white p-4 rounded-2xl shadow-xl border border-slate-200 flex items-center space-x-3 text-slate-800">
                <div className="h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                  <Activity className="h-5.5 w-5.5 animate-pulse" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Status</p>
                  <p className="text-sm font-black text-blue-900">Admissions Open</p>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Trust & Metrics Section */}
        <div className="mt-12 bg-slate-900 text-white rounded-[24px] border border-slate-800 shadow-md relative overflow-hidden" id="metrics-bar">
          <div className="absolute -top-12 -left-12 w-32 h-32 border-8 border-white/5 rounded-full pointer-events-none"></div>
          <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-blue-500/5 rounded-full pointer-events-none"></div>
          
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div>
                <p className="text-3xl sm:text-4xl font-extrabold font-mono text-blue-400" id="metric-years">15+</p>
                <p className="text-xs text-slate-300 mt-1 font-semibold uppercase tracking-wider font-sans">Years of Clinical Excellence</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-extrabold font-mono text-teal-400" id="metric-patients">45k+</p>
                <p className="text-xs text-slate-300 mt-1 font-semibold uppercase tracking-wider font-sans">Happy Recovered Patients</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-extrabold font-mono text-indigo-400" id="metric-doctors">85+</p>
                <p className="text-xs text-slate-300 mt-1 font-semibold uppercase tracking-wider font-sans">Top Panel Medical Experts</p>
              </div>
              <div>
                <p className="text-3xl sm:text-4xl font-extrabold font-mono text-purple-400" id="metric-rooms">250+</p>
                <p className="text-xs text-slate-300 mt-1 font-semibold uppercase tracking-wider font-sans">State of Art Hospital Beds</p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
