const mongoose = require('mongoose');
const QRCode = require('qrcode');

const attendanceSessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    unique: true
    // REMOVED: required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  classTitle: {
    type: String,
    required: true
  },
  qrCode: {
    type: String
    // REMOVED: required: true
  },
  qrCodeText: {
    type: String
    // REMOVED: required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  attendees: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    scannedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});
// Generate session ID and QR code before saving
attendanceSessionSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      // Generate unique session ID
      this.sessionId = `SESS${Date.now()}${Math.random().toString(36).substr(2, 5)}`;
      
      // Generate QR code data
      this.qrCodeText = JSON.stringify({
        sessionId: this.sessionId,
        teacherId: this.teacher.toString(),
        classTitle: this.classTitle,
        expiresAt: this.expiresAt.toISOString()
      });
      
      // Generate QR code image
      this.qrCode = await QRCode.toDataURL(this.qrCodeText);
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);