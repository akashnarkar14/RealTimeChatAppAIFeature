import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { messageAPI } from '../../services/api';
import socketService from '../../services/socket';
import Message from './Message';
import MessageInput from './MessageInput';
import { motion } from 'framer-motion';
import { isToday, isYesterday, format } from 'date-fns';

const getDateLabel = (dateStr) => {
  const date = new Date(dateStr);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMMM d, yyyy');
};

const getDateKey = (dateStr) => new Date(dateStr).toDateString();

const ChatWindow = ({ conversation, onConversationUpdate, onBack, showChatWindow }) => {
  const { user } = useAuth();
  const { onlineUsers, typingUsers } = useSocket();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState(null);
  const messagesEndRef = useRef(null);
  const conversationIdRef = useRef(null);
  const dateRefs = useRef({});

  useEffect(() => {
    if (conversation) {
      loadMessages();
      joinConversation();
    }

    return () => {
      if (conversationIdRef.current) {
        socketService.leaveConversation(conversationIdRef.current);
      }
    };
  }, [conversation]);

  useEffect(() => {
    // Listen for new messages
    const handleNewMessage = (message) => {
      if (message.conversation === conversation?._id) {
        setMessages((prev) => [...prev, message]);
        scrollToBottom();
        
        // Mark as read
        messageAPI.markAsRead(conversation._id);
      }
    };

    socketService.on('receive-message', handleNewMessage);

    return () => {
      socketService.off('receive-message', handleNewMessage);
    };
  }, [conversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const joinConversation = () => {
    if (conversationIdRef.current) {
      socketService.leaveConversation(conversationIdRef.current);
    }
    conversationIdRef.current = conversation._id;
    socketService.joinConversation(conversation._id);
  };

  const loadMessages = async () => {
    setLoading(true);
    try {
      const { data } = await messageAPI.getMessages(conversation._id);
      setMessages(data);
      
      // Mark messages as read
      await messageAPI.markAsRead(conversation._id);
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (content) => {
    try {
      const { data } = await messageAPI.sendMessage({
        conversationId: conversation._id,
        content,
      });

      setMessages((prev) => [...prev, data]);
      socketService.sendMessage(data);
      onConversationUpdate();
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDateJump = (from, to) => {
    const fromTime = new Date(from + 'T00:00:00').getTime();
    const toTime = new Date(to + 'T23:59:59').getTime();
    setDateRange({ from: fromTime, to: toTime });

    // Scroll to the first date separator within range
    const sortedKeys = Object.keys(dateRefs.current).sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );
    for (const key of sortedKeys) {
      const keyTime = new Date(key).getTime();
      if (keyTime >= fromTime && keyTime <= toTime && dateRefs.current[key]) {
        dateRefs.current[key].scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
    }

    // Clear highlight after 4 seconds
    setTimeout(() => setDateRange(null), 4000);
  };

  if (!conversation) {
    return (
      <div className={`chat-window-empty ${showChatWindow ? 'mobile-active' : ''}`}>
        <motion.div
          className="empty-state-content"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <svg className="empty-icon-large" viewBox="0 0 24 24" fill="none">
            <path
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <h2 className="gradient-text">Select a conversation</h2>
          <p>Choose a user from the sidebar to start chatting</p>
        </motion.div>
      </div>
    );
  }

  const isOnline = onlineUsers.has(conversation.participant._id);
  const isTyping = typingUsers[conversation._id];

  return (
    <div className={`chat-window glass ${showChatWindow ? 'mobile-active' : ''}`}>
      <div className="chat-window-header">
        <div className="chat-header-user">
          <button className="back-button" onClick={onBack}>
            <svg viewBox="0 0 24 24" fill="none" width="24" height="24">
              <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div className="user-avatar-container">
            <img
              src={conversation.participant.avatar}
              alt={conversation.participant.username}
              className="user-avatar"
            />
            {isOnline && <span className="online-indicator"></span>}
          </div>
          <div className="user-details">
            <h3>{conversation.participant.username}</h3>
            <span className={`status-text ${isOnline ? 'online' : ''}`}>
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>

      <div className="messages-container">
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-messages">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message, index) => {
            const showDate =
              index === 0 ||
              getDateKey(message.createdAt) !== getDateKey(messages[index - 1].createdAt);

            const msgTime = new Date(message.createdAt).getTime();
            const inRange = dateRange &&
              msgTime >= dateRange.from && msgTime <= dateRange.to;

            return (
              <div key={message._id} className={inRange ? 'message-highlighted' : ''}>
                {showDate && (
                  <div
                    className="date-separator"
                    ref={(el) => {
                      dateRefs.current[getDateKey(message.createdAt)] = el;
                    }}
                  >
                    <span>{getDateLabel(message.createdAt)}</span>
                  </div>
                )}
                <Message
                  message={message}
                  isOwn={message.sender._id === user._id}
                  showAvatar={
                    showDate ||
                    messages[index - 1].sender._id !== message.sender._id
                  }
                />
              </div>
            );
          })
        )}
        {isTyping && (
          <motion.div
            className="typing-indicator"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="typing-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span className="typing-text">{isTyping.username} is typing...</span>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <MessageInput
        onSend={handleSendMessage}
        onDateJump={handleDateJump}
        conversationId={conversation._id}
        minDate={messages.length > 0 ? format(new Date(messages[0].createdAt), 'yyyy-MM-dd') : ''}
        maxDate={messages.length > 0 ? format(new Date(messages[messages.length - 1].createdAt), 'yyyy-MM-dd') : ''}
      />
    </div>
  );
};

export default ChatWindow;
