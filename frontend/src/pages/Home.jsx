import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryAPI, providerAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import {
  Wrench,
  Zap,
  Hammer,
  AirVent,
  Sparkles,
  Paintbrush,
  PhoneCall,
  ShieldCheck,
  Star,
  Search,
  MapPin,
  Clock,
  ArrowRight,
  CheckCircle,
  Users,
} from 'lucide-react';

const iconMap = {
  Zap: Zap,
  Wrench: Wrench,
  Hammer: Hammer,
  AirVent: AirVent,
  Sparkles: Sparkles,
  Paintbrush: Paintbrush,
};

export const Home = () => {
  const navigate = useNavigate();
  const { startCall, onlineUsers } = useSocket();

  const [categories, setCategories] = useState([]);
  const [topProviders, setTopProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search form
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, provRes] = await Promise.all([
          categoryAPI.getAll(),
          providerAPI.getTopRated(6),
        ]);
        setCategories(catRes.data?.data || []);
        setTopProviders(provRes.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch home data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery) params.append('search', searchQuery);
    if (selectedCity) params.append('city', selectedCity);
    navigate(`/services?${params.toString()}`);
  };

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-900 text-white pt-16 pb-28">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 px-4 py-1.5 rounded-full text-emerald-400 text-xs font-semibold mb-6 animate-pulse">
            <Zap className="w-4 h-4" />
            <span>Instant Local Handyman & Physical Services</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Fix Anything at Home with <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">Trusted Local Specialists</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Need an electrician, plumber, carpenter or AC technician right now? Find verified nearby professionals,
            call directly to confirm work terms, and get the job done right.
          </p>

          {/* Search Box */}
          <form
            onSubmit={handleSearch}
            className="mt-10 max-w-3xl mx-auto bg-base-100 p-2 sm:p-3 rounded-2xl shadow-2xl flex flex-col sm:flex-row items-center gap-2 border border-slate-700/50"
          >
            <div className="flex items-center flex-1 w-full px-3 py-2 text-base-content">
              <Search className="w-5 h-5 text-emerald-600 mr-2 flex-shrink-0" />
              <input
                type="text"
                placeholder="What service do you need? (e.g. Electrician, Leak repair)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent focus:outline-none text-sm placeholder:text-base-content/50"
              />
            </div>

            <div className="flex items-center w-full sm:w-48 px-3 py-2 text-base-content border-t sm:border-t-0 sm:border-l border-base-200">
              <MapPin className="w-5 h-5 text-emerald-600 mr-2 flex-shrink-0" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full bg-transparent focus:outline-none text-sm cursor-pointer"
              >
                <option value="">All Locations</option>
                <option value="Colombo">Colombo</option>
                <option value="Kandy">Kandy</option>
                <option value="Galle">Galle</option>
                <option value="Gampaha">Gampaha</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-xl px-8"
            >
              Search
            </button>
          </form>

          {/* Key Metric Tags */}
          <div className="mt-10 flex flex-wrap justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>Admin Verified Technicians</span>
            </div>
            <div className="flex items-center space-x-2">
              <PhoneCall className="w-4 h-4 text-emerald-400" />
              <span>Call & Confirm Before Arrival</span>
            </div>
            <div className="flex items-center space-x-2">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span>Real-time Upstash Redis Ratings</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.slice(0, 6).map((cat) => {
            const Icon = iconMap[cat.icon] || Wrench;
            return (
              <Link
                key={cat._id}
                to={`/services?category=${cat.slug}`}
                className="group bg-base-100 p-5 rounded-2xl shadow-lg border border-base-200 hover:border-emerald-500 hover:shadow-xl transition-all flex flex-col items-center text-center"
              >
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Icon className="w-7 h-7" />
                </div>
                <h3 className="font-bold text-sm text-base-content group-hover:text-emerald-600 transition-colors">
                  {cat.name}
                </h3>
                <span className="text-[11px] text-base-content/60 mt-1">From ${cat.baseStartingPrice}/hr</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Unique Value Proposition: Call & Confirm Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-tr from-slate-900 to-slate-800 text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-slate-700">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center space-x-2 bg-emerald-500/20 text-emerald-400 text-xs font-semibold px-3 py-1 rounded-full mb-4">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Uni Project Highlight Feature</span>
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Call & Confirm Work Before Any Commitment
              </h2>
              <p className="mt-4 text-slate-300 leading-relaxed text-sm sm:text-base">
                Physical home repairs aren’t remote tasks — miscommunication about broken parts or arrival hours wastes
                everyone's time. With Servify’s built-in WebRTC audio/video call system, customers and technicians
                can speak immediately, inspect the problem, agree on pricing, and mark the booking as confirmed right on the call.
              </p>

              <div className="mt-6 space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">
                    1
                  </div>
                  <p className="text-sm text-slate-300">
                    <strong className="text-white">Request Service:</strong> Pick a technician based on skill & Redis rating.
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">
                    2
                  </div>
                  <p className="text-sm text-slate-300">
                    <strong className="text-white">Direct WebRTC Call:</strong> Ring the technician directly from your browser.
                  </p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">
                    3
                  </div>
                  <p className="text-sm text-slate-300">
                    <strong className="text-white">One-Click Work Confirmation:</strong> Lock in price and arrival time seamlessly.
                  </p>
                </div>
              </div>
            </div>

            {/* Visual Call Mockup Card */}
            <div className="bg-slate-950/80 p-6 rounded-2xl border border-slate-700/60 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping"></span>
                  <span className="text-xs uppercase font-mono tracking-wider text-emerald-400">Live Call Simulation</span>
                </div>
                <span className="badge badge-sm badge-success text-white">Encrypted WebRTC</span>
              </div>

              <div className="py-8 text-center">
                <div className="w-20 h-20 rounded-full mx-auto ring-4 ring-emerald-500/40 overflow-hidden mb-3">
                  <img
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80"
                    alt="Technician"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="font-bold text-white text-base">Kamal Bandara</h4>
                <p className="text-xs text-emerald-400 font-semibold">Master Electrician &bull; Colombo</p>
                <p className="text-xs text-slate-400 mt-2 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  &ldquo;I have the replacement 32A fuse in my toolkit. Will arrive at your address by 9:30 AM.&rdquo;
                </p>
              </div>

              <div className="bg-emerald-950/50 border border-emerald-800/60 p-3 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400 block">Agreed Work Price</span>
                  <span className="text-white font-bold text-sm">$45.00</span>
                </div>
                <span className="badge badge-success text-white font-medium py-2">Call Confirmed</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Top Rated Providers (Redis Leaderboard) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1">
              <Star className="w-4 h-4 fill-emerald-600" />
              <span>Upstash Redis Leaderboard</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-base-content">
              Top Rated Service Specialists
            </h2>
          </div>
          <Link
            to="/services"
            className="mt-3 sm:mt-0 text-sm font-semibold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
          >
            <span>View All Providers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <span className="loading loading-spinner loading-lg text-emerald-600"></span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topProviders.map((provider) => (
              <div
                key={provider._id}
                className="bg-base-100 rounded-3xl p-6 shadow-sm border border-base-200 hover:shadow-xl hover:border-emerald-500/50 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="avatar">
                        <div className="w-14 h-14 rounded-2xl ring-2 ring-emerald-500/20 overflow-hidden">
                          <img
                            src={
                              provider.avatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(provider.name)}&background=059669&color=fff`
                            }
                            alt={provider.name}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <h4 className="font-bold text-base-content text-base">{provider.name}</h4>
                          {provider.isVerified && (
                            <ShieldCheck className="w-4 h-4 text-emerald-600" title="Verified Specialist" />
                          )}
                        </div>
                        <span className="text-xs text-base-content/60 font-medium">
                          {provider.providerProfile?.categoryName || 'Service Provider'} &bull; {provider.city}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 bg-amber-50 text-amber-700 px-2.5 py-1 rounded-xl text-xs font-bold border border-amber-200">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      <span>{provider.ratingAverage || '5.0'}</span>
                      <span className="text-amber-600/70 font-normal">({provider.ratingCount || 0})</span>
                    </div>
                  </div>

                  <p className="text-xs text-base-content/70 mt-4 line-clamp-2 leading-relaxed">
                    {provider.providerProfile?.bio || 'Experienced technician dedicated to high quality day-to-day service repair.'}
                  </p>

                  {/* Skills badges */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {provider.providerProfile?.skills?.slice(0, 3).map((skill, idx) => (
                      <span key={idx} className="badge badge-sm badge-ghost text-[11px]">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-base-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-base-content/60 block">Hourly Rate</span>
                    <span className="text-lg font-extrabold text-emerald-600">
                      ${provider.providerProfile?.hourlyRate || 30}
                      <span className="text-xs font-normal text-base-content/60">/hr</span>
                    </span>
                  </div>

                  <div className="flex space-x-2">
                    <Link
                      to={`/services/${provider._id}`}
                      className="btn btn-sm btn-outline rounded-xl text-xs"
                    >
                      Profile
                    </Link>
                    <Link
                      to={`/services/${provider._id}?book=true`}
                      className="btn btn-sm btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-xl text-xs px-4"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Provider CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-emerald-600 rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-extrabold">Are You a Skilled Local Technician?</h3>
            <p className="mt-2 text-emerald-100 text-sm leading-relaxed">
              Join Servify to receive immediate direct service bookings from homeowners in your area. Set your own
              rates, speak directly to clients, and build your digital reputation.
            </p>
          </div>
          <Link
            to="/register?role=provider"
            className="btn btn-white bg-white text-emerald-800 hover:bg-emerald-50 border-none rounded-2xl px-8 font-bold text-sm shadow-lg whitespace-nowrap"
          >
            Register as Service Specialist
          </Link>
        </div>
      </section>
    </div>
  );
};
