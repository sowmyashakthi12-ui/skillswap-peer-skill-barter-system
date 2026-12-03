const SkillListing = require('../models/SkillListing');
const ExchangeRequest = require('../models/ExchangeRequest');
const Session = require('../models/Session');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

exports.overview = async (req, res) => {
  const uid = req.user._id;
  const [
    listings,
    incomingPending,
    outgoingPending,
    accepted,
    acceptedCount,
    upcomingSessions,
    unreadMessages,
    unreadNotifications
  ] = await Promise.all([
    SkillListing.countDocuments({ owner: uid }),
    ExchangeRequest.countDocuments({ to: uid, status: 'pending' }),
    ExchangeRequest.countDocuments({ from: uid, status: 'pending' }),
    ExchangeRequest.find({
      $or: [{ from: uid }, { to: uid }],
      status: 'accepted'
    })
      .populate('from', 'name avatarColor')
      .populate('to', 'name avatarColor')
      .sort({ updatedAt: -1 })
      .limit(6),
    ExchangeRequest.countDocuments({
      $or: [{ from: uid }, { to: uid }],
      status: 'accepted'
    }),
    Session.find({
      $or: [{ host: uid }, { participant: uid }],
      status: 'scheduled',
      scheduledAt: { $gte: new Date() }
    })
      .populate('host', 'name avatarColor')
      .populate('participant', 'name avatarColor')
      .sort({ scheduledAt: 1 })
      .limit(5),
    Message.countDocuments({ receiver: uid, read: false }),
    Notification.countDocuments({ user: uid, read: false })
  ]);

  res.json({
    stats: {
      listings,
      incomingPending,
      outgoingPending,
      activeExchanges: acceptedCount,
      unreadMessages,
      unreadNotifications
    },
    activeExchanges: accepted,
    upcomingSessions
  });
};
