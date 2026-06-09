const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true },
  upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  downvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isAccepted: { type: Boolean, default: false },
}, { timestamps: true });

const questionSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
    maxlength: 300,
  },
  body: {
    type: String,
    required: true,
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
  }],
  answers: [answerSchema],
  upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  downvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  acceptedAnswer: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
  reported: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: String,
    reportedAt: { type: Date, default: Date.now },
  }],
  isHidden: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

questionSchema.index({ title: 'text', body: 'text', tags: 'text' });
questionSchema.index({ createdAt: -1 });
questionSchema.index({ tags: 1 });

module.exports = mongoose.model('Question', questionSchema);
