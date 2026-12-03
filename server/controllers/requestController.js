const ExchangeRequest = require('../models/ExchangeRequest');
const User = require('../models/User');
const { notify } = require('../utils/notify');
const { broadcast } = require('../utils/broadcast');

const populate = [
  { path: 'from', select: 'name email avatarColor' },
  { path: 'to', select: 'name email avatarColor' },
  { path: 'listing', select: 'title category type' }
];

exports.list = async (req, res) => {
  const requests = await ExchangeRequest.find({
    $or: [{ from: req.user._id }, { to: req.user._id }]
  })
    .populate(populate)
    .sort({ createdAt: -1 });
  res.json({ requests });
};

exports.create = async (req, res) => {
  try {
    const { to, listing, offerSkill, wantSkill, message } = req.body;
    if (!to || !offerSkill?.trim() || !wantSkill?.trim()) {
      return res.status(400).json({ message: 'Recipient and both skills are required.' });
    }
    if (String(to) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot send a request to yourself.' });
    }
    const recipient = await User.findById(to);
    if (!recipient || !recipient.isActive || recipient.role === 'admin') {
      return res.status(400).json({ message: 'You can only send requests to active members.' });
    }
    const existing = await ExchangeRequest.findOne({
      from: req.user._id,
      to,
      offerSkill: offerSkill.trim(),
      wantSkill: wantSkill.trim(),
      status: 'pending'
    });
    if (existing) {
      return res.status(409).json({ message: 'A pending request already exists for this exchange.' });
    }
    const request = await ExchangeRequest.create({
      from: req.user._id,
      to,
      listing: listing || undefined,
      offerSkill: offerSkill.trim(),
      wantSkill: wantSkill.trim(),
      message: (message || '').slice(0, 500)
    });
    await request.populate(populate);
    await notify(req.io, {
      userId: to,
      type: 'request',
      title: 'New exchange request',
      body: `${req.user.name} wants to swap ${offerSkill} for ${wantSkill}.`,
      link: '/app/requests'
    });
    req.io?.to(`user:${to}`).emit('request:new', request);
    broadcast(req.io, 'requests');
    res.status(201).json({ request });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'A pending request already exists for this exchange.' });
    }
    res.status(500).json({ message: 'Could not send request.' });
  }
};

exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status.' });
  }
  const request = await ExchangeRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found.' });

  if (status === 'cancelled') {
    if (String(request.from) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the sender can cancel this request.' });
    }
  } else if (String(request.to) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Only the recipient can accept or reject this request.' });
  }
  if (request.status !== 'pending') {
    return res.status(400).json({ message: 'This request is no longer pending.' });
  }

  request.status = status;
  await request.save();
  await request.populate(populate);

  const other = String(req.user._id) === String(request.from) ? request.to._id : request.from._id;
  await notify(req.io, {
    userId: other,
    type: 'request',
    title: `Request ${status}`,
    body: `${req.user.name} ${status} the ${request.offerSkill} ↔ ${request.wantSkill} exchange.`,
    link: '/app/requests'
  });
  req.io?.to(`user:${other}`).emit('request:updated', request);
  broadcast(req.io, 'requests');
  broadcast(req.io, 'matches');
  res.json({ request });
};
