import User from '../models/User.js';

const userSocketMap = new Map(); // userId -> socketId

export const setupSocketIO = (io) => {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Handle user authentication and online status
    socket.on('authenticate', async (userId) => {
      try {
        userSocketMap.set(userId, socket.id);
        socket.userId = userId;

        // Update user status to online
        await User.findByIdAndUpdate(userId, {
          status: 'online',
          lastSeen: Date.now(),
        });

        // Notify all users about online status
        io.emit('user-status-changed', {
          userId,
          status: 'online',
        });

        console.log(`User ${userId} authenticated`);
      } catch (error) {
        console.error('Authentication error:', error);
      }
    });

    // Handle joining conversation room
    socket.on('join-conversation', (conversationId) => {
      socket.join(conversationId);
      console.log(`Socket ${socket.id} joined conversation ${conversationId}`);
    });

    // Handle leaving conversation room
    socket.on('leave-conversation', (conversationId) => {
      socket.leave(conversationId);
      console.log(`Socket ${socket.id} left conversation ${conversationId}`);
    });

    // Handle new message
    socket.on('send-message', (message) => {
      // Broadcast to all users in the conversation except sender
      socket.to(message.conversation).emit('receive-message', message);
    });

    // Handle typing indicator
    socket.on('typing-start', ({ conversationId, userId, username }) => {
      socket.to(conversationId).emit('user-typing', {
        conversationId,
        userId,
        username,
      });
    });

    socket.on('typing-stop', ({ conversationId, userId }) => {
      socket.to(conversationId).emit('user-stopped-typing', {
        conversationId,
        userId,
      });
    });

    // Handle message read status
    socket.on('messages-read', ({ conversationId, userId }) => {
      socket.to(conversationId).emit('messages-marked-read', {
        conversationId,
        userId,
      });
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log('User disconnected:', socket.id);

      if (socket.userId) {
        userSocketMap.delete(socket.userId);

        try {
          // Update user status to offline
          await User.findByIdAndUpdate(socket.userId, {
            status: 'offline',
            lastSeen: Date.now(),
          });

          // Notify all users about offline status
          io.emit('user-status-changed', {
            userId: socket.userId,
            status: 'offline',
          });
        } catch (error) {
          console.error('Disconnect error:', error);
        }
      }
    });
  });
};

export default setupSocketIO;
