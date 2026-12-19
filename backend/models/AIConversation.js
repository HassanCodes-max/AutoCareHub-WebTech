const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 20000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const aiConversationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    title: { type: String, trim: true, maxlength: 80, default: 'New conversation' },
    provider: { type: String, default: '' },
    messages: [messageSchema],
  },
  { timestamps: true }
);

aiConversationSchema.index({ owner: 1, updatedAt: -1 });

module.exports = mongoose.model('AIConversation', aiConversationSchema);
