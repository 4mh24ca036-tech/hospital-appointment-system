import React from 'react';
import { Award, Users, CheckCircle, ShieldCheck } from 'lucide-react';

export default function AboutUs() {
  const values = [
    {
      title: 'Professional Care',
      desc: 'All our clinicians undergo continuous evaluation and validation to provide top tier medical assistance.',
      icon: Award,
      color: 'bg-blue-50 text-blue-600'
    },
    {
      title: 'Patient-First Policy',
      desc: 'Our workflow centers around patients, ensuring comfortable environments and clear treatment plans.',
      icon: Users,
      color: 'bg-teal-50 text-teal-600'
    },
    {
      title: 'Secure & Confidential',
      desc: 'We store health records with professional discretion, safeguarding user credentials and histories.',
      icon: ShieldCheck,
      color: 'bg-indigo-50 text-indigo-600'
    }
  ];

  return (
    <div className="bg-white py-16 text-left" id="about-us-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Title */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <p className="text-xs font-bold text-blue-600 font-mono uppercase tracking-widest">About WellCare</p>
          <h2 className="text-3xl font-sans font-black text-slate-900 sm:text-4xl mt-1">
            Pioneering Professional Healthcare Since 2011
          </h2>
          <div className="h-1 w-16 bg-blue-600 mx-auto mt-4 rounded-full"></div>
          <p className="mt-4 text-sm text-slate-500 leading-relaxed font-medium">
            WellCare Hospital has spent over a decade delivering excellent inpatient treatment, preventative care programs, and specialist services in our smart medical hub. We serve over 150 patients daily with utmost precision.
          </p>
        </div>

        {/* Content columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-20">
          <div className="lg:col-span-6 space-y-6">
            <h3 className="text-2xl font-sans font-black text-slate-900">
              Why Patients Choose WellCare Hospital
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-medium">
              We leverage modern equipment, computerized clinical records, and optimized booking sequences to make healthcare stress-free. Whether scheduling minor checkups or coordinating chronic physical therapy, our team ensures rapid response and high clinical standards.
            </p>

            <ul className="space-y-4 pt-2">
              {[
                'Same-day appointment confirmations with real-time slot lock',
                'Advanced pathology laboratory & 3D radiology imaging',
                'Emergency trauma ambulance support accessible 24/7',
                'Comprehensive medical insurance support across major providers',
              ].map((item, idx) => (
                <li key={idx} className="flex items-start space-x-3 text-xs text-slate-700 font-medium">
                  <CheckCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-600 rounded-3xl transform rotate-2 opacity-5 scale-102"></div>
              <img 
                src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=600" 
                alt="Hospital Facility" 
                className="relative z-10 w-full h-[355px] object-cover rounded-3xl shadow-lg border border-slate-200"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>

        {/* Values Section */}
        <div className="border-t border-slate-150 pt-16">
          <p className="text-center text-[10px] font-mono font-bold text-blue-600 uppercase tracking-widest mb-10">Our Standard Values</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((v, i) => {
              const Icon = v.icon;
              return (
                <div key={i} className="bg-slate-50 border border-slate-200/80 p-8 rounded-[24px] text-left relative overflow-hidden group hover:shadow-md hover:border-slate-300 transition-all duration-300">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full pointer-events-none group-hover:scale-110 transition-transform"></div>
                  <div className={`inline-block p-3 rounded-xl ${v.color} mb-5 shadow-xs`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mb-2">{v.title}</h4>
                  <p className="text-xs text-slate-550 leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
