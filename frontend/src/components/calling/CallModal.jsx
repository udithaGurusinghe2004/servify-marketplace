import React, { useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { Phone, PhoneOff, PhoneCall, Mic, MicOff, Video, VideoOff, CheckCircle2, ShieldCheck, Clock, DollarSign } from 'lucide-react';

export const CallModal = () => {
  const {
    callState,
    activeCall,
    callDuration,
    isMuted,
    isVideoOff,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
    confirmWorkOnCall,
    callError,
  } = useSocket();

  const [confirmNotes, setConfirmNotes] = useState('');
  const [agreedPrice, setAgreedPrice] = useState('');
  const [confirmSuccess, setConfirmSuccess] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);

  if (callState === 'idle' && !callError) {
    return null;
  }

  // Format call seconds to MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleConfirmWork = async (e) => {
    e.preventDefault();
    if (!activeCall?.bookingId) return;

    try {
      setConfirmLoading(true);
      await confirmWorkOnCall(
        activeCall.bookingId,
        confirmNotes || 'Confirmed terms and arrival details during call.',
        agreedPrice ? Number(agreedPrice) : undefined
      );
      setConfirmSuccess(true);
      setTimeout(() => setConfirmSuccess(false), 4000);
    } catch (err) {
      alert(err.message || 'Error confirming work');
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-base-100 rounded-3xl shadow-2xl border border-base-200 w-full max-w-lg overflow-hidden flex flex-col">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
            </span>
            <span className="text-sm font-semibold tracking-wide uppercase">
              {callState === 'incoming' && 'Incoming Work Call'}
              {callState === 'calling' && 'Connecting Call...'}
              {callState === 'connected' && 'Live In-Call Session'}
            </span>
          </div>
          {callState === 'connected' && (
            <div className="flex items-center space-x-1.5 bg-black/20 px-3 py-1 rounded-full text-xs font-mono">
              <Clock className="w-3.5 h-3.5 text-emerald-200" />
              <span>{formatTime(callDuration)}</span>
            </div>
          )}
        </div>

        {/* Call Body */}
        <div className="p-6 text-center">
          {/* Avatar & Calling Info */}
          <div className="relative inline-block my-4">
            <div className={`avatar ${callState === 'incoming' || callState === 'calling' ? 'animate-call-ring' : ''}`}>
              <div className="w-24 h-24 rounded-full ring-4 ring-emerald-500/30 overflow-hidden bg-emerald-100">
                <img
                  src={
                    activeCall?.remoteUser?.avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(activeCall?.remoteUser?.name || 'User')}&background=059669&color=fff`
                  }
                  alt={activeCall?.remoteUser?.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <h3 className="text-xl font-bold text-base-content">{activeCall?.remoteUser?.name || 'Contacting User'}</h3>
          <p className="text-xs uppercase font-semibold text-emerald-600 tracking-wider mt-1">
            {activeCall?.remoteUser?.role === 'provider' ? 'Service Specialist' : 'Customer'}
          </p>

          <p className="text-sm text-base-content/70 mt-2">
            {callState === 'incoming' && 'Calling you to confirm work location and job scope...'}
            {callState === 'calling' && 'Ringing... Waiting for answer to discuss service requirements.'}
            {callState === 'connected' && 'Audio/Video connected. Confirm work terms, timing, and rate below.'}
          </p>

          {/* Connected Call: Confirm Work Direct Action Form */}
          {callState === 'connected' && activeCall?.bookingId && (
            <div className="mt-6 p-4 bg-emerald-50/70 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/60 text-left">
              <div className="flex items-center space-x-2 mb-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                <ShieldCheck className="w-4 h-4" />
                <span>Call & Confirm Work Agreement</span>
              </div>
              <p className="text-xs text-base-content/70 mb-3">
                Agreed on the arrival time or price during this call? Record and confirm it instantly:
              </p>

              {confirmSuccess ? (
                <div className="alert alert-success text-xs py-2 rounded-xl text-white">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Work successfully confirmed on call! Booking updated.</span>
                </div>
              ) : (
                <form onSubmit={handleConfirmWork} className="space-y-2">
                  <div className="flex space-x-2">
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-2.5 text-xs text-base-content/50">$</span>
                      <input
                        type="number"
                        placeholder="Agreed Price"
                        value={agreedPrice}
                        onChange={(e) => setAgreedPrice(e.target.value)}
                        className="input input-sm input-bordered w-full pl-6 text-xs rounded-xl"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={confirmLoading}
                      className="btn btn-sm btn-primary text-xs rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white border-none px-4"
                    >
                      {confirmLoading ? 'Confirming...' : 'Confirm Work'}
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Notes (e.g. Bringing spare 32A fuse; arriving at 10 AM)"
                    value={confirmNotes}
                    onChange={(e) => setConfirmNotes(e.target.value)}
                    className="input input-sm input-bordered w-full text-xs rounded-xl"
                  />
                </form>
              )}
            </div>
          )}

          {/* Call Controls */}
          <div className="mt-8 flex items-center justify-center space-x-4">
            {callState === 'incoming' && (
              <>
                <button
                  onClick={rejectCall}
                  className="btn btn-circle btn-error text-white shadow-lg hover:scale-105 transition-transform"
                  title="Decline"
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
                <button
                  onClick={answerCall}
                  className="btn btn-circle btn-success text-white shadow-lg animate-bounce hover:scale-105 transition-transform"
                  title="Answer Call"
                >
                  <PhoneCall className="w-6 h-6" />
                </button>
              </>
            )}

            {callState === 'calling' && (
              <button
                onClick={endCall}
                className="btn btn-circle btn-error text-white shadow-lg hover:scale-105 transition-transform"
                title="Cancel Call"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            )}

            {callState === 'connected' && (
              <>
                <button
                  onClick={toggleMute}
                  className={`btn btn-circle ${isMuted ? 'btn-warning text-white' : 'btn-outline border-base-300'}`}
                  title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                <button
                  onClick={toggleVideo}
                  className={`btn btn-circle ${isVideoOff ? 'btn-warning text-white' : 'btn-outline border-base-300'}`}
                  title={isVideoOff ? 'Turn Video On' : 'Turn Video Off'}
                >
                  {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>

                <button
                  onClick={endCall}
                  className="btn btn-circle btn-error text-white shadow-lg hover:scale-105 transition-transform"
                  title="End Call"
                >
                  <PhoneOff className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
