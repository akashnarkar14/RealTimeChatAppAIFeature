import { useState, useEffect } from 'react';
import { userAPI, messageAPI } from '../../services/api';
import ChatList from './ChatList';
import ChatWindow from './ChatWindow';
import Navbar from '../Layout/Navbar';
import './Chat.css';

const ChatContainer = () => {
  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showChatWindow, setShowChatWindow] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, convsRes] = await Promise.all([
        userAPI.getUsers(),
        userAPI.getConversations(),
      ]);
      setUsers(usersRes.data);
      setConversations(convsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.trim()) {
      try {
        const { data } = await userAPI.searchUsers(query);
        setUsers(data);
      } catch (error) {
        console.error('Search error:', error);
      }
    } else {
      const { data } = await userAPI.getUsers();
      setUsers(data);
    }
  };

  const handleSelectUser = async (selectedUser) => {
    try {
      // Get or create conversation directly
      const { data: conversation } = await messageAPI.getOrCreateConversation(selectedUser._id);

      // Format to match the structure ChatWindow expects
      const formattedConv = {
        _id: conversation._id,
        participant: selectedUser,
        lastMessage: conversation.lastMessage || null,
        lastMessageAt: conversation.lastMessageAt,
        createdAt: conversation.createdAt,
      };

      setSelectedConversation(formattedConv);
      setSearchQuery('');
      setShowChatWindow(true);

      // Refresh conversations list in background
      userAPI.getConversations().then(({ data }) => setConversations(data));
    } catch (error) {
      console.error('Error selecting user:', error);
    }
  };

  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    setShowChatWindow(true);
  };

  const handleBack = () => {
    setShowChatWindow(false);
  };

  return (
    <div className="chat-container">
      <Navbar />
      <div className="chat-main">
        <ChatList
          users={users}
          conversations={conversations}
          selectedConversation={selectedConversation}
          onSelectConversation={handleSelectConversation}
          onSelectUser={handleSelectUser}
          onSearch={handleSearch}
          searchQuery={searchQuery}
          loading={loading}
          showChatWindow={showChatWindow}
        />
        <ChatWindow
          conversation={selectedConversation}
          onConversationUpdate={fetchData}
          onBack={handleBack}
          showChatWindow={showChatWindow}
        />
      </div>
    </div>
  );
};

export default ChatContainer;
