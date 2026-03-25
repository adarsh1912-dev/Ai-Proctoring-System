const express = require('express');
const Violation = require('../models/Violation');
const router = express.Router();

// @route   POST /api/violations
// @desc    Log a new violation and broadcast via Socket.io
router.post('/', async (req, res) => {
  try {
    const { userId, type, screenshotUrl } = req.body;

    // Create the violation record in DB
    const newViolation = new Violation({
      userId,
      type,
      screenshotUrl
    });

    const savedViolation = await newViolation.save();

    // Broadcast the violation to the proctor dashboard via socket.io
    const io = req.app.get('socketio');
    if (io) {
      io.emit('VIOLATION_DETECTED', savedViolation);
    }

    res.status(201).json(savedViolation);
  } catch (error) {
    console.error('Error saving violation:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/violations
// @desc    Get all violations
router.get('/', async (req, res) => {
  try {
    const violations = await Violation.find().sort({ timestamp: -1 });
    res.json(violations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
