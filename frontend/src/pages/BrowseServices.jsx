import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { providerAPI, categoryAPI, bookingAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Filter,
  MapPin,
  Star,
  ShieldCheck,
  PhoneCall,
  Calendar,
  Clock,
  CheckCircle,
  X,
  SlidersHorizontal,
} from 'lucide-react';

export const BrowseServices = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { startCall, isUserOnline } = useSocket();

  const [providers, setProviders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '100');

  // Booking Modal State
  const [selectedProviderForBooking, setSelectedProviderForBooking] = useState(null);
  const [bookingFormData, setBookingFormData] = useState({
    serviceName: '',
    description: '',
    street: user?.address?.street || '',
    city: user?.city || 'Colombo',
    landmark: '',
    contactPhone: user?.phone || '',
    bookingDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    timeSlot: 'Morning (09:00 AM - 12:00 PM)',
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);

  // Fetch Providers and Categories
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await categoryAPI.getAll();
        setCategories(res.data?.data || []);
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    const fetchProviders = async () => {
      setLoading(true);
      try {
        const params = {};
        if (search) params.search = search;
        if (selectedCategory) params.category = selectedCategory;
        if (city) params.city = city;
        if (minRating) params.minRating = minRating;
        if (maxPrice) params.maxPrice = maxPrice;

        const res = await providerAPI.getAll(params);
        setProviders(res.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch providers', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProviders();
  }, [search, selectedCategory, city, minRating, maxPrice]);

  // Handle direct WebRTC Call to Provider
  const handleCallProvider = (provider) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    startCall({
      toUserId: provider._id,
      recipientName: provider.name,
      recipientAvatar: provider.avatar,
      recipientRole: 'provider',
      callType: 'audio',
    });
  };

  // Open Booking Modal
  const openBookingModal = (provider) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSelectedProviderForBooking(provider);
    setBookingFormData((prev) => ({
      ...prev,
      serviceName: `${provider.providerProfile?.categoryName || 'Household'} Service`,
    }));
  };

  // Submit Booking
  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProviderForBooking) return;

    try {
      setBookingSubmitting(true);
      const res = await bookingAPI.create({
        providerId: selectedProviderForBooking._id,
        categoryId: selectedProviderForBooking.providerProfile?.category?._id || selectedProviderForBooking.providerProfile?.category,
        serviceName: bookingFormData.serviceName,
        description: bookingFormData.description,
        street: bookingFormData.street,
        city: bookingFormData.city,
        landmark: bookingFormData.landmark,
        contactPhone: bookingFormData.contactPhone,
        bookingDate: bookingFormData.bookingDate,
        timeSlot: bookingFormData.timeSlot,
        estimatedPrice: selectedProviderForBooking.providerProfile?.hourlyRate || 30,
      });

      setBookingSuccess(res.data?.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting booking request');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-base-content">Find Verified Local Service Specialists</h1>
        <p className="text-sm text-base-content/70 mt-1">
          Search qualified electricians, plumbers, HVAC technicians, and handymen in your neighborhood.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-base-100 p-6 rounded-3xl border border-base-200 shadow-sm sticky top-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-base-200">
              <span className="font-bold text-base flex items-center space-x-2">
                <Filter className="w-4 h-4 text-emerald-600" />
                <span>Filters</span>
              </span>
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('');
                  setCity('');
                  setMinRating('');
                  setMaxPrice('100');
                }}
                className="text-xs text-emerald-600 hover:underline"
              >
                Reset All
              </button>
            </div>

            {/* Keyword Search */}
            <div>
              <label className="text-xs font-semibold text-base-content/80 uppercase tracking-wider block mb-2">
                Keywords
              </label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-base-content/40" />
                <input
                  type="text"
                  placeholder="Wiring, leak, repair..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input input-sm input-bordered w-full pl-9 rounded-xl text-xs"
                />
              </div>
            </div>

            {/* Service Category */}
            <div>
              <label className="text-xs font-semibold text-base-content/80 uppercase tracking-wider block mb-2">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="select select-sm select-bordered w-full rounded-xl text-xs"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* City Location */}
            <div>
              <label className="text-xs font-semibold text-base-content/80 uppercase tracking-wider block mb-2">
                City / Location
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="select select-sm select-bordered w-full rounded-xl text-xs"
              >
                <option value="">All Cities</option>
                <option value="Colombo">Colombo</option>
                <option value="Kandy">Kandy</option>
                <option value="Galle">Galle</option>
                <option value="Gampaha">Gampaha</option>
              </select>
            </div>

            {/* Minimum Rating */}
            <div>
              <label className="text-xs font-semibold text-base-content/80 uppercase tracking-wider block mb-2">
                Min Rating (Redis Score)
              </label>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="select select-sm select-bordered w-full rounded-xl text-xs"
              >
                <option value="">Any Rating</option>
                <option value="4.8">4.8 & Above (Top Tier)</option>
                <option value="4.5">4.5 & Above</option>
                <option value="4.0">4.0 & Above</option>
              </select>
            </div>

            {/* Max Hourly Rate */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-base-content/80 uppercase tracking-wider">
                  Max Hourly Rate
                </label>
                <span className="text-xs font-bold text-emerald-600">${maxPrice}/hr</span>
              </div>
              <input
                type="range"
                min="15"
                max="100"
                step="5"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="range range-xs range-primary"
              />
            </div>
          </div>
        </div>

        {/* Providers Results Grid */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-base-content/80">
              Showing <span className="text-emerald-600 font-bold">{providers.length}</span> verified specialists
            </span>
          </div>

          {loading ? (
            <div className="text-center py-20">
              <span className="loading loading-spinner loading-lg text-emerald-600"></span>
            </div>
          ) : providers.length === 0 ? (
            <div className="bg-base-100 rounded-3xl p-12 text-center border border-base-200">
              <SlidersHorizontal className="w-12 h-12 text-base-content/30 mx-auto mb-3" />
              <h3 className="text-base font-bold text-base-content">No service specialists found</h3>
              <p className="text-xs text-base-content/60 mt-1">Try resetting some filter conditions or changing your search terms.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {providers.map((p) => {
                const online = isUserOnline(p._id);
                return (
                  <div
                    key={p._id}
                    className="bg-base-100 rounded-3xl p-6 shadow-sm border border-base-200 hover:border-emerald-500/60 hover:shadow-lg transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`avatar ${online ? 'online' : 'offline'}`}>
                            <div className="w-14 h-14 rounded-2xl ring-2 ring-emerald-500/20 overflow-hidden">
                              <img
                                src={
                                  p.avatar ||
                                  `https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=059669&color=fff`
                                }
                                alt={p.name}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <h3 className="font-bold text-base text-base-content">{p.name}</h3>
                              {p.isVerified && (
                                <ShieldCheck className="w-4 h-4 text-emerald-600" title="Verified Professional" />
                              )}
                            </div>
                            <span className="text-xs text-base-content/60 font-medium block">
                              {p.providerProfile?.categoryName || 'Service Specialist'} &bull; {p.city}
                            </span>
                          </div>
                        </div>

                        {/* Rating pill */}
                        <div className="flex items-center space-x-1 bg-amber-50 text-amber-800 px-2 py-1 rounded-xl text-xs font-bold border border-amber-200">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{p.ratingAverage || '5.0'}</span>
                          <span className="text-amber-600/70 font-normal text-[10px]">({p.ratingCount || 0})</span>
                        </div>
                      </div>

                      {/* Bio */}
                      <p className="text-xs text-base-content/70 mt-3 line-clamp-2 leading-relaxed">
                        {p.providerProfile?.bio || 'Experienced technician ready for on-site diagnosis and repair.'}
                      </p>

                      {/* Skills */}
                      <div className="mt-3 flex flex-wrap gap-1">
                        {p.providerProfile?.skills?.slice(0, 3).map((skill, idx) => (
                          <span key={idx} className="badge badge-sm badge-ghost text-[10px]">
                            {skill}
                          </span>
                        ))}
                      </div>

                      {/* Experience and completed jobs */}
                      <div className="mt-4 flex items-center space-x-4 text-[11px] text-base-content/60">
                        <span>{p.providerProfile?.experienceYears || 2}+ Years Exp.</span>
                        <span>&bull;</span>
                        <span>{p.providerProfile?.completedJobsCount || 10}+ Jobs Done</span>
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="mt-6 pt-4 border-t border-base-200 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-base-content/50 uppercase block">Starting at</span>
                        <span className="text-lg font-extrabold text-emerald-600">
                          ${p.providerProfile?.hourlyRate || 30}
                          <span className="text-xs font-normal text-base-content/60">/hr</span>
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        {/* Direct Call Button */}
                        <button
                          onClick={() => handleCallProvider(p)}
                          className="btn btn-sm btn-circle btn-outline border-emerald-500 text-emerald-600 hover:bg-emerald-600 hover:text-white"
                          title="Call Specialist via WebRTC"
                        >
                          <PhoneCall className="w-4 h-4" />
                        </button>

                        {/* Book Service Button */}
                        <button
                          onClick={() => openBookingModal(p)}
                          className="btn btn-sm btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-xl text-xs px-4"
                        >
                          Book Service
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {selectedProviderForBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-base-100 rounded-3xl shadow-2xl border border-base-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Book Service with {selectedProviderForBooking.name}</h3>
                <p className="text-xs text-emerald-100">
                  {selectedProviderForBooking.providerProfile?.categoryName} &bull; ${selectedProviderForBooking.providerProfile?.hourlyRate}/hr
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedProviderForBooking(null);
                  setBookingSuccess(null);
                }}
                className="btn btn-circle btn-sm btn-ghost text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {bookingSuccess ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-10 h-10" />
                  </div>
                  <h4 className="text-xl font-bold text-base-content">Booking Request Placed!</h4>
                  <p className="text-xs text-base-content/70 max-w-sm mx-auto">
                    Your request has been dispatched to {selectedProviderForBooking.name}. You can call the specialist
                    right now to coordinate or check status in your dashboard.
                  </p>

                  <div className="flex justify-center space-x-3 pt-2">
                    <button
                      onClick={() => {
                        const bId = bookingSuccess._id;
                        setSelectedProviderForBooking(null);
                        setBookingSuccess(null);
                        startCall({
                          toUserId: selectedProviderForBooking._id,
                          recipientName: selectedProviderForBooking.name,
                          recipientAvatar: selectedProviderForBooking.avatar,
                          recipientRole: 'provider',
                          callType: 'audio',
                          bookingId: bId,
                        });
                      }}
                      className="btn btn-sm btn-success text-white rounded-xl text-xs px-4"
                    >
                      <PhoneCall className="w-4 h-4 mr-1" />
                      Call & Confirm Now
                    </button>
                    <button
                      onClick={() => {
                        setSelectedProviderForBooking(null);
                        setBookingSuccess(null);
                        navigate('/customer/dashboard');
                      }}
                      className="btn btn-sm btn-outline rounded-xl text-xs px-4"
                    >
                      Go to Dashboard
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-base-content/80 block mb-1">
                      Specific Service Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={bookingFormData.serviceName}
                      onChange={(e) => setBookingFormData({ ...bookingFormData, serviceName: e.target.value })}
                      placeholder="e.g. Living room short circuit repair"
                      className="input input-sm input-bordered w-full rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-base-content/80 block mb-1">
                      Problem Details & Requirements *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={bookingFormData.description}
                      onChange={(e) => setBookingFormData({ ...bookingFormData, description: e.target.value })}
                      placeholder="Please describe what needs fixing, broken parts, or issues encountered..."
                      className="textarea textarea-sm textarea-bordered w-full rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-base-content/80 block mb-1">
                        Preferred Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={bookingFormData.bookingDate}
                        onChange={(e) => setBookingFormData({ ...bookingFormData, bookingDate: e.target.value })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-base-content/80 block mb-1">
                        Preferred Time Slot *
                      </label>
                      <select
                        value={bookingFormData.timeSlot}
                        onChange={(e) => setBookingFormData({ ...bookingFormData, timeSlot: e.target.value })}
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        <option value="Morning (09:00 AM - 12:00 PM)">Morning (9 AM - 12 PM)</option>
                        <option value="Afternoon (01:00 PM - 04:00 PM)">Afternoon (1 PM - 4 PM)</option>
                        <option value="Evening (05:00 PM - 08:00 PM)">Evening (5 PM - 8 PM)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-base-content/80 block mb-1">
                      Service Address (Street) *
                    </label>
                    <input
                      type="text"
                      required
                      value={bookingFormData.street}
                      onChange={(e) => setBookingFormData({ ...bookingFormData, street: e.target.value })}
                      placeholder="House / Apartment number & street name"
                      className="input input-sm input-bordered w-full rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-base-content/80 block mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={bookingFormData.city}
                        onChange={(e) => setBookingFormData({ ...bookingFormData, city: e.target.value })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-base-content/80 block mb-1">
                        Contact Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={bookingFormData.contactPhone}
                        onChange={(e) => setBookingFormData({ ...bookingFormData, contactPhone: e.target.value })}
                        placeholder="+94 77 123 4567"
                        className="input input-sm input-bordered w-full rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={bookingSubmitting}
                      className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-xl border-none text-sm"
                    >
                      {bookingSubmitting ? 'Submitting Request...' : `Confirm Request ($${selectedProviderForBooking.providerProfile?.hourlyRate} est.)`}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
