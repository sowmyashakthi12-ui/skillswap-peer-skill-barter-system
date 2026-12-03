const SkillListing = require('../models/SkillListing');
const { broadcast } = require('../utils/broadcast');

const populate = { path: 'owner', select: 'name email avatar avatarColor location skillsOffered skillsWanted role' };

exports.list = async (req, res) => {
  const { q, category, level, type } = req.query;
  const filter = {};
  if (category && category !== 'All') filter.category = category;
  if (level && level !== 'All') filter.level = level;
  if (type && type !== 'All') filter.type = type;
  if (q) {
    filter.$or = [
      { title: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') },
      { tags: new RegExp(q, 'i') }
    ];
  }
  const listings = await SkillListing.find(filter).populate(populate).sort({ createdAt: -1 });
  res.json({ listings: listings.filter((l) => l.owner && l.owner.role !== 'admin') });
};

exports.mine = async (req, res) => {
  const listings = await SkillListing.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json({ listings });
};

exports.create = async (req, res) => {
  try {
    const { title, description, category, level, type, tags, availability } = req.body;
    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({ message: 'Title and description are required.' });
    }
    const listing = await SkillListing.create({
      owner: req.user._id,
      title: title.trim(),
      description: description.trim(),
      category: category || 'Other',
      level: level || 'Intermediate',
      type: type === 'want' ? 'want' : 'offer',
      tags: Array.isArray(tags)
        ? [...new Set(tags.map((t) => String(t).trim()).filter(Boolean))]
        : String(tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
      availability: availability || 'Flexible'
    });
    broadcast(req.io, 'listings');
    res.status(201).json({ listing });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already have a listing with this title.' });
    }
    res.status(500).json({ message: 'Could not create listing.' });
  }
};

exports.update = async (req, res) => {
  try {
    const listing = await SkillListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });
    if (String(listing.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to edit this listing.' });
    }
    const fields = ['title', 'description', 'category', 'level', 'type', 'availability'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) listing[f] = req.body[f];
    });
    if (req.body.tags !== undefined) {
      listing.tags = Array.isArray(req.body.tags)
        ? [...new Set(req.body.tags.map((t) => String(t).trim()).filter(Boolean))]
        : String(req.body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    await listing.save();
    broadcast(req.io, 'listings');
    res.json({ listing });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already have a listing with this title.' });
    }
    res.status(500).json({ message: 'Could not update listing.' });
  }
};

exports.remove = async (req, res) => {
  const listing = await SkillListing.findById(req.params.id);
  if (!listing) return res.status(404).json({ message: 'Listing not found.' });
  if (String(listing.owner) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to delete this listing.' });
  }
  await listing.deleteOne();
  broadcast(req.io, 'listings');
  res.json({ message: 'Listing deleted.' });
};
