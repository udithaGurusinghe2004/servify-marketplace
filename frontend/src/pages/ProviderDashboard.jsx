import React, { useState, useEffect } from 'react';
import { bookingAPI, providerAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Calendar,
  Clock,
  MapPin,
  PhoneCall,
  Star,
  CheckCircle2,
  DollarSign,
  Briefcase,
  PlayCircle,
  XCircle,
  Check,
  ShieldCheck,
  Power,
  Edit3,
} from 'lucide-react';

export const ProviderDashboard = () => {
  const { user, updateUser } = useAuth();
  const { startCall, isUserOnline } = useSocket();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(user?.providerProfile?.isAvailable ?? true);

  // Work Confirm Modal
  const [confirmModalBooking, setConfirmModalBooking] = useState(null);
  const [confirmNotes, setConfirmNotes] = useState('');
  const [agreedPrice, setAgreedPrice] = useState('');
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Complete Job Modal
  const [completeModalBooking, setCompleteModalBooking] = useState(null);
  const [finalPrice, setFinalPrice] = useState('');
  const [completeLoading, setCompleteLoading] = useState(false);

  const fetchBookings = async () => {
    try {
      const res = await bookingAPI.getMyBookings();
      setBookings(res.data?.data || []);
    } catch (err) {
      console.error('Failed to load provider bookings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleToggleAvailability = async () => {
    try {
      const res = await providerAPI.toggleAvailability();
      setIsAvailable(res.data?.isAvailable);
      updateUser({
        providerProfile: {
          ...user.providerProfile,
          isAvailable: res.data?.isAvailable,
        },
      });
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle availability');
    }
  };

  const handleCall = (booking) => {
    startCall({
      toUserId: booking.customer?._id,
      recipientName: booking.customer?.name,
      recipientAvatar: booking.customer?.avatar,
      recipientRole: 'customer',
      callType: 'audio',
      bookingId: booking._id,
    });
  };

  // Status updates
  const handleUpdateStatus = async (bookingId, status) => {
    try {
      await bookingAPI.updateStatus(bookingId, { status });
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating status');
    }
  };

  // Call & Confirm Work Submission
  const handleConfirmWorkSubmit = async (e) => {
    e.preventDefault();
    if (!confirmModalBooking) return;
    try {
      setConfirmLoading(true);
      await bookingAPI.confirmCallWork(confirmModalBooking._id, {
        notes: confirmNotes || 'Confirmed details and scope during phone/video call.',
        agreedPrice: agreedPrice ? Number(agreedPrice) : undefined,
      });
      setConfirmModalBooking(null);
      setConfirmNotes('');
      setAgreedPrice('');
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Error confirming work');
    } finally {
      setConfirmLoading(false);
    }
  };

  // Complete Work Submission
  const handleCompleteWorkSubmit = async (e) => {
    e.preventDefault();
    if (!completeModalBooking) return;
    try {
      setCompleteLoading(true);
      await bookingAPI.updateStatus(completeModalBooking._id, {
        status: 'completed',
        finalPrice: finalPrice ? Number(finalPrice) : completeModalBooking.estimatedPrice,
      });
      setCompleteModalBooking(null);
      setFinalPrice('');
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Error marking job completed');
    } finally {
      setCompleteLoading(false);
    }
  };

  // Calculate earnings
  const completedJobs = bookings.filter((b) => b.status === 'completed');
  const totalEarnings = completedJobs.reduce((sum, b) => sum + (b.finalPrice || b.estimatedPrice || 0), 0);
  const pendingRequests = bookings.filter((b) => b.status === 'pending');
  const activeJobs = bookings.filter((b) => ['confirmed', 'in_progress'].includes(b.status));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Profile & Availability Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-slate-700">
        <div className="flex items-center space-x-4">
          <div className="avatar">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl ring-4 ring-emerald-500/30 overflow-hidden shadow-lg">
              <img
                src={
                  user?.avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Provider')}&background=059669&color=fff`
                }
                alt={user?.name}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-extrabold">{user?.name}</h1>
              {user?.isVerified && (
                <ShieldCheck className="w-5 h-5 text-emerald-400" title="Verified Specialist" />
              )}
            </div>
            <span className="text-xs text-emerald-400 font-semibold block">
              {user?.providerProfile?.categoryName || 'Home Specialist'} &bull; ${user?.providerProfile?.hourlyRate}/hr &bull; {user?.city}
            </span>
          </div>
        </div>

        {/* Availability Switch */}
        <div className="flex items-center space-x-4 bg-slate-950/60 p-3 rounded-2xl border border-slate-700/60">
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block">Dispatch Status</span>
            <span className={`text-sm font-bold ${isAvailable ? 'text-emerald-400' : 'text-slate-400'}`}>
              {isAvailable ? 'Available for Jobs' : 'Offline / Busy'}
            </span>
          </div>
          <button
            onClick={handleToggleAvailability}
            className={`btn btn-sm rounded-xl text-xs ${
              isAvailable ? 'btn-success text-white' : 'btn-outline border-slate-600 text-slate-300'
            }`}
          >
            <Power className="w-3.5 h-3.5 mr-1" />
            {isAvailable ? 'Online' : 'Go Online'}
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Total Earnings</span>
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 mt-2">${totalEarnings}</p>
          <span className="text-[11px] text-base-content/50">{completedJobs.length} completed jobs</span>
        </div>

        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>Redis Rating</span>
          </div>
          <p className="text-2xl font-extrabold text-base-content mt-2">{user?.ratingAverage || '5.0'}</p>
          <span className="text-[11px] text-base-content/50">{user?.ratingCount || 0} customer reviews</span>
        </div>

        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>New Requests</span>
          </div>
          <p className="text-2xl font-extrabold text-amber-600 mt-2">{pendingRequests.length}</p>
          <span className="text-[11px] text-base-content/50">Requires customer confirmation</span>
        </div>

        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <Briefcase className="w-4 h-4 text-emerald-600" />
            <span>Active Jobs</span>
          </div>
          <p className="text-2xl font-extrabold text-base-content mt-2">{activeJobs.length}</p>
          <span className="text-[11px] text-base-content/50">In Progress or Confirmed</span>
        </div>
      </div>

      {/* 1. New Pending Job Requests Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-base-content flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            <span>Incoming Booking Requests ({pendingRequests.length})</span>
          </h2>
          <span className="text-xs text-base-content/60">Call client to confirm schedule</span>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="bg-base-100 p-8 rounded-3xl border border-base-200 text-center text-xs text-base-content/60">
            No pending booking requests right now. Ensure your status is set to "Online" above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingRequests.map((b) => (
              <div
                key={b._id}
                className="bg-base-100 rounded-3xl p-6 border border-amber-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="badge badge-warning text-white text-xs">New Request</span>
                    <span className="text-xs font-bold text-emerald-600">${b.estimatedPrice || 30} est.</span>
                  </div>

                  <h3 className="font-bold text-base text-base-content">{b.serviceName}</h3>
                  <p className="text-xs text-base-content/70 leading-relaxed">{b.description}</p>

                  <div className="space-y-1 text-xs text-base-content/70 pt-2 border-t border-base-200">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{new Date(b.bookingDate).toLocaleDateString()} &bull; {b.timeSlot}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{b.serviceAddress?.street}, {b.serviceAddress?.city}</span>
                    </div>
                    <div className="font-semibold text-base-content">
                      Client: {b.customer?.name} ({b.serviceAddress?.contactPhone})
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-base-200 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleCall(b)}
                    className="btn btn-sm btn-outline border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl text-xs flex-1"
                  >
                    <PhoneCall className="w-3.5 h-3.5 mr-1" />
                    Call Client
                  </button>
                  <button
                    onClick={() => {
                      setConfirmModalBooking(b);
                      setAgreedPrice(b.estimatedPrice?.toString() || '30');
                    }}
                    className="btn btn-sm btn-success text-white rounded-xl text-xs flex-1"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" />
                    Call & Confirm
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(b._id, 'cancelled')}
                    className="btn btn-sm btn-ghost text-error rounded-xl text-xs"
                    title="Decline"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Active Jobs Section */}
      <div className="space-y-4">
        <h2 className="text-xl font-extrabold text-base-content flex items-center space-x-2">
          <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
          <span>Active & Scheduled Jobs ({activeJobs.length})</span>
        </h2>

        {activeJobs.length === 0 ? (
          <div className="bg-base-100 p-8 rounded-3xl border border-base-200 text-center text-xs text-base-content/60">
            No active jobs in progress.
          </div>
        ) : (
          <div className="space-y-4">
            {activeJobs.map((b) => (
              <div
                key={b._id}
                className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm flex flex-col lg:flex-row justify-between gap-6"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`badge text-white text-xs ${
                        b.status === 'in_progress' ? 'badge-info' : 'badge-success'
                      }`}
                    >
                      {b.status === 'in_progress' ? 'In Progress' : 'Confirmed'}
                    </span>
                    {b.callConfirmed && (
                      <span className="badge badge-outline border-emerald-600 text-emerald-700 text-xs font-semibold">
                        Call Confirmed
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-base text-base-content">{b.serviceName}</h3>
                  <p className="text-xs text-base-content/70">{b.description}</p>
                  <div className="text-xs text-base-content/60 flex items-center space-x-4">
                    <span>Client: <strong>{b.customer?.name}</strong></span>
                    <span>Address: {b.serviceAddress?.street}, {b.serviceAddress?.city}</span>
                    <span>Agreed Rate: <strong>${b.finalPrice || b.estimatedPrice}</strong></span>
                  </div>
                  {b.callConfirmationNotes && (
                    <div className="text-xs bg-emerald-50 text-emerald-900 p-2.5 rounded-xl border border-emerald-200/60 mt-1">
                      <strong>Call Agreement:</strong> {b.callConfirmationNotes}
                    </div>
                  )}
                </div>

                <div className="flex flex-row lg:flex-col items-center justify-end gap-2 lg:w-48">
                  <button
                    onClick={() => handleCall(b)}
                    className="btn btn-sm btn-outline border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl text-xs w-full"
                  >
                    <PhoneCall className="w-3.5 h-3.5 mr-1" />
                    Call Client
                  </button>

                  {b.status === 'confirmed' && (
                    <button
                      onClick={() => handleUpdateStatus(b._id, 'in_progress')}
                      className="btn btn-sm btn-info text-white rounded-xl text-xs w-full"
                    >
                      <PlayCircle className="w-3.5 h-3.5 mr-1" />
                      Start Work
                    </button>
                  )}

                  {b.status === 'in_progress' && (
                    <button
                      onClick={() => {
                        setCompleteModalBooking(b);
                        setFinalPrice(b.finalPrice?.toString() || b.estimatedPrice?.toString() || '30');
                      }}
                      className="btn btn-sm btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-xl text-xs w-full"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Work Modal */}
      {confirmModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-base-100 rounded-3xl shadow-2xl border border-base-200 w-full max-w-md overflow-hidden animate-fade-in">
            <div className="bg-emerald-600 p-5 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-base">Confirm Work on Call</h3>
                <p className="text-xs text-emerald-100">{confirmModalBooking.serviceName}</p>
              </div>
              <button onClick={() => setConfirmModalBooking(null)} className="btn btn-circle btn-sm btn-ghost text-white">
                &times;
              </button>
            </div>
            <form onSubmit={handleConfirmWorkSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-base-content/80 block mb-1">
                  Agreed Price ($) *
                </label>
                <input
                  type="number"
                  required
                  value={agreedPrice}
                  onChange={(e) => setAgreedPrice(e.target.value)}
                  className="input input-sm input-bordered w-full rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-base-content/80 block mb-1">
                  Call Agreement & Arrival Notes *
                </label>
                <textarea
                  required
                  rows={3}
                  value={confirmNotes}
                  onChange={(e) => setConfirmNotes(e.target.value)}
                  placeholder="e.g. Discussed with client. Bringing replacement 32A fuse; arriving tomorrow 9:30 AM."
                  className="textarea textarea-sm textarea-bordered w-full rounded-xl text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={confirmLoading}
                className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-xl border-none text-sm"
              >
                {confirmLoading ? 'Confirming...' : 'Save & Confirm Work'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Complete Job Modal */}
      {completeModalBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-base-100 rounded-3xl shadow-2xl border border-base-200 w-full max-w-md overflow-hidden animate-fade-in">
            <div className="bg-emerald-600 p-5 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-base">Complete Service Job</h3>
                <p className="text-xs text-emerald-100">{completeModalBooking.serviceName}</p>
              </div>
              <button onClick={() => setCompleteModalBooking(null)} className="btn btn-circle btn-sm btn-ghost text-white">
                &times;
              </button>
            </div>
            <form onSubmit={handleCompleteWorkSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-base-content/80 block mb-1">
                  Final Billed Amount ($) *
                </label>
                <input
                  type="number"
                  required
                  value={finalPrice}
                  onChange={(e) => setFinalPrice(e.target.value)}
                  className="input input-sm input-bordered w-full rounded-xl text-xs"
                />
              </div>

              <p className="text-xs text-base-content/70">
                Marking this job as complete will increment your completed jobs count and allow the customer to leave an
                Upstash Redis-synced rating & review.
              </p>

              <button
                type="submit"
                disabled={completeLoading}
                className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-xl border-none text-sm"
              >
                {completeLoading ? 'Finalizing...' : 'Finalize & Mark Done'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
