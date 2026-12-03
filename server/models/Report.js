const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reported: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
    reason: { type: String, required: true, trim: true },
    details: { type: String, default: '', maxlength: 800 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
