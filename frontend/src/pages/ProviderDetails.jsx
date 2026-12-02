import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { providerAPI, reviewAPI, bookingAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import {
  Star,
  ShieldCheck,
  PhoneCall,
  Calendar,
  Clock,
  MapPin,
  Award,
  CheckCircle2,
  CheckCircle,
  X,
  MessageSquare,
} from 'lucide-react';

export const ProviderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { startCall, isUserOnline } = useSocket();

  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Booking Modal
  const [showBookingModal, setShowBookingModal] = useState(false);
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

  useEffect(() => {
    const fetchProviderDetails = async () => {
      try {
        const [pRes, rRes] = await Promise.all([
          providerAPI.getById(id),
          reviewAPI.getByProvider(id),
        ]);
        setProvider(pRes.data?.data);
        setReviews(rRes.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch provider details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProviderDetails();
  }, [id]);

  const handleCall = () => {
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

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    try {
      setBookingSubmitting(true);
      const res = await bookingAPI.create({
        providerId: provider._id,
        categoryId: provider.providerProfile?.category?._id || provider.providerProfile?.category,
        serviceName: bookingFormData.serviceName || `${provider.providerProfile?.categoryName || 'Service'} Work`,
        description: bookingFormData.description,
        street: bookingFormData.street,
        city: bookingFormData.city,
        landmark: bookingFormData.landmark,
        contactPhone: bookingFormData.contactPhone,
        bookingDate: bookingFormData.bookingDate,
        timeSlot: bookingFormData.timeSlot,
        estimatedPrice: provider.providerProfile?.hourlyRate || 30,
      });

      setBookingSuccess(res.data?.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting booking request');
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-emerald-600"></span>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold">Service Provider Not Found</h2>
        <button onClick={() => navigate('/services')} className="btn btn-sm btn-primary mt-4 rounded-xl">
          Back to Specialists
        </button>
      </div>
    );
  }

  const online = isUserOnline(provider._id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Provider Hero Profile Card */}
      <div className="bg-base-100 rounded-3xl p-6 sm:p-8 shadow-sm border border-base-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center space-x-5">
          <div className={`avatar ${online ? 'online' : 'offline'}`}>
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl ring-4 ring-emerald-500/20 overflow-hidden shadow-md">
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
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-base-content">{provider.name}</h1>
              {provider.isVerified && (
                <ShieldCheck className="w-6 h-6 text-emerald-600" title="Admin Verified Specialist" />
              )}
            </div>

            <p className="text-sm font-semibold text-emerald-600 mt-1">
              {provider.providerProfile?.categoryName || 'Home Specialist'} &bull; {provider.city}
            </p>

            <div className="flex items-center space-x-3 mt-3 text-xs text-base-content/70">
              <div className="flex items-center space-x-1 bg-amber-50 text-amber-800 px-2 py-0.5 rounded-lg font-bold border border-amber-200">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>{provider.ratingAverage || '5.0'}</span>
                <span className="text-amber-600/70 font-normal">({provider.ratingCount || 0} reviews)</span>
              </div>
              <span>&bull;</span>
              <span>{provider.providerProfile?.completedJobsCount || 10}+ Jobs Completed</span>
              <span>&bull;</span>
              <span>{provider.providerProfile?.experienceYears || 2}+ Years Experience</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <button
            onClick={handleCall}
            className="btn btn-outline border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-2xl w-full sm:w-auto px-6"
          >
            <PhoneCall className="w-4 h-4 mr-2" />
            Call Specialist
          </button>
          <button
            onClick={() => setShowBookingModal(true)}
            className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-2xl w-full sm:w-auto px-8"
          >
            Book Work (${provider.providerProfile?.hourlyRate || 30}/hr)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: About & Skills */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm space-y-4">
            <h3 className="font-bold text-lg text-base-content">About the Specialist</h3>
            <p className="text-sm text-base-content/80 leading-relaxed whitespace-pre-line">
              {provider.providerProfile?.bio ||
                'Certified local contractor specialized in domestic and commercial equipment installations, diagnostics, repairs, and preventive maintenance.'}
            </p>

            {provider.providerProfile?.certification && (
              <div className="flex items-center space-x-2.5 p-3 rounded-2xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200/60 mt-2">
                <Award className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="font-bold block">Certified & Credentialed</span>
                  <span>{provider.providerProfile?.certification}</span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm space-y-4">
            <h3 className="font-bold text-lg text-base-content">Specialized Skills & Scope</h3>
            <div className="flex flex-wrap gap-2">
              {provider.providerProfile?.skills?.map((skill, idx) => (
                <span
                  key={idx}
                  className="badge badge-lg bg-base-200 text-base-content/80 border-none px-4 py-3 rounded-xl text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mr-1.5" />
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Customer Reviews Section */}
          <div className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-base-200">
              <h3 className="font-bold text-lg text-base-content flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                <span>Verified Customer Reviews</span>
              </h3>
              <span className="text-xs text-base-content/60">Updated in Redis Leaderboard</span>
            </div>

            {reviews.length === 0 ? (
              <p className="text-xs text-base-content/60 italic py-4">No reviews yet for this provider.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev._id} className="p-4 rounded-2xl bg-base-200/50 border border-base-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div className="avatar">
                          <div className="w-8 h-8 rounded-full overflow-hidden">
                            <img
                              src={
                                rev.customer?.avatar ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(rev.customer?.name || 'Customer')}&background=059669&color=fff`
                              }
                              alt={rev.customer?.name}
                            />
                          </div>
                        </div>
                        <span className="font-bold text-xs text-base-content">{rev.customer?.name || 'Customer'}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-base-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-base-content/80 leading-relaxed">{rev.comment}</p>
                    <span className="text-[10px] text-base-content/50 block">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Pricing & Guarantees */}
        <div className="space-y-6">
          <div className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm space-y-4">
            <h4 className="font-bold text-sm text-base-content uppercase tracking-wider">Service Rates</h4>
            <div className="text-3xl font-extrabold text-emerald-600">
              ${provider.providerProfile?.hourlyRate || 30}
              <span className="text-sm font-normal text-base-content/60"> / standard hour</span>
            </div>
            <p className="text-xs text-base-content/70 leading-relaxed">
              Standard diagnostic and labor fee. Material costs or replacement parts are discussed and confirmed during
              the pre-arrival call.
            </p>

            <button
              onClick={() => setShowBookingModal(true)}
              className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-2xl border-none text-sm"
            >
              Book Service Request
            </button>
          </div>

          <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-sm space-y-4">
            <h4 className="font-bold text-sm uppercase tracking-wider text-emerald-400">Servify Guarantee</h4>
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex items-start space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <span>Call & Confirm: Real-time WebRTC audio verification prior to dispatch.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <span>Verified Identity: National ID & Trade Certification checked by Admin.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <span>Transparent Pricing: No hidden surcharges after call confirmation.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-base-100 rounded-3xl shadow-2xl border border-base-200 w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Book Service with {provider.name}</h3>
                <p className="text-xs text-emerald-100">
                  {provider.providerProfile?.categoryName} &bull; ${provider.providerProfile?.hourlyRate}/hr
                </p>
              </div>
              <button
                onClick={() => {
                  setShowBookingModal(false);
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
                  <h4 className="text-xl font-bold text-base-content">Booking Dispatched!</h4>
                  <p className="text-xs text-base-content/70 max-w-sm mx-auto">
                    Your request was recorded. You can call {provider.name} now to confirm work details.
                  </p>

                  <div className="flex justify-center space-x-3 pt-2">
                    <button
                      onClick={() => {
                        const bId = bookingSuccess._id;
                        setShowBookingModal(false);
                        setBookingSuccess(null);
                        startCall({
                          toUserId: provider._id,
                          recipientName: provider.name,
                          recipientAvatar: provider.avatar,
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
                        setShowBookingModal(false);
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
                      Service Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={bookingFormData.serviceName}
                      onChange={(e) => setBookingFormData({ ...bookingFormData, serviceName: e.target.value })}
                      placeholder="e.g. Broken wall socket & light switch"
                      className="input input-sm input-bordered w-full rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-base-content/80 block mb-1">
                      Problem Details *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={bookingFormData.description}
                      onChange={(e) => setBookingFormData({ ...bookingFormData, description: e.target.value })}
                      placeholder="Explain the issue..."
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
                        Time Slot *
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
                      Service Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={bookingFormData.street}
                      onChange={(e) => setBookingFormData({ ...bookingFormData, street: e.target.value })}
                      placeholder="House / Flat & Street name"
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
                      {bookingSubmitting ? 'Dispatching...' : `Submit Request ($${provider.providerProfile?.hourlyRate} est.)`}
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
