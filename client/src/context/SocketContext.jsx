import { createContext, useContext, useEffect, useState } from 'react';
import socketService from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState({});

  useEffect(() => {
    if (!user) return;

    // Listen for user status changes
    socketService.on('user-status-changed', ({ userId, status }) => {
      setOnlineUsers((prev) => {
        const newSet = new Set(prev);
        if (status === 'online') {
          newSet.add(userId);
        } else {
          newSet.delete(userId);
        }
        return newSet;
      });
    });

    // Listen for typing indicators
    socketService.on('user-typing', ({ conversationId, userId, username }) => {
      setTypingUsers((prev) => ({
        ...prev,
        [conversationId]: { userId, username },
      }));
    });

    socketService.on('user-stopped-typing', ({ conversationId }) => {
      setTypingUsers((prev) => {
        const newState = { ...prev };
        delete newState[conversationId];
        return newState;
      });
    });

    return () => {
      socketService.off('user-status-changed');
      socketService.off('user-typing');
      socketService.off('user-stopped-typing');
    };
  }, [user]);

  const value = {
    onlineUsers,
    typingUsers,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
};
