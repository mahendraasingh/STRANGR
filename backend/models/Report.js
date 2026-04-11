const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // allowing anonymous reporting if needed
  },
  reportedId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  reportedAnonId: {
    type: String, // could be socket id or temporary identity
  },
  reason: {
    type: String,
    enum: ['inappropriate', 'spam', 'harassment', 'other'],
    default: 'inappropriate'
  },
  details: {
    type: String
  }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
