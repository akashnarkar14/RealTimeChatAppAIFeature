import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

// User APIs
export const userAPI = {
  getUsers: () => api.get('/users'),
  searchUsers: (query) => api.get(`/users/search?q=${query}`),
  getUserById: (id) => api.get(`/users/${id}`),
  getConversations: () => api.get('/users/conversations'),
};

// Message APIs
export const messageAPI = {
  getOrCreateConversation: (participantId) =>
    api.post('/messages/conversation', { participantId }),
  sendMessage: (data) => api.post('/messages', data),
  getMessages: (conversationId, params) =>
    api.get(`/messages/${conversationId}`, { params }),
  markAsRead: (conversationId) =>
    api.put(`/messages/read/${conversationId}`),
  summarizeMessages: (conversationId, data) =>
    api.post(`/messages/summarize/${conversationId}`, data),
};

export default api;
