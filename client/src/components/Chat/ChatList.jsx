import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { useSocket } from '../../context/SocketContext';

const ChatList = ({
  users,
  conversations,
  selectedConversation,
  onSelectConversation,
  onSelectUser,
  onSearch,
  searchQuery,
  loading,
  showChatWindow,
}) => {
  const { onlineUsers } = useSocket();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0 },
  };

  return (
    <div className={`chat-list glass ${showChatWindow ? 'mobile-hidden' : ''}`}>
      <div className="chat-list-header">
        <h2>Messages</h2>
        <div className="search-container">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none">
            <path
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="chat-list-content">
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading conversations...</p>
          </div>
        ) : (
          <>
            {searchQuery ? (
              <motion.div
                className="user-list"
                variants={containerVariants}
                initial="hidden"
                animate="show"
              >
                <h3 className="list-title">Search Results</h3>
                {users.length === 0 ? (
                  <p className="empty-state">No users found</p>
                ) : (
                  users.map((user) => (
                    <motion.div
                      key={user._id}
                      className="user-item"
                      variants={itemVariants}
                      onClick={() => onSelectUser(user)}
                      whileHover={{ x: 4 }}
                    >
                      <div className="user-avatar-container">
                        <img
                          src={user.avatar}
                          alt={user.username}
                          className="user-avatar"
                        />
                        {onlineUsers.has(user._id) && (
                          <span className="online-indicator"></span>
                        )}
                      </div>
                      <div className="user-info">
                        <h4>{user.username}</h4>
                        {searchQuery.includes('@') && (
                          <p className="user-email">{user.email}</p>
                        )}
                        <p className="user-status">
                          {onlineUsers.has(user._id) ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </motion.div>
                  ))
                )}
              </motion.div>
            ) : (
              <motion.div
                className="conversation-list"
                variants={containerVariants}
                initial="hidden"
                animate="show"
              >
                {conversations.length === 0 ? (
                  <div className="empty-state">
                    <svg className="empty-icon" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <p>No conversations yet</p>
                    <span>Search for users to start chatting</span>
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <motion.div
                      key={conv._id}
                      className={`conversation-item ${
                        selectedConversation?._id === conv._id ? 'active' : ''
                      }`}
                      variants={itemVariants}
                      onClick={() => onSelectConversation(conv)}
                      whileHover={{ x: 4 }}
                    >
                      <div className="user-avatar-container">
                        <img
                          src={conv.participant.avatar}
                          alt={conv.participant.username}
                          className="user-avatar"
                        />
                        {onlineUsers.has(conv.participant._id) && (
                          <span className="online-indicator"></span>
                        )}
                      </div>
                      <div className="conversation-info">
                        <div className="conversation-header">
                          <h4>{conv.participant.username}</h4>
                          {conv.lastMessageAt && (
                            <span className="conversation-time">
                              {formatDistanceToNow(new Date(conv.lastMessageAt), {
                                addSuffix: false,
                              })}
                            </span>
                          )}
                        </div>
                        {conv.lastMessage && (
                          <p className="last-message">
                            {conv.lastMessage.content}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ChatList;
