import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const Message = mongoose.model('Message', new mongoose.Schema({}, { strict: false }));

  // Get all messages sorted by oldest first
  const messages = await Message.find().sort({ createdAt: 1 });
  console.log(`Total messages: ${messages.length}`);

  if (messages.length < 2) {
    console.log('Need at least 2 messages to test date separators.');
    process.exit(0);
  }

  // Shift the first half of messages to 2 days ago, keep the rest as today
  const half = Math.ceil(messages.length / 2);

  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  for (let i = 0; i < messages.length; i++) {
    let newDate;
    if (i < Math.floor(half / 2)) {
      // First quarter → 2 days ago
      newDate = new Date(twoDaysAgo);
      newDate.setMinutes(newDate.getMinutes() + i);
    } else if (i < half) {
      // Second quarter → yesterday
      newDate = new Date(yesterday);
      newDate.setMinutes(yesterday.getMinutes() + (i - Math.floor(half / 2)));
    } else {
      // Rest → keep as is (today)
      continue;
    }

    await Message.updateOne(
      { _id: messages[i]._id },
      { $set: { createdAt: newDate } }
    );
    console.log(`Message ${i + 1}: shifted to ${newDate.toLocaleDateString()}`);
  }

  console.log('\nDone! Your messages now span 3 days.');
  console.log('Refresh the chat in your browser to see date separators.');
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
