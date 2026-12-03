const User = require('../models/User');
const { validateName, validatePassword } = require('../utils/validators');
const { listMatchedMembers } = require('../utils/contacts');
const { broadcast } = require('../utils/broadcast');

exports.getUsers = async (req, res) => {
  const q = (req.query.q || '').trim();
  const filter = { _id: { $ne: req.user._id }, isActive: true, role: { $ne: 'admin' } };
  if (q) {
    filter.$or = [
      { name: new RegExp(q, 'i') },
      { 'skillsOffered.name': new RegExp(q, 'i') },
      { 'skillsWanted.name': new RegExp(q, 'i') },
      { location: new RegExp(q, 'i') }
    ];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({ users: users.map((u) => u.toPublic()) });
};

exports.getContacts = async (req, res) => {
  const users = await listMatchedMembers(req.user);
  res.json({ users: users.map((u) => u.toPublic()) });
};

exports.getUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || !user.isActive || user.role === 'admin') {
    return res.status(404).json({ message: 'User not found.' });
  }
  res.json({ user: user.toPublic() });
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, bio, location, skillsOffered, skillsWanted, avatarColor } = req.body;
    const updates = {};
    if (name !== undefined) {
      const nameErr = validateName(name);
      if (nameErr) return res.status(400).json({ message: nameErr, errors: { name: nameErr } });
      updates.name = name.trim();
    }
    if (bio !== undefined) updates.bio = String(bio).slice(0, 500);
    if (location !== undefined) updates.location = String(location).slice(0, 80);
    if (avatarColor) updates.avatarColor = avatarColor;
    if (Array.isArray(skillsOffered)) updates.skillsOffered = uniqueSkills(skillsOffered);
    if (Array.isArray(skillsWanted)) updates.skillsWanted = uniqueSkills(skillsWanted);

    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found.' });
    broadcast(req.io, 'matches');
    res.json({ user: user.toPublic() });
  } catch (err) {
    console.error('updateProfile', err);
    res.status(500).json({ message: 'Could not update profile.' });
  }
};

exports.uploadPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Choose a photo to upload.' });
    }
    const avatar = `/uploads/avatars/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar },
      { new: true }
    );
    res.json({ user: user.toPublic() });
  } catch (err) {
    console.error('uploadPhoto', err);
    res.status(500).json({ message: 'Could not upload photo.' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, password, confirmPassword } = req.body;
    if (!currentPassword) {
      return res.status(400).json({ message: 'Current password is required.' });
    }
    const passErr = validatePassword(password);
    if (passErr) return res.status(400).json({ message: passErr, errors: { password: passErr } });
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    user.password = password;
    await user.save();
    res.json({ message: 'Password updated.' });
  } catch (err) {
    res.status(500).json({ message: 'Could not update password.' });
  }
};

exports.deactivate = async (req, res) => {
  req.user.isActive = false;
  await req.user.save();
  res.json({ message: 'Account deactivated.' });
};

exports.adminUsers = async (req, res) => {
  const users = await User.find({ role: { $ne: 'admin' } }).sort({ createdAt: -1 });
  res.json({ users: users.map((u) => u.toPublic()) });
};

exports.adminToggleUser = async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
  }
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  user.isActive = !user.isActive;
  await user.save();
  res.json({ user: user.toPublic() });
};

function uniqueSkills(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const name = String(item.name || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      name,
      level: ['Beginner', 'Intermediate', 'Advanced'].includes(item.level) ? item.level : 'Beginner',
      category: item.category || 'Other'
    });
  }
  return out;
}
