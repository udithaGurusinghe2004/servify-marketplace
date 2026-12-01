import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import socket from '../services/socket';
import { useAuth } from './AuthContext';
import { bookingAPI } from '../services/api';

const SocketContext = createContext(null);

const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();

  // Call states: 'idle' | 'calling' | 'incoming' | 'connected'
  const [callState, setCallState] = useState('idle');
  const [activeCall, setActiveCall] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [callError, setCallError] = useState(null);

  // WebRTC refs
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const timerRef = useRef(null);

  // Clean peer connection
  const cleanupCall = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setCallState('idle');
    setActiveCall(null);
    setCallDuration(0);
    setIsMuted(false);
    setIsVideoOff(false);
  };

  // Helper: Request media stream with fallback simulation if no camera/mic or in testing
  const acquireMediaStream = async (callType) => {
    try {
      const constraints = {
        audio: true,
        video: callType === 'video' ? { width: { ideal: 640 }, height: { ideal: 480 } } : false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      return stream;
    } catch (err) {
      console.warn('[WebRTC] Native camera/mic not accessible, generating simulated dummy media stream for demo:', err.message);
      // Create empty audio/canvas dummy stream for presentation / testing without hardware
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 320, 240);
      ctx.fillStyle = '#10b981';
      ctx.font = '16px sans-serif';
      ctx.fillText('Live Simulated Stream', 20, 120);

      const dummyStream = canvas.captureStream ? canvas.captureStream(10) : new MediaStream();
      localStreamRef.current = dummyStream;
      return dummyStream;
    }
  };

  // Setup Peer Connection
  const createPeerConnection = (targetSocketId) => {
    const pc = new RTCPeerConnection(rtcConfig);

    pc.onicecandidate = (event) => {
      if (event.candidate && targetSocketId) {
        socket.emit('send-ice-candidate', {
          toSocketId: targetSocketId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      remoteStreamRef.current = event.streams[0];
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    peerConnectionRef.current = pc;
    return pc;
  };

  // Listen to Socket Call Signaling events
  useEffect(() => {
    // Online users update
    socket.on('online-users-updated', (users) => {
      setOnlineUsers(users);
    });

    // Incoming Call Received
    socket.on('incoming-call', (data) => {
      console.log('[Socket] Incoming call received from:', data.callerName);
      setActiveCall({
        remoteUser: {
          id: data.fromUserId,
          name: data.callerName,
          avatar: data.callerAvatar,
          role: data.callerRole,
        },
        callType: data.callType,
        bookingId: data.bookingId,
        fromSocketId: data.fromSocketId,
        isCaller: false,
      });
      setCallState('incoming');
    });

    // Call Accepted by Callee
    socket.on('call-accepted', async ({ signal, calleeSocketId, bookingId }) => {
      console.log('[Socket] Call accepted by recipient');
      setCallState('connected');

      // Start duration timer
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);

      if (peerConnectionRef.current && signal) {
        try {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(signal));
        } catch (err) {
          console.error('[WebRTC] setRemoteDescription error:', err);
        }
      }
    });

    // Signal Received
    socket.on('receive-signal', async ({ signal, fromSocketId }) => {
      if (peerConnectionRef.current) {
        try {
          await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(signal));
        } catch (err) {
          console.error('[WebRTC] receive-signal error:', err);
        }
      }
    });

    // ICE Candidate Received
    socket.on('receive-ice-candidate', async ({ candidate }) => {
      if (peerConnectionRef.current && candidate) {
        try {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('[WebRTC] addIceCandidate error:', err);
        }
      }
    });

    // Call Rejected or Failed
    socket.on('call-rejected', ({ reason }) => {
      setCallError(reason || 'Call was declined');
      cleanupCall();
    });

    socket.on('call-failed', ({ reason }) => {
      setCallError(reason);
      cleanupCall();
    });

    // Call Ended
    socket.on('call-ended', () => {
      cleanupCall();
    });

    return () => {
      socket.off('online-users-updated');
      socket.off('incoming-call');
      socket.off('call-accepted');
      socket.off('receive-signal');
      socket.off('receive-ice-candidate');
      socket.off('call-rejected');
      socket.off('call-failed');
      socket.off('call-ended');
    };
  }, []);

  // Initiate Outgoing Call (Customer calls Provider OR Provider calls Customer)
  const startCall = async ({ toUserId, recipientName, recipientAvatar, recipientRole, callType = 'audio', bookingId }) => {
    try {
      setCallError(null);
      setCallState('calling');
      setActiveCall({
        remoteUser: {
          id: toUserId,
          name: recipientName,
          avatar: recipientAvatar,
          role: recipientRole,
        },
        callType,
        bookingId,
        isCaller: true,
      });

      await acquireMediaStream(callType);

      // Create peer connection & offer
      const pc = createPeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit('initiate-call', {
        toUserId,
        callType,
        bookingId,
        callerData: {
          name: user?.name,
          avatar: user?.avatar,
          role: user?.role,
        },
      });
    } catch (err) {
      console.error('[Call Error]', err);
      setCallError(err.message);
      cleanupCall();
    }
  };

  // Answer Incoming Call
  const answerCall = async () => {
    if (!activeCall) return;

    try {
      setCallState('connected');
      await acquireMediaStream(activeCall.callType);

      const pc = createPeerConnection(activeCall.fromSocketId);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('accept-call', {
        toSocketId: activeCall.fromSocketId,
        signalData: answer,
        bookingId: activeCall.bookingId,
      });

      // Start duration timer
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('[Answer Call Error]', err);
      cleanupCall();
    }
  };

  // Reject Incoming Call
  const rejectCall = () => {
    if (activeCall?.fromSocketId) {
      socket.emit('reject-call', {
        toSocketId: activeCall.fromSocketId,
        reason: 'Call declined by user',
      });
    }
    cleanupCall();
  };

  // End Active Call
  const endCall = async () => {
    const bId = activeCall?.bookingId;
    const duration = callDuration;

    if (activeCall?.fromSocketId) {
      socket.emit('end-call', {
        toSocketId: activeCall.fromSocketId,
        bookingId: bId,
        durationSeconds: duration,
      });
    }

    // If linked to a booking, automatically log the call in backend
    if (bId) {
      try {
        await bookingAPI.logCall(bId, {
          callType: activeCall?.callType || 'audio',
          durationSeconds: duration,
          callStatus: 'completed',
        });
      } catch (err) {
        console.warn('[Log Call Error]', err.message);
      }
    }

    cleanupCall();
  };

  // Toggle Mute Audio
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  // Toggle Video Track
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  // Direct Call & Work Confirmation Action
  const confirmWorkOnCall = async (bookingId, notes, agreedPrice) => {
    try {
      const res = await bookingAPI.confirmCallWork(bookingId, {
        notes,
        agreedPrice,
      });
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || 'Failed to confirm work');
    }
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId?.toString());
  };

  const value = {
    callState,
    activeCall,
    isMuted,
    isVideoOff,
    callDuration,
    onlineUsers,
    callError,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
    confirmWorkOnCall,
    isUserOnline,
    localStream: localStreamRef.current,
    remoteStream: remoteStreamRef.current,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
