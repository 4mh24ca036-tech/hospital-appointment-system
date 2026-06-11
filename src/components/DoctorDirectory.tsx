import React, { useState } from 'react';
import { Search, Calendar, Clock, Stethoscope } from 'lucide-react';
import { Doctor } from '../types';

interface DoctorDirectoryProps {
  doctors: Doctor[];
  onBookDoctor: (doctor: Doctor) => void;
}

export default function DoctorDirectory({ doctors, onBookDoctor }: DoctorDirectoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('All');

  // Extra unique specializations for filter pills
  const specializations = ['All', ...Array.from(new Set(doctors.map(d => d.specialization)))];

  const filteredDoctors = doctors.filter(doc => {
    const matchesSearch = doc.doctor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          doc.specialization.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSpecialty = selectedSpecialization === 'All' || doc.specialization === selectedSpecialization;
    return matchesSearch && matchesSpecialty;
  });

  return (
    <div className="bg-slate-50 py-16 text-left" id="doctors-directory-container">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Title */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="text-xs font-bold text-blue-600 font-mono uppercase tracking-widest">Medical Panel</p>
          <h2 className="text-3xl font-sans font-black text-slate-900 sm:text-4xl mt-1">Meet Our Healthcare Experts</h2>
          <div className="h-1 w-16 bg-blue-600 mx-auto mt-4 rounded-full"></div>
          <p className="mt-4 text-sm text-slate-550 leading-relaxed font-medium">
            Choose from our board-certified clinical specialists. Filter by medical department, review consultation day availabilities, and schedule custom slots.
          </p>
        </div>

        {/* Filters and Search Bar Container */}
        <div className="bg-white border border-slate-200 p-6 sm:p-8 rounded-[24px] shadow-sm mb-10 space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/40 rounded-full -mr-10 -mt-10 pointer-events-none"></div>
          
          <div className="relative max-w-md z-10">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by specialist name or medical department..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-105 bg-white text-slate-850 font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              id="doctor-search-input"
            />
          </div>

          <div className="relative z-10">
            <p className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase mb-3 text-left">Filter by Department</p>
            <div className="flex flex-wrap gap-2">
              {specializations.map((spec) => (
                <button
                  key={spec}
                  onClick={() => setSelectedSpecialization(spec)}
                  className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                    selectedSpecialization === spec
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                      : 'bg-slate-100 text-slate-650 hover:bg-slate-250 border border-slate-200/50'
                  }`}
                  id={`pill-specialty-${spec.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Doctor Grid results */}
        {filteredDoctors.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200" id="no-doctors-found">
            <Stethoscope className="h-12 w-12 text-slate-305 mx-auto mb-3" />
            <p className="text-slate-600 font-bold text-lg">No matching doctors found.</p>
            <p className="text-slate-405 text-sm mt-1">Try modifying your search text or department filter pills.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" id="doctors-cards-grid">
            {filteredDoctors.map((doc) => (
              <div 
                key={doc.doctor_id} 
                className="bg-white border border-slate-200 rounded-[24px] shadow-sm overflow-hidden flex flex-col hover:shadow-md hover:border-slate-300 transition-all duration-300 transform hover:-translate-y-1"
                id={`doctor-card-${doc.doctor_id}`}
              >
                {/* Doctor Photo */}
                <div className="relative h-56 bg-slate-100 overflow-hidden group">
                  <img
                    src={doc.photo_url || "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400"}
                    alt={doc.doctor_name}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    id={`doctor-photo-${doc.doctor_id}`}
                  />
                  <div className="absolute top-4 right-4 bg-blue-600 text-white text-[9px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-widest shadow-xs">
                    {doc.specialization}
                  </div>
                </div>

                {/* Doctor Details */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">{doc.doctor_name}</h3>
                    <p className="text-xs font-semibold text-slate-400 italic mt-0.5">{doc.specialization} specialist</p>

                    {/* Operational Details */}
                    <div className="mt-4 space-y-3.5 border-t border-slate-100 pt-4 text-left">
                      {/* Available Days */}
                      <div className="flex items-start space-x-2.5 text-xs text-slate-600">
                        <Calendar className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-slate-700">Available Days: </span>
                          <span className="text-slate-550 font-medium">{doc.available_days.join(', ')}</span>
                        </div>
                      </div>

                      {/* Available Time Slots */}
                      <div className="flex items-start space-x-2.5 text-xs text-slate-600">
                        <Clock className="h-4 w-4 text-teal-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-slate-700">Consultation Slots: </span>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {doc.available_slots.slice(0, 3).map((slot, index) => (
                              <span key={index} className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 rounded text-[10px] font-mono font-bold leading-tight">
                                {slot}
                              </span>
                            ))}
                            {doc.available_slots.length > 3 && (
                              <span className="px-1.5 py-0.5 bg-blue-50 border border-blue-100 text-blue-600 rounded text-[10px] font-mono leading-tight font-bold">
                                +{doc.available_slots.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Booking CTA Button */}
                  <div className="pt-6 mt-6 border-t border-slate-100">
                    <button
                      onClick={() => onBookDoctor(doc)}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all hover:shadow-lg hover:shadow-blue-600/10 cursor-pointer flex items-center justify-center space-x-2"
                      id={`btn-book-doc-${doc.doctor_id}`}
                    >
                      <Calendar className="h-4.5 w-4.5" />
                      <span>Book Consultation</span>
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
