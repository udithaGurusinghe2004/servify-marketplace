import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Wrench, Shield, User, LogOut, LayoutDashboard, Search, Bell, Moon, Sun, CheckCircle } from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout, isCustomer, isProvider, isAdmin } = useAuth();
  const { onlineUsers } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (isAdmin) return '/admin';
    if (isProvider) return '/provider/dashboard';
    return '/customer/dashboard';
  };

  return (
    <header className="sticky top-0 z-40 bg-base-100/90 backdrop-blur-md border-b border-base-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Servify
              </span>
              <span className="hidden sm:inline-block ml-1.5 text-[10px] uppercase font-bold tracking-widest text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                Local Services
              </span>
            </div>
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
            <Link
              to="/"
              className={`transition-colors hover:text-emerald-600 ${
                location.pathname === '/' ? 'text-emerald-600 font-semibold' : 'text-base-content/80'
              }`}
            >
              Home
            </Link>
            <Link
              to="/services"
              className={`transition-colors hover:text-emerald-600 ${
                location.pathname.startsWith('/services') ? 'text-emerald-600 font-semibold' : 'text-base-content/80'
              }`}
            >
              Find Specialists
            </Link>
            {isAuthenticated && (
              <Link
                to={getDashboardPath()}
                className={`transition-colors hover:text-emerald-600 flex items-center space-x-1.5 ${
                  location.pathname.includes('dashboard') || location.pathname === '/admin'
                    ? 'text-emerald-600 font-semibold'
                    : 'text-base-content/80'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>
                  {isAdmin && 'Admin Portal'}
                  {isProvider && 'Provider Dashboard'}
                  {isCustomer && 'Customer Dashboard'}
                </span>
              </Link>
            )}
          </nav>

          {/* Right Action Menu */}
          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <div className="dropdown dropdown-end">
                <label tabIndex={0} className="btn btn-ghost btn-circle avatar online">
                  <div className="w-10 rounded-full ring-2 ring-emerald-500/30 overflow-hidden">
                    <img
                      src={
                        user?.avatar ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=059669&color=fff`
                      }
                      alt={user?.name}
                    />
                  </div>
                </label>
                <ul
                  tabIndex={0}
                  className="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow-2xl bg-base-100 rounded-2xl w-60 border border-base-200"
                >
                  <li className="menu-title px-3 py-2 border-b border-base-200 mb-1">
                    <span className="font-bold text-base-content text-sm block">{user?.name}</span>
                    <span className="text-[11px] uppercase tracking-wider text-emerald-600 font-semibold block">
                      {user?.role}
                    </span>
                    <span className="text-xs text-base-content/60 font-normal truncate block">{user?.email}</span>
                  </li>

                  <li>
                    <Link to={getDashboardPath()} className="py-2.5">
                      <LayoutDashboard className="w-4 h-4 text-emerald-600" />
                      <span>My Dashboard</span>
                    </Link>
                  </li>

                  {isProvider && (
                    <li>
                      <div className="flex items-center justify-between py-2.5">
                        <span className="text-xs">Live Status</span>
                        <span className="badge badge-sm badge-success text-white">Online</span>
                      </div>
                    </li>
                  )}

                  <li className="border-t border-base-200 mt-1">
                    <button onClick={handleLogout} className="py-2.5 text-error hover:bg-error/10">
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login" className="btn btn-ghost btn-sm text-sm">
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="btn btn-sm btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-xl px-4"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
