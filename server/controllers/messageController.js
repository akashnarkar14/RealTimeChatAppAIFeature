import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';

// @desc    Get or create conversation
// @route   POST /api/messages/conversation
// @access  Private
export const getOrCreateConversation = async (req, res) => {
  try {
    const { participantId } = req.body;
    
    if (!participantId) {
      return res.status(400).json({ message: 'Participant ID is required' });
    }

    // Check if conversation exists
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, participantId] },
    }).populate('participants', '-password');

    // If not, create new conversation
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, participantId],
      });
      
      conversation = await Conversation.findById(conversation._id)
        .populate('participants', '-password');
    }

    res.json(conversation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Send message
// @route   POST /api/messages
// @access  Private
export const sendMessage = async (req, res) => {
  try {
    const { conversationId, content } = req.body;

    if (!conversationId || !content) {
      return res.status(400).json({ message: 'Conversation ID and content are required' });
    }

    // Verify conversation exists and user is participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Create message
    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      content,
    });

    // Update conversation's last message
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = Date.now();
    await conversation.save();

    // Populate sender info
    await message.populate('sender', '-password');

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get messages for conversation
// @route   GET /api/messages/:conversationId
// @access  Private
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, before } = req.query;

    // Verify user is part of conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Build query
    const query = { conversation: conversationId };
    if (before) {
      query._id = { $lt: before };
    }

    // Get messages
    const messages = await Message.find(query)
      .populate('sender', '-password')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Summarize messages in date range using AI
// @route   POST /api/messages/summarize/:conversationId
// @access  Private
export const summarizeMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { fromDate, toDate } = req.body;

    if (!fromDate || !toDate) {
      return res.status(400).json({ message: 'fromDate and toDate are required' });
    }

    // Verify user is part of conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Fetch messages in date range
    const messages = await Message.find({
      conversation: conversationId,
      createdAt: {
        $gte: new Date(fromDate + 'T00:00:00'),
        $lte: new Date(toDate + 'T23:59:59'),
      },
    })
      .populate('sender', 'username')
      .sort({ createdAt: 1 });

    if (messages.length === 0) {
      return res.json({ summary: 'No messages found in this date range.' });
    }

    // Format messages for the AI prompt
    const formatted = messages
      .map((m) => `${m.sender.username}: ${m.content}`)
      .join('\n');

    const prompt = `Summarize this chat conversation in exactly 5 short lines. Be concise and direct:\n\n${formatted}`;

    // Call OpenRouter API
    const aiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'nvidia/nemotron-3-nano-30b-a3b:free',
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!aiResponse.ok) {
      const errorData = await aiResponse.text();
      console.error('OpenRouter API error:', errorData);
      return res.status(502).json({ message: 'AI service unavailable' });
    }

    const data = await aiResponse.json();
    const summary = data.choices?.[0]?.message?.content || 'Unable to generate summary.';

    res.json({ summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark messages as read
// @route   PUT /api/messages/read/:conversationId
// @access  Private
export const markMessagesAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;

    // Verify user is part of conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Mark all unread messages as read
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.user._id },
        read: false,
      },
      {
        read: true,
        readAt: Date.now(),
      }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
