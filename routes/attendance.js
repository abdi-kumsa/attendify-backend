const express = require('express');
const AttendanceSession = require('../models/AttendanceSession');
const { protect, requireTeacher, requireStudent } = require('../middleware/auth');

const router = express.Router();

// Create new attendance session (Teachers only)
router.post('/session', protect, requireTeacher, async (req, res) => {
  try {
    const { classTitle, durationMinutes = 5 } = req.body;

    const expiresAt = new Date(Date.now() + durationMinutes * 60000);

    const session = await AttendanceSession.create({
      teacher: req.user._id, // Use authenticated user
      classTitle,
      expiresAt
    });

    res.status(201).json({
      message: 'Attendance session created',
      session: {
        sessionId: session.sessionId,
        qrCode: session.qrCode,
        expiresAt: session.expiresAt,
        classTitle: session.classTitle
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Scan QR code and record attendance (Students only)
router.post('/scan', protect, requireStudent, async (req, res) => {
  try {
    const { qrData } = req.body;

    // Parse QR code data
    const qrInfo = JSON.parse(qrData);
    const { sessionId } = qrInfo;

    // Find active session
    const session = await AttendanceSession.findOne({
      sessionId,
      isActive: true,
      expiresAt: { $gt: new Date() }
    });

    if (!session) {
      return res.status(400).json({ error: 'Invalid or expired QR code' });
    }

    // Check if student already scanned
    const alreadyScanned = session.attendees.some(
      attendee => attendee.student.toString() === req.user._id.toString()
    );

    if (alreadyScanned) {
      return res.status(400).json({ error: 'Attendance already recorded' });
    }

    // Record attendance
    session.attendees.push({ student: req.user._id });
    await session.save();

    res.json({
      message: 'Attendance recorded successfully',
      classTitle: session.classTitle,
      scannedAt: new Date()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get session details (Protected)
router.get('/session/:sessionId', protect, async (req, res) => {
  try {
    const session = await AttendanceSession.findOne({
      sessionId: req.params.sessionId
    }).populate('teacher', 'name email').populate('attendees.student', 'name studentId');

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Only allow teacher who created session or admin to view details
    if (session.teacher._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to view this session' });
    }

    res.json({ session });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// End session manually (Teacher only)
router.patch('/session/:sessionId/end', protect, requireTeacher, async (req, res) => {
  try {
    const session = await AttendanceSession.findOne({
      sessionId: req.params.sessionId,
      teacher: req.user._id
    });

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    session.isActive = false;
    await session.save();

    res.json({ message: 'Session ended successfully', session });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;