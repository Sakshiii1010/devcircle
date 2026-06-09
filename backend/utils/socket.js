const User = require('../models/User');

const onlineUsers = new Map(); // userId -> socketId

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('🔌 Socket connected:', socket.id);

    // User comes online
    socket.on('user_online', async (userId) => {
      if (!userId) return;
      onlineUsers.set(userId, socket.id);
      socket.join(userId); // join room with userId for direct messages
      
      try {
        await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
      } catch (e) {}

      // Broadcast online status to others
      socket.broadcast.emit('user_status', { userId, isOnline: true });
    });

    // Join a conversation room
    socket.on('join_conversation', (conversationId) => {
      socket.join(conversationId);
    });

    // Leave conversation room
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(conversationId);
    });

    // Typing indicator
    socket.on('typing', ({ conversationId, userId, username }) => {
      socket.to(conversationId).emit('user_typing', { userId, username });
    });

    socket.on('stop_typing', ({ conversationId, userId }) => {
      socket.to(conversationId).emit('user_stop_typing', { userId });
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log('🔌 Socket disconnected:', socket.id);
      
      // Find which user disconnected
      let disconnectedUserId = null;
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          disconnectedUserId = userId;
          onlineUsers.delete(userId);
          break;
        }
      }

      if (disconnectedUserId) {
        try {
          await User.findByIdAndUpdate(disconnectedUserId, { isOnline: false, lastSeen: new Date() });
        } catch (e) {}
        socket.broadcast.emit('user_status', { userId: disconnectedUserId, isOnline: false });
      }
    });
  });
};
