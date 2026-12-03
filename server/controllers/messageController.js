const Message = require('../models/Message');
const { conversationId } = require('../models/Message');
const User = require('../models/User');
const { canContact } = require('../utils/contacts');

exports.conversations = async (req, res) => {
  const me = String(req.user._id);
  const messages = await Message.find({
    $or: [{ sender: me }, { receiver: me }]
  })
    .sort({ createdAt: -1 })
    .lean();

  const map = new Map();
  for (const msg of messages) {
    const other = String(msg.sender) === me ? String(msg.receiver) : String(msg.sender);
    if (!map.has(other)) {
      map.set(other, {
        userId: other,
        lastMessage: msg.text,
        lastAt: msg.createdAt,
        unread: 0
      });
    }
    if (String(msg.receiver) === me && !msg.read) {
      map.get(other).unread += 1;
    }
  }

    const users = await User.find({ _id: { $in: [...map.keys()] } }).select(
    'name email avatar avatarColor role'
  );
  const byId = Object.fromEntries(users.map((u) => [String(u._id), u]));
  const conversations = [...map.values()]
    .map((c) => ({ ...c, user: byId[c.userId] }))
    .filter((c) => c.user && c.user.role !== 'admin')
    .sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt));
  res.json({ conversations });
};

exports.thread = async (req, res) => {
  const otherId = req.params.userId;
  if (!(await canContact(req.user, otherId))) {
    return res.status(403).json({ message: 'You can only chat with matched members.' });
  }
  const cid = conversationId(req.user._id, otherId);
  const messages = await Message.find({ conversationId: cid }).sort({ createdAt: 1 });
  await Message.updateMany(
    { conversationId: cid, receiver: req.user._id, read: false },
    { $set: { read: true } }
  );
  res.json({ conversationId: cid, messages });
};
