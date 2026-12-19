const AIConversation = require('../models/AIConversation');
const asyncHandler = require('../utils/asyncHandler');
const { findOwnedVehicle, findOwnedDoc } = require('../utils/ownership');
const aiService = require('../services/ai/aiService');
const { buildUserContext } = require('../services/ai/contextBuilder');
const { AI_DISCLAIMER, buildSystemPrompt } = require('../services/ai/prompts');
const { logActivity } = require('../utils/activity');

const HISTORY_TURNS = 10;
const MAX_STORED_MESSAGES = 100;

// GET /api/ai/status
exports.getStatus = (req, res) => {
  res.json({ success: true, data: { ...aiService.getStatus(), disclaimer: AI_DISCLAIMER } });
};

// POST /api/ai/chat  body: { message, vehicleId?, conversationId? }
exports.chat = asyncHandler(async (req, res) => {
  const { message, vehicleId, conversationId } = req.body;

  const vehicle = vehicleId ? await findOwnedVehicle(req.user._id, vehicleId) : null;
  let conversation = conversationId
    ? await findOwnedDoc(AIConversation, req.user._id, conversationId, 'Conversation')
    : null;

  const context = await buildUserContext(req.user, vehicle ? vehicle.toObject() : null);
  const history = conversation
    ? conversation.messages.slice(-HISTORY_TURNS).map((m) => ({ role: m.role, content: m.content }))
    : [];

  const reply = await aiService.generateReply({ systemPrompt: buildSystemPrompt(context), history, message });

  if (!conversation) {
    conversation = new AIConversation({
      owner: req.user._id,
      title: message.length > 60 ? `${message.slice(0, 57)}...` : message,
      provider: aiService.getStatus().provider,
    });
  }
  conversation.vehicle = vehicle ? vehicle._id : conversation.vehicle;
  conversation.messages.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
  if (conversation.messages.length > MAX_STORED_MESSAGES) {
    conversation.messages = conversation.messages.slice(-MAX_STORED_MESSAGES);
  }
  await conversation.save();

  logActivity(req, 'ai.chat', { entity: 'AIConversation', entityId: conversation._id });

  const saved = conversation.messages.slice(-2);
  res.json({
    success: true,
    data: {
      conversationId: conversation._id,
      title: conversation.title,
      userMessage: saved[0],
      reply: saved[1],
      disclaimer: AI_DISCLAIMER,
    },
  });
});

// GET /api/ai/conversations
exports.listConversations = asyncHandler(async (req, res) => {
  const conversations = await AIConversation.find({ owner: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(50)
    .select('title vehicle updatedAt createdAt messages')
    .populate('vehicle', 'make model registrationNumber')
    .lean();
  const data = conversations.map(({ messages, ...c }) => ({ ...c, messageCount: messages.length }));
  res.json({ success: true, data });
});

// GET /api/ai/conversations/:id
exports.getConversation = asyncHandler(async (req, res) => {
  const conversation = await findOwnedDoc(AIConversation, req.user._id, req.params.id, 'Conversation');
  await conversation.populate('vehicle', 'make model registrationNumber');
  res.json({ success: true, data: conversation });
});

// DELETE /api/ai/conversations/:id
exports.deleteConversation = asyncHandler(async (req, res) => {
  const conversation = await findOwnedDoc(AIConversation, req.user._id, req.params.id, 'Conversation');
  await conversation.deleteOne();
  res.json({ success: true, message: 'Conversation deleted.' });
});

// DELETE /api/ai/conversations
exports.clearConversations = asyncHandler(async (req, res) => {
  const result = await AIConversation.deleteMany({ owner: req.user._id });
  res.json({ success: true, message: `${result.deletedCount} conversation(s) deleted.` });
});
