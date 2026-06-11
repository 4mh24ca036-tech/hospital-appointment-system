import React, { useState } from 'react';
import { Mail, Phone, MapPin, Clock, ShieldAlert, Send } from 'lucide-react';

export default function ContactUs() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.email && formData.message) {
      setIsSubmitted(true);
      // Reset after a timer or leave success
    }
  };

  return (
    <div className="bg-slate-50 py-16 text-left" id="contact-us-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Title */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <p className="text-xs font-bold text-blue-600 font-mono uppercase tracking-widest">Connect</p>
          <h2 className="text-3xl font-sans font-black text-slate-900 sm:text-4xl mt-1">Get In Touch With WellCare</h2>
          <div className="h-1 w-16 bg-blue-600 mx-auto mt-4 rounded-full"></div>
          <p className="mt-4 text-xs sm:text-sm text-slate-500 leading-relaxed font-medium">
            Have questions about clinical insurance? Need coordinate adjustments or specialized inquiry handling? Contact our operations office or mail team.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Column 1: Hospital Address Coordinates */}
          <div className="lg:col-span-4 space-y-6 text-left" id="contact-info-block">
            
            {/* Quick Emergency Assistance Callout */}
            <div className="bg-red-50 border border-red-200 p-6 rounded-[24px] flex items-start space-x-4 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/5 rounded-full pointer-events-none"></div>
              <ShieldAlert className="h-6 w-6 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-red-900 uppercase font-mono tracking-wider">Emergency Fast-Rescue Line</h4>
                <p className="text-xs text-red-700/90 mt-1.5 leading-relaxed">If you require immediate trauma team response, dial our dedicated fast rescue operations line.</p>
                <p className="text-base font-black text-red-600 mt-2 font-mono" id="hotline-phone">+1 (800) 999-9111</p>
              </div>
            </div>

            {/* Main Details Cards group */}
            <div className="bg-white border border-slate-200 p-6 rounded-[24px] space-y-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full pointer-events-none"></div>
              
              {/* Address */}
              <div className="flex items-start space-x-4">
                <div className="bg-blue-50 p-2.5 rounded-xl text-blue-600 shrink-0 shadow-xs">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">Hospital Address</h4>
                  <p className="text-xs text-slate-655 mt-1.5 leading-relaxed font-medium">
                    742 Medical Research Boulevard,<br />
                    Suite 100, clinical hub district,<br />
                    New York, NY 10001
                  </p>
                </div>
              </div>

              {/* Emails */}
              <div className="flex items-start space-x-4 border-t border-slate-100 pt-5">
                <div className="bg-teal-50 p-2.5 rounded-xl text-teal-600 shrink-0 shadow-xs">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">Corporate Email</h4>
                  <p className="text-xs text-slate-655 mt-1.5 leading-relaxed font-semibold">
                    General: <a href="mailto:info@wellcarehospital.com" className="hover:underline text-blue-600 font-bold">info@wellcarehospital.com</a><br />
                    Admissions: <a href="mailto:booking@wellcarehospital.com" className="hover:underline text-blue-600 font-bold">booking@wellcarehospital.com</a>
                  </p>
                </div>
              </div>

              {/* Operating hours */}
              <div className="flex items-start space-x-4 border-t border-slate-100 pt-5">
                <div className="bg-indigo-50 p-2.5 rounded-xl text-indigo-600 shrink-0 shadow-xs">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">Working Hours</h4>
                  <p className="text-xs text-slate-655 mt-1.5 leading-relaxed font-medium">
                    Emergency care: <span className="font-bold text-emerald-600 font-mono">24/7/365</span><br />
                    Clinic Consultations: Daily 8am - 8pm<br />
                    Admin Operations: Mon-Fri 9am - 5pm
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* Column 2: Interactive message Form */}
          <div className="lg:col-span-8 bg-white border border-slate-200 p-8 rounded-[24px] shadow-sm relative overflow-hidden" id="contact-form-block">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full -mr-16 -mt-16 pointer-events-none"></div>
            
            <h3 className="text-lg font-sans font-black text-slate-900 mb-1 relative z-10">Send Us an Inquiry</h3>
            <p className="text-xs text-slate-450 mb-6 relative z-10 leading-relaxed font-medium">Our customer support officers will respond back to your inquiry via your designated email inbox within 24 business hours.</p>

            {isSubmitted ? (
              <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-2xl text-center space-y-4" id="contact-success-state">
                <div className="h-12 w-12 bg-emerald-500 rounded-full text-white mx-auto flex items-center justify-center font-bold text-xl shadow-xs">✓</div>
                <h4 className="text-base font-sans font-black text-emerald-900">Inquiry Received Successfully!</h4>
                <p className="text-xs text-emerald-800 leading-relaxed">Thank you for contacting WellCare Hospital. A desk specialist has been mapped to review your query.</p>
                <button
                  onClick={() => {
                    setIsSubmitted(false);
                    setFormData({ name: '', email: '', subject: '', message: '' });
                  }}
                  className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest cursor-pointer shadow-xs"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 relative z-10" id="contact-inquiry-form">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-600">Full Name</label>
                    <input
                      required
                      type="text"
                      className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                      placeholder="Jane Doe"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      id="contact-name-input"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-bold text-slate-600">Email Address</label>
                    <input
                      required
                      type="email"
                      className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                      placeholder="jane@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      id="contact-email-input"
                    />
                  </div>
                </div>

                {/* Subject */}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-slate-600">Subject</label>
                  <input
                    type="text"
                    className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                    placeholder="e.g. Schedule inquiries, Insurance details..."
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    id="contact-subject-input"
                  />
                </div>

                {/* Message */}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-bold text-slate-600">Message Details</label>
                  <textarea
                    required
                    rows={4}
                    className="w-full border border-slate-205 rounded-xl p-3 text-xs bg-white text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-105"
                    placeholder="Enter your message detail here..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    id="contact-message-input"
                  ></textarea>
                </div>

                <div className="text-left pt-2">
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-[10px] uppercase tracking-widest transition-transform hover:-translate-y-0.5 inline-flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
                    id="contact-submit-btn"
                  >
                    <Send className="h-4.5 w-4.5" />
                    <span>Send Message</span>
                  </button>
                </div>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
