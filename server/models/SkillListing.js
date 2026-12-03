const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Technology', 'Languages', 'Design', 'Music', 'Business', 'Cooking', 'Fitness', 'Other'],
      default: 'Other'
    },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate'
    },
    type: { type: String, enum: ['offer', 'want'], default: 'offer' },
    tags: [{ type: String, trim: true }],
    availability: { type: String, default: 'Flexible' }
  },
  { timestamps: true }
);

listingSchema.index({ owner: 1, title: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('SkillListing', listingSchema);
