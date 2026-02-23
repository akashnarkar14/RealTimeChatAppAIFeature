import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Conversation from './models/Conversation.js';
import Message from './models/Message.js';

dotenv.config();

const users = [
  {
    username: 'akash',
    email: 'akash@example.com',
    password: 'password123',
    status: 'online',
  },
  {
    username: 'priya',
    email: 'priya@example.com',
    password: 'password123',
    status: 'online',
  },
  {
    username: 'rahul',
    email: 'rahul@example.com',
    password: 'password123',
    status: 'offline',
  },
  {
    username: 'sneha',
    email: 'sneha@example.com',
    password: 'password123',
    status: 'away',
  },
  {
    username: 'vikram',
    email: 'vikram@example.com',
    password: 'password123',
    status: 'online',
  },
];

const messageTemplates = [
  ['Hey! How are you?', "I'm good, thanks! What about you?", 'Doing great! Working on the new project.'],
  ['Did you check the latest update?', 'Yes! It looks amazing.', 'Right? The UI is so clean now.'],
  ['Are you free for a call today?', 'Sure, let me check my schedule.', 'How about 3 PM?'],
  ['Happy Birthday! 🎉', 'Thank you so much! 😊', 'Party tonight?'],
  ['Can you send me that file?', 'Sure, sending it now.', 'Got it, thanks!'],
  ['Movie tonight?', 'Which one?', 'The new Marvel one!'],
  ['Good morning!', 'Good morning! Early bird today?', 'Haha yes, couldn\'t sleep.'],
  ['Did you finish the assignment?', 'Almost done, just the last part.', 'Need any help?'],
  ['Lunch at the usual place?', 'Sounds good! 12:30?', 'Perfect, see you there.'],
  ['Check out this meme 😂', 'LOL that\'s hilarious', 'I knew you\'d love it 😄'],
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected for seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Conversation.deleteMany({});
    await Message.deleteMany({});
    console.log('Cleared existing data.');

    // Create users
    const createdUsers = await User.create(users);
    console.log(`Created ${createdUsers.length} users.`);

    // Create conversations and messages between user pairs
    const conversations = [];
    let messageCount = 0;
    let templateIdx = 0;

    for (let i = 0; i < createdUsers.length; i++) {
      for (let j = i + 1; j < createdUsers.length; j++) {
        const user1 = createdUsers[i];
        const user2 = createdUsers[j];

        const conversation = await Conversation.create({
          participants: [user1._id, user2._id],
        });

        const template = messageTemplates[templateIdx % messageTemplates.length];
        templateIdx++;

        const msgs = [];
        const baseTime = new Date();
        for (let k = 0; k < template.length; k++) {
          const sender = k % 2 === 0 ? user1 : user2;
          const msgTime = new Date(baseTime.getTime() - (template.length - k) * 60000);

          msgs.push({
            conversation: conversation._id,
            sender: sender._id,
            content: template[k],
            read: k < template.length - 1,
            readAt: k < template.length - 1 ? msgTime : undefined,
            createdAt: msgTime,
            updatedAt: msgTime,
          });
        }

        const createdMessages = await Message.insertMany(msgs);
        messageCount += createdMessages.length;

        // Update conversation with last message
        const lastMsg = createdMessages[createdMessages.length - 1];
        await Conversation.findByIdAndUpdate(conversation._id, {
          lastMessage: lastMsg._id,
          lastMessageAt: lastMsg.createdAt,
        });

        conversations.push(conversation);
      }
    }

    console.log(`Created ${conversations.length} conversations.`);
    console.log(`Created ${messageCount} messages.`);
    console.log('\n--- Seeded Users (password: password123 for all) ---');
    createdUsers.forEach((u) => console.log(`  ${u.username} | ${u.email}`));
    console.log('\nSeeding complete!');

    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  }
};

// Run with: node seeder.js
// Destroy with: node seeder.js -d
if (process.argv[2] === '-d') {
  (async () => {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      console.log('MongoDB Connected...');
      await User.deleteMany({});
      await Conversation.deleteMany({});
      await Message.deleteMany({});
      console.log('All data destroyed!');
      process.exit(0);
    } catch (error) {
      console.error('Destroy failed:', error.message);
      process.exit(1);
    }
  })();
} else {
  seedDB();
}