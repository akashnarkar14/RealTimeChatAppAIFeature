import express from 'express';
import {
  sendMessage,
  getMessages,
  getOrCreateConversation,
  markMessagesAsRead,
  summarizeMessages,
} from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/conversation', protect, getOrCreateConversation);
router.post('/', protect, sendMessage);
router.get('/:conversationId', protect, getMessages);
router.put('/read/:conversationId', protect, markMessagesAsRead);
router.post('/summarize/:conversationId', protect, summarizeMessages);

export default router;
