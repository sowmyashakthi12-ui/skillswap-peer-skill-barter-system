const User = require('../models/User');
const ExchangeRequest = require('../models/ExchangeRequest');

function skillOverlap(me, other) {
  const myOffer = new Set((me.skillsOffered || []).map((s) => s.name.toLowerCase()));
  const myWant = new Set((me.skillsWanted || []).map((s) => s.name.toLowerCase()));
  const theirOffer = new Set((other.skillsOffered || []).map((s) => s.name.toLowerCase()));
  const theirWant = new Set((other.skillsWanted || []).map((s) => s.name.toLowerCase()));
  const theyTeachMe = [...myWant].filter((s) => theirOffer.has(s));
  const iTeachThem = [...theirWant].filter((s) => myOffer.has(s));
  return { theyTeachMe, iTeachThem, matched: theyTeachMe.length > 0 || iTeachThem.length > 0 };
}

async function listMatchedMembers(me) {
  const others = await User.find({
    _id: { $ne: me._id },
    isActive: true,
    role: { $ne: 'admin' }
  });
  const accepted = await ExchangeRequest.find({
    status: 'accepted',
    $or: [{ from: me._id }, { to: me._id }]
  });
  const acceptedIds = new Set(
    accepted.map((r) => (String(r.from) === String(me._id) ? String(r.to) : String(r.from)))
  );
  return others.filter((other) => acceptedIds.has(String(other._id)) || skillOverlap(me, other).matched);
}

async function canContact(me, otherId) {
  if (!otherId || String(otherId) === String(me._id)) return false;
  const other = await User.findById(otherId);
  if (!other || !other.isActive || other.role === 'admin') return false;
  const accepted = await ExchangeRequest.findOne({
    status: 'accepted',
    $or: [
      { from: me._id, to: other._id },
      { from: other._id, to: me._id }
    ]
  });
  if (accepted) return true;
  return skillOverlap(me, other).matched;
}

module.exports = { skillOverlap, listMatchedMembers, canContact };
