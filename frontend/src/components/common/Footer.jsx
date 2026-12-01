import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, ShieldCheck, PhoneCall, Zap, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-md">
                <Wrench className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">Servify</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Your trusted local marketplace for essential day-to-day household repairs and maintenance services.
              Connect, call, and confirm work with verified technicians.
            </p>
            <div className="flex items-center space-x-2 text-xs text-emerald-400 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/50 w-fit">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Professionals Only</span>
            </div>
          </div>

          {/* Quick Categories */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 uppercase tracking-wider">Top Services</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/services?category=electrical-repair" className="hover:text-emerald-400 transition-colors">
                  Electrical Repair & Wiring
                </Link>
              </li>
              <li>
                <Link to="/services?category=plumbing-pipe-fitting" className="hover:text-emerald-400 transition-colors">
                  Plumbing & Leakages
                </Link>
              </li>
              <li>
                <Link to="/services?category=ac-appliance-repair" className="hover:text-emerald-400 transition-colors">
                  AC & Appliance Servicing
                </Link>
              </li>
              <li>
                <Link to="/services?category=carpentry-furniture" className="hover:text-emerald-400 transition-colors">
                  Carpentry & Lock Fitting
                </Link>
              </li>
              <li>
                <Link to="/services?category=house-cleaning-maid" className="hover:text-emerald-400 transition-colors">
                  House Cleaning & Maid
                </Link>
              </li>
            </ul>
          </div>

          {/* Key Advantages */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 uppercase tracking-wider">How We Work</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start space-x-2">
                <PhoneCall className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <span>Call & Confirm: Direct real-time audio/video coordination before arriving.</span>
              </li>
              <li className="flex items-start space-x-2">
                <Zap className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <span>Redis Leaderboard: Live ratings computed instantly via Upstash Redis.</span>
              </li>
              <li className="flex items-start space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <span>Admin Verified: Strict identity verification of local contractors.</span>
              </li>
            </ul>
          </div>

          {/* Portal Roles */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4 uppercase tracking-wider">User Portals</h4>
            <div className="space-y-2 text-sm">
              <Link to="/login" className="block text-slate-400 hover:text-white transition-colors">
                Customer Sign In & Bookings
              </Link>
              <Link to="/register?role=provider" className="block text-emerald-400 font-medium hover:underline">
                Register as Service Provider &rarr;
              </Link>
              <Link to="/login" className="block text-slate-400 hover:text-white transition-colors">
                Admin Control Room
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 text-center sm:flex sm:justify-between sm:items-center text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} Servify Platform. University Project MERN Stack Application.</p>
          <p className="mt-2 sm:mt-0 flex items-center justify-center space-x-1">
            <span>Built with React, Node, Express, MongoDB, Tailwind, DaisyUI & Redis</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
