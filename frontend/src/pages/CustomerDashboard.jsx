import React, { useState, useEffect } from 'react';
import { bookingAPI, reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Calendar,
  Clock,
  MapPin,
  PhoneCall,
  Star,
  CheckCircle2,
  AlertCircle,
  XCircle,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  X,
} from 'lucide-react';

export const CustomerDashboard = () => {
  const { user } = useAuth();
  const { startCall, isUserOnline } = useSocket();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'active', 'completed', 'cancelled'

  // Review Modal State
  const [reviewBooking, setReviewBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const fetchBookings = async () => {
    try {
      const res = await bookingAPI.getMyBookings();
      setBookings(res.data?.data || []);
    } catch (err) {
      console.error('Failed to load customer bookings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCall = (booking) => {
    startCall({
      toUserId: booking.provider?._id,
      recipientName: booking.provider?.name,
      recipientAvatar: booking.provider?.avatar,
      recipientRole: 'provider',
      callType: 'audio',
      bookingId: booking._id,
    });
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await bookingAPI.updateStatus(bookingId, { status: 'cancelled', cancellationReason: 'Cancelled by customer' });
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Error cancelling booking');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewBooking) return;
    try {
      setSubmittingReview(true);
      await reviewAPI.create({
        bookingId: reviewBooking._id,
        rating: Number(rating),
        comment,
      });
      setReviewSuccess(true);
      setTimeout(() => {
        setReviewSuccess(false);
        setReviewBooking(null);
        setComment('');
        fetchBookings();
      }, 2000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Filter bookings
  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'active') return ['pending', 'confirmed', 'in_progress'].includes(b.status);
    if (activeTab === 'completed') return b.status === 'completed';
    if (activeTab === 'cancelled') return b.status === 'cancelled';
    return true;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <span className="badge badge-success text-white text-xs">Confirmed</span>;
      case 'in_progress':
        return <span className="badge badge-info text-white text-xs">In Progress</span>;
      case 'completed':
        return <span className="badge badge-primary text-white text-xs">Completed</span>;
      case 'cancelled':
        return <span className="badge badge-error text-white text-xs">Cancelled</span>;
      default:
        return <span className="badge badge-warning text-white text-xs">Pending Response</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-emerald-200">Customer Dashboard</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Hello, {user?.name}!</h1>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1">
            Track your home service requests, call technicians, and manage work confirmations.
          </p>
        </div>
        <div className="flex items-center space-x-3 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20">
          <div>
            <span className="text-[10px] uppercase font-semibold text-emerald-200 block">Total Requests</span>
            <span className="text-xl font-bold">{bookings.length}</span>
          </div>
          <div className="border-l border-white/20 pl-3">
            <span className="text-[10px] uppercase font-semibold text-emerald-200 block">Active Jobs</span>
            <span className="text-xl font-bold">
              {bookings.filter((b) => ['pending', 'confirmed', 'in_progress'].includes(b.status)).length}
            </span>
          </div>
        </div>
      </div>

      {/* Booking Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-base-200 pb-2">
        <button
          onClick={() => setActiveTab('all')}
          className={`btn btn-sm rounded-xl text-xs ${
            activeTab === 'all' ? 'btn-primary bg-emerald-600 text-white' : 'btn-ghost'
          }`}
        >
          All Requests ({bookings.length})
        </button>
        <button
          onClick={() => setActiveTab('active')}
          className={`btn btn-sm rounded-xl text-xs ${
            activeTab === 'active' ? 'btn-primary bg-emerald-600 text-white' : 'btn-ghost'
          }`}
        >
          Active ({bookings.filter((b) => ['pending', 'confirmed', 'in_progress'].includes(b.status)).length})
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`btn btn-sm rounded-xl text-xs ${
            activeTab === 'completed' ? 'btn-primary bg-emerald-600 text-white' : 'btn-ghost'
          }`}
        >
          Completed ({bookings.filter((b) => b.status === 'completed').length})
        </button>
        <button
          onClick={() => setActiveTab('cancelled')}
          className={`btn btn-sm rounded-xl text-xs ${
            activeTab === 'cancelled' ? 'btn-primary bg-emerald-600 text-white' : 'btn-ghost'
          }`}
        >
          Cancelled ({bookings.filter((b) => b.status === 'cancelled').length})
        </button>
      </div>

      {/* Bookings List */}
      {loading ? (
        <div className="text-center py-20">
          <span className="loading loading-spinner loading-lg text-emerald-600"></span>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-base-100 rounded-3xl p-12 text-center border border-base-200">
          <Calendar className="w-12 h-12 text-base-content/30 mx-auto mb-3" />
          <h3 className="text-base font-bold text-base-content">No bookings found in this category</h3>
          <p className="text-xs text-base-content/60 mt-1">Browse our specialists to hire an electrician, plumber, or technician.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((b) => {
            const providerOnline = isUserOnline(b.provider?._id);
            return (
              <div
                key={b._id}
                className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm hover:shadow-md transition-all flex flex-col lg:flex-row justify-between gap-6"
              >
                {/* Left Booking Info */}
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(b.status)}
                    {b.callConfirmed && (
                      <span className="badge badge-outline border-emerald-600 text-emerald-700 text-xs flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Call Confirmed
                      </span>
                    )}
                    <span className="text-xs text-base-content/50">
                      ID: #{b._id.slice(-6).toUpperCase()} &bull; {new Date(b.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-base-content">{b.serviceName}</h3>
                  <p className="text-xs text-base-content/70 leading-relaxed">{b.description}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-base-content/70 pt-2 border-t border-base-200">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      <span>{new Date(b.bookingDate).toLocaleDateString()} &bull; {b.timeSlot}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <span>{b.serviceAddress?.street}, {b.serviceAddress?.city}</span>
                    </div>
                  </div>

                  {/* Call Confirmation Notes display */}
                  {b.callConfirmationNotes && (
                    <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/50 text-xs text-emerald-900">
                      <span className="font-bold block">Call Notes:</span>
                      <span>{b.callConfirmationNotes}</span>
                    </div>
                  )}
                </div>

                {/* Right Provider Card & Actions */}
                <div className="lg:w-80 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-base-200 lg:pl-6 pt-4 lg:pt-0">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className={`avatar ${providerOnline ? 'online' : 'offline'}`}>
                      <div className="w-12 h-12 rounded-2xl ring-2 ring-emerald-500/20 overflow-hidden">
                        <img
                          src={
                            b.provider?.avatar ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(b.provider?.name || 'Provider')}&background=059669&color=fff`
                          }
                          alt={b.provider?.name}
                        />
                      </div>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-base-content">{b.provider?.name}</h4>
                      <span className="text-xs text-emerald-600 font-semibold block">
                        {b.provider?.providerProfile?.categoryName || 'Technician'}
                      </span>
                      <span className="text-[11px] text-base-content/60 block">{b.serviceAddress?.contactPhone}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs mb-4">
                    <span className="text-base-content/60">Estimated / Final:</span>
                    <span className="font-extrabold text-base text-emerald-600">
                      ${b.finalPrice || b.estimatedPrice || 30}
                    </span>
                  </div>

                  {/* Actions based on status */}
                  <div className="space-y-2">
                    {/* Call Provider Button */}
                    {b.status !== 'cancelled' && (
                      <button
                        onClick={() => handleCall(b)}
                        className="btn btn-sm btn-outline border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white w-full rounded-xl text-xs"
                      >
                        <PhoneCall className="w-4 h-4 mr-1.5" />
                        Call Specialist
                      </button>
                    )}

                    {/* Review Button if completed */}
                    {b.status === 'completed' && !b.hasReview && (
                      <button
                        onClick={() => setReviewBooking(b)}
                        className="btn btn-sm btn-warning text-amber-900 w-full rounded-xl text-xs font-bold"
                      >
                        <Star className="w-4 h-4 mr-1.5 fill-amber-900" />
                        Rate & Review
                      </button>
                    )}

                    {b.status === 'completed' && b.hasReview && (
                      <div className="text-center text-xs text-emerald-600 font-semibold py-1">
                        &check; Review Submitted (Saved to Redis)
                      </div>
                    )}

                    {/* Cancel button if pending */}
                    {['pending', 'confirmed'].includes(b.status) && (
                      <button
                        onClick={() => handleCancelBooking(b._id)}
                        className="btn btn-xs btn-ghost text-error w-full hover:bg-error/10"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-base-100 rounded-3xl shadow-2xl border border-base-200 w-full max-w-md overflow-hidden animate-fade-in">
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Review & Rate Specialist</h3>
                <p className="text-xs text-amber-100">{reviewBooking.provider?.name}</p>
              </div>
              <button onClick={() => setReviewBooking(null)} className="btn btn-circle btn-sm btn-ghost text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {reviewSuccess ? (
                <div className="text-center py-6 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="font-bold text-base">Thank You!</h4>
                  <p className="text-xs text-base-content/70">
                    Your rating was saved and dynamically updated in the Upstash Redis leaderboard!
                  </p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <div className="text-center">
                    <label className="text-xs font-semibold text-base-content/80 block mb-2">
                      How was the service quality?
                    </label>
                    <div className="flex justify-center space-x-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="hover:scale-110 transition-transform focus:outline-none"
                        >
                          <Star
                            className={`w-8 h-8 ${
                              star <= rating ? 'fill-amber-400 text-amber-400' : 'text-base-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-xs font-bold text-amber-600 mt-1 block">{rating} out of 5 Stars</span>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-base-content/80 block mb-1">
                      Write your review & comments *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Was the work done cleanly? Did they arrive on time?"
                      className="textarea textarea-sm textarea-bordered w-full rounded-xl text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-xl border-none text-sm"
                  >
                    {submittingReview ? 'Submitting to Redis...' : 'Submit Rating'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
