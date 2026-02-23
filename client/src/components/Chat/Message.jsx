import { format } from 'date-fns';
import { motion } from 'framer-motion';

const Message = ({ message, isOwn, showAvatar }) => {
  return (
    <motion.div
      className={`message ${isOwn ? 'message-own' : 'message-other'}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {!isOwn && showAvatar && (
        <img
          src={message.sender.avatar}
          alt={message.sender.username}
          className="message-avatar"
        />
      )}
      {!isOwn && !showAvatar && <div className="message-avatar-spacer" />}
      
      <div className={`message-content ${isOwn ? 'own' : 'other'}`}>
        <div className="message-bubble">
          <p>{message.content}</p>
        </div>
        <span className="message-time">
          {format(new Date(message.createdAt), 'HH:mm')}
        </span>
      </div>
    </motion.div>
  );
};

export default Message;
