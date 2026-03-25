const mongoose = require('mongoose');

const violationSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['Gaze', 'Head Pose', 'Cell Phone', 'Multiple Persons'],
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  screenshotUrl: {
    type: String, // Can store base64 image data URL
  },
});

module.exports = mongoose.model('Violation', violationSchema);
