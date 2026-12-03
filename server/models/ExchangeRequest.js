const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'SkillListing' },
    offerSkill: { type: String, required: true, trim: true },
    wantSkill: { type: String, required: true, trim: true },
    message: { type: String, default: '', maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled'],
      default: 'pending',
      index: true
    }
  },
  { timestamps: true }
);

requestSchema.index(
  { from: 1, to: 1, offerSkill: 1, wantSkill: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

module.exports = mongoose.model('ExchangeRequest', requestSchema);
