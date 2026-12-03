const Report = require('../models/Report');
const Session = require('../models/Session');
const { canContact } = require('../utils/contacts');
const { notify } = require('../utils/notify');

exports.create = async (req, res) => {
  try {
    const { sessionId, reason, details } = req.body;
    if (!reason?.trim()) return res.status(400).json({ message: 'Choose a report reason.' });
    if (!sessionId) return res.status(400).json({ message: 'Session is required.' });
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    const ids = [String(session.host), String(session.participant)];
    if (!ids.includes(String(req.user._id))) {
      return res.status(403).json({ message: 'You can only report from your own session.' });
    }
    const otherId = ids.find((id) => id !== String(req.user._id));
    if (!(await canContact(req.user, otherId))) {
      return res.status(403).json({ message: 'You can only report a matched session partner.' });
    }
    const report = await Report.create({
      reporter: req.user._id,
      reported: otherId,
      session: session._id,
      reason: reason.trim(),
      details: (details || '').slice(0, 800)
    });
    await notify(req.io, {
      userId: otherId,
      type: 'system',
      title: 'A session report was filed',
      body: 'A participant reported an issue during a learning session.',
      link: '/app/sessions'
    });
    res.status(201).json({ report: { id: report._id }, message: 'Report submitted. Thank you.' });
  } catch (err) {
    res.status(500).json({ message: 'Could not submit report.' });
  }
};

exports.adminList = async (req, res) => {
  const reports = await Report.find()
    .populate('reporter', 'name email')
    .populate('reported', 'name email')
    .populate('session', 'title skill scheduledAt')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ reports });
};
