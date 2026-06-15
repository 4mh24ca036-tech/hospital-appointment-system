import React, { useState } from 'react';
import { Activity, LogOut, User, ShieldAlert, Menu, X, Pill } from 'lucide-react';
import { UserSession } from '../types';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  session: UserSession | null;
  onLogout: () => void;
}

export default function Navbar({ currentTab, setCurrentTab, session, onLogout }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About Us' },
    { id: 'doctors', label: 'Our Doctors' },
    { id: 'symptom-check', label: 'Symptom Check' },
    { id: 'contact', label: 'Contact Us' },
  ];

  const handleTabClick = (tabId: string) => {
    setCurrentTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm" id="nav-container">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <button 
              onClick={() => handleTabClick('home')} 
              className="flex items-center space-x-2 font-bold text-xl tracking-tight cursor-pointer focus:outline-hidden"
              id="logo-button"
            >
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">WellCare<span className="text-blue-600">Hospital</span></span>
            </button>
          </div>

          {/* Desktop Nav Items */}
          <div className="hidden md:flex items-center space-x-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                  currentTab === item.id
                    ? 'text-blue-600 bg-blue-50/50'
                    : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                }`}
                id={`nav-item-${item.id}`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* User Auth Buttons & Portal Links */}
          <div className="hidden md:flex items-center space-x-3 border-l pl-8 border-slate-200">
            {session ? (
              <div className="flex items-center space-x-4">
                {session.type === 'admin' ? (
                  <button
                    onClick={() => handleTabClick('admin-portal')}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-red-100 text-xs font-semibold uppercase tracking-wider text-red-700 bg-red-50/50 hover:bg-red-50 cursor-pointer ${
                      currentTab === 'admin-portal' ? 'ring-2 ring-red-200' : ''
                    }`}
                    id="nav-admin-chip"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    <span>Admin Panel</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleTabClick('patient-portal')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-blue-100 text-[10px] font-bold uppercase tracking-widest text-blue-700 bg-blue-50/50 hover:bg-blue-50 cursor-pointer ${
                        currentTab === 'patient-portal' ? 'ring-2 ring-blue-300' : ''
                      }`}
                      id="nav-patient-chip"
                    >
                      <User className="h-4 w-4" />
                      <span>My Dashboard</span>
                    </button>
                    <button
                      onClick={() => handleTabClick('medicine-reminders')}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-emerald-100 text-[10px] font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50/50 hover:bg-emerald-50 cursor-pointer ${
                        currentTab === 'medicine-reminders' ? 'ring-2 ring-emerald-300' : ''
                      }`}
                      id="nav-reminders-chip"
                    >
                      <Pill className="h-4 w-4" />
                      <span>My Reminders</span>
                    </button>
                  </>
                )}
                
                <div className="text-right">
                  <p className="text-[10px] text-slate-550 uppercase font-bold tracking-wider">Patient</p>
                  <p className="text-xs font-bold text-slate-900 truncate max-w-[150px]" title={session.nameOrUsername}>
                    {session.nameOrUsername}
                  </p>
                </div>

                <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold uppercase font-mono shadow-inner">
                  {session.nameOrUsername.charAt(0)}
                </div>

                <button
                  onClick={onLogout}
                  className="p-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer hover:border-red-100"
                  title="Logout"
                  id="nav-logout-btn"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleTabClick('patient-portal')}
                  className="px-4 py-2 border border-slate-200 hover:border-blue-500 rounded-lg text-xs font-bold uppercase tracking-widest text-slate-700 hover:text-blue-600 hover:bg-blue-50/30 transition-colors cursor-pointer"
                  id="nav-signin-btn"
                >
                  Patient Hub
                </button>
                <button
                  onClick={() => handleTabClick('admin-portal')}
                  className="px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-slate-600 hover:text-slate-900 border border-transparent hover:bg-slate-50 transition-colors cursor-pointer"
                  id="nav-admin-btn"
                >
                  Admin Portal
                </button>
              </div>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-gray-600 hover:text-blue-600 hover:bg-gray-100 focus:outline-hidden cursor-pointer"
              aria-label="Toggle menu"
              id="mobile-menu-toggle"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-blue-50 px-2 pt-2 pb-4 space-y-1" id="mobile-menu-container">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className={`block w-full text-left px-4 py-2.5 rounded-lg text-base font-medium transition-colors ${
                currentTab === item.id
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-blue-600'
              }`}
              id={`mobile-nav-item-${item.id}`}
            >
              {item.label}
            </button>
          ))}
          
          <div className="border-t border-gray-100 my-2 pt-2">
            {session ? (
              <div className="px-4 py-2">
                <p className="text-xs text-gray-400 font-mono">Signed in as</p>
                <p className="text-base font-semibold text-gray-800 mb-2 truncate">
                  {session.nameOrUsername}
                </p>
                {session.type === 'admin' ? (
                  <button
                    onClick={() => handleTabClick('admin-portal')}
                    className="flex items-center space-x-2 text-red-600 py-2 text-sm font-medium w-full hover:text-red-700"
                    id="mobile-nav-admin"
                  >
                    <ShieldAlert className="h-4.5 w-4.5" />
                    <span>Go to Admin Panel</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleTabClick('patient-portal')}
                      className="flex items-center space-x-2 text-blue-600 py-2 text-sm font-medium w-full hover:text-blue-700"
                      id="mobile-nav-patient"
                    >
                      <User className="h-4.5 w-4.5" />
                      <span>Go to My Dashboard</span>
                    </button>
                    <button
                      onClick={() => handleTabClick('medicine-reminders')}
                      className="flex items-center space-x-2 text-emerald-600 py-2 text-sm font-medium w-full hover:text-emerald-700"
                      id="mobile-nav-reminders"
                    >
                      <Pill className="h-4.5 w-4.5" />
                      <span>My Medicine Reminders</span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 text-gray-600 py-2 mt-2 text-sm font-medium w-full border-t border-gray-50 text-red-500 hover:text-red-700 hover:bg-red-50 px-2 rounded-md"
                  id="mobile-nav-logout"
                >
                  <LogOut className="h-4.5 w-4.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="px-4 py-2 space-y-2">
                <button
                  onClick={() => handleTabClick('patient-portal')}
                  className="block w-full text-center px-4 py-2.5 border border-blue-500 text-blue-600 rounded-lg text-sm font-semibold hover:bg-blue-50"
                  id="mobile-signin-btn"
                >
                  Patient Hub
                </button>
                <button
                  onClick={() => handleTabClick('admin-portal')}
                  className="block w-full text-center px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
                  id="mobile-admin-btn"
                >
                  Admin Portal
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
