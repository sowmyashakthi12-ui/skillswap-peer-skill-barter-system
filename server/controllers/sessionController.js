const Session = require('../models/Session');
const { notify } = require('../utils/notify');
const { canContact } = require('../utils/contacts');
const { broadcast } = require('../utils/broadcast');

const populate = [
  { path: 'host', select: 'name email avatar avatarColor role' },
  { path: 'participant', select: 'name email avatar avatarColor role' }
];

exports.list = async (req, res) => {
  const sessions = await Session.find({
    $or: [{ host: req.user._id }, { participant: req.user._id }]
  })
    .populate(populate)
    .sort({ scheduledAt: 1 });
  res.json({ sessions });
};

exports.create = async (req, res) => {
  try {
    const { participant, title, skill, scheduledAt, durationMins, notes } = req.body;
    if (!participant || !title?.trim() || !skill?.trim() || !scheduledAt) {
      return res.status(400).json({ message: 'Participant, title, skill and date are required.' });
    }
    if (String(participant) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot schedule a session with yourself.' });
    }
    if (!(await canContact(req.user, participant))) {
      return res.status(403).json({ message: 'You can only schedule sessions with matched members.' });
    }
    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime())) {
      return res.status(400).json({ message: 'Invalid session date.' });
    }
    const duplicate = await Session.findOne({
      host: req.user._id,
      participant,
      scheduledAt: when,
      status: 'scheduled'
    });
    if (duplicate) {
      return res.status(409).json({ message: 'A session is already scheduled at this time with this person.' });
    }
    const session = await Session.create({
      host: req.user._id,
      participant,
      title: title.trim(),
      skill: skill.trim(),
      scheduledAt: when,
      durationMins: durationMins || 60,
      notes: notes || ''
    });
    await session.populate(populate);
    await notify(req.io, {
      userId: participant,
      type: 'session',
      title: 'New learning session',
      body: `${req.user.name} scheduled "${session.title}" on ${when.toLocaleString()}.`,
      link: '/app/sessions'
    });
    req.io?.to(`user:${participant}`).emit('session:new', session);
    broadcast(req.io, 'sessions');
    res.status(201).json({ session });
  } catch (err) {
    res.status(500).json({ message: 'Could not create session.' });
  }
};

exports.update = async (req, res) => {
  const session = await Session.findById(req.params.id);
  if (!session) return res.status(404).json({ message: 'Session not found.' });
  const involved = [String(session.host), String(session.participant)].includes(String(req.user._id));
  if (!involved && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized.' });
  }
  const { title, skill, scheduledAt, durationMins, notes, status } = req.body;
  if (title) session.title = title.trim();
  if (skill) session.skill = skill.trim();
  if (scheduledAt) session.scheduledAt = new Date(scheduledAt);
  if (durationMins) session.durationMins = durationMins;
  if (notes !== undefined) session.notes = notes;
  if (status && ['scheduled', 'completed', 'cancelled'].includes(status)) session.status = status;
  await session.save();
  await session.populate(populate);
  const other = String(session.host) === String(req.user._id) ? session.participant : session.host;
  await notify(req.io, {
    userId: other._id || other,
    type: 'session',
    title: 'Session updated',
    body: `${req.user.name} updated "${session.title}".`,
    link: '/app/sessions'
  });
  broadcast(req.io, 'sessions');
  res.json({ session });
};
