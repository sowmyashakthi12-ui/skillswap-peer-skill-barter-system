const User = require('../models/User');
const { skillOverlap } = require('../utils/contacts');

function scoreMatch(me, other) {
  const { theyTeachMe, iTeachThem } = skillOverlap(me, other);
  const denom = Math.max((me.skillsWanted || []).length + (other.skillsWanted || []).length, 1);
  const score = Math.round(((theyTeachMe.length + iTeachThem.length) / denom) * 100);
  return {
    score,
    theyTeachMe,
    iTeachThem,
    reason:
      theyTeachMe.length && iTeachThem.length
        ? `They can teach ${theyTeachMe.join(', ')} and want ${iTeachThem.join(', ')}.`
        : theyTeachMe.length
          ? `They offer ${theyTeachMe.join(', ')}, which you want to learn.`
          : iTeachThem.length
            ? `They want ${iTeachThem.join(', ')}, which you can teach.`
            : 'Partial overlap in skill interests.'
  };
}

exports.getMatches = async (req, res) => {
  const me = req.user;
  if (!me.skillsOffered.length && !me.skillsWanted.length) {
    return res.json({ matches: [], message: 'Add skills you offer and want to generate matches.' });
  }
  const others = await User.find({
    _id: { $ne: me._id },
    isActive: true,
    role: { $ne: 'admin' }
  });
  const matches = others
    .map((other) => {
      const result = scoreMatch(me, other);
      return { user: other.toPublic(), ...result };
    })
    .filter((m) => m.theyTeachMe.length || m.iTeachThem.length)
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);
  res.json({ matches });
};
