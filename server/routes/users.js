import express from 'express';
import {
  getUsers,
  searchUsers,
  getUserById,
  getUserConversations,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, getUsers);
router.get('/search', protect, searchUsers);
router.get('/conversations', protect, getUserConversations);
router.get('/:id', protect, getUserById);

export default router;
