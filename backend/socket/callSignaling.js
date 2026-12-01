// WebRTC Call Signaling and Real-Time Notification Socket Handler
export const setupCallSignaling = (io) => {
  // Map of userId -> socketId
  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    // Register user when authenticated client connects
    socket.on('user-online', ({ userId, role, name }) => {
      if (!userId) return;
      onlineUsers.set(userId.toString(), {
        socketId: socket.id,
        role,
        name,
      });
      socket.userId = userId.toString();
      console.log(`[Socket.io] User ${name} (${role}) registered with socket ${socket.id}`);
      
      // Broadcast online status
      io.emit('online-users-updated', Array.from(onlineUsers.keys()));
    });

    // 1. Initiate 1-to-1 Call (Customer <-> Service Provider)
    socket.on('initiate-call', ({ toUserId, callType = 'audio', bookingId, callerData }) => {
      const recipient = onlineUsers.get(toUserId?.toString());
      console.log(`[Socket.io] Call initiation from ${callerData?.name} to user ${toUserId}`);

      if (recipient) {
        io.to(recipient.socketId).emit('incoming-call', {
          fromUserId: socket.userId,
          callerName: callerData?.name || 'User',
          callerAvatar: callerData?.avatar || '',
          callerRole: callerData?.role || 'customer',
          callType,
          bookingId,
          fromSocketId: socket.id,
        });
      } else {
        // Recipient is offline, inform caller
        socket.emit('call-failed', {
          reason: 'User is currently offline. You can still reach them via phone or leave a booking note.',
        });
      }
    });

    // 2. Callee accepts call and sends WebRTC Answer / Signal
    socket.on('accept-call', ({ toSocketId, signalData, bookingId }) => {
      console.log(`[Socket.io] Call accepted by socket ${socket.id}, signaling to ${toSocketId}`);
      io.to(toSocketId).emit('call-accepted', {
        signal: signalData,
        calleeSocketId: socket.id,
        bookingId,
      });
    });

    // 3. WebRTC Signal Exchange (Offers, Answers)
    socket.on('send-signal', ({ toSocketId, signalData }) => {
      io.to(toSocketId).emit('receive-signal', {
        signal: signalData,
        fromSocketId: socket.id,
      });
    });

    // 4. ICE Candidates Exchange for peer connection
    socket.on('send-ice-candidate', ({ toSocketId, candidate }) => {
      io.to(toSocketId).emit('receive-ice-candidate', {
        candidate,
        fromSocketId: socket.id,
      });
    });

    // 5. Reject Call
    socket.on('reject-call', ({ toSocketId, reason }) => {
      if (toSocketId) {
        io.to(toSocketId).emit('call-rejected', {
          reason: reason || 'Call declined',
        });
      }
    });

    // 6. End active call
    socket.on('end-call', ({ toSocketId, bookingId, durationSeconds }) => {
      if (toSocketId) {
        io.to(toSocketId).emit('call-ended', {
          bookingId,
          durationSeconds,
        });
      }
    });

    // 7. Real-Time Booking Updates (Instant notification on customer / provider dashboard)
    socket.on('booking-created', ({ providerId, bookingData }) => {
      const recipient = onlineUsers.get(providerId?.toString());
      if (recipient) {
        io.to(recipient.socketId).emit('new-booking-received', bookingData);
      }
    });

    socket.on('booking-updated', ({ targetUserId, bookingData }) => {
      const recipient = onlineUsers.get(targetUserId?.toString());
      if (recipient) {
        io.to(recipient.socketId).emit('booking-status-changed', bookingData);
      }
    });

    // Cleanup on disconnect
    socket.on('disconnect', () => {
      if (socket.userId) {
        onlineUsers.delete(socket.userId);
        io.emit('online-users-updated', Array.from(onlineUsers.keys()));
        console.log(`[Socket.io] User ${socket.userId} disconnected`);
      }
    });
  });
};
