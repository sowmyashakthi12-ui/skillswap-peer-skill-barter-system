const Notification = require('../models/Notification');

exports.list = async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(80);
  res.json({ notifications });
};

exports.markRead = async (req, res) => {
  await Notification.updateOne(
    { _id: req.params.id, user: req.user._id },
    { $set: { read: true } }
  );
  res.json({ message: 'Marked as read.' });
};

exports.markAll = async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ message: 'All notifications marked as read.' });
};
