const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Import routes
const authRoutes = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');

// Middleware - UPDATED CORS
/*app.use(cors({
  origin: '*', // Allow all origins for now
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));*/

app.use(cors({
  origin: ['https://attendify.loca.lt', 'exp://gorgq8q-anonymous-8081.exp.direct'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/attendify')
    .then(() => console.log('✅ MongoDB connected successfully'))
    .catch(err => console.log('✗ MongoDB connection error:', err));

// Import User model
const User = require('./models/User');


app.get('/network-test', (req, res) => {
  console.log('📱 Network test request received from:', req.ip);
  res.json({ 
    message: 'Network test successful',
    clientIP: req.ip,
    timestamp: new Date().toISOString()
  });
});

// Test route
app.get('/', (req, res) => {
    res.json({
    message: '🔄 Attendify Backend Server is running!',
    version: '1.0.0',
    timestamp: new Date().toISOString()
    });
});

// Test user creation route
app.get('/test-user', async (req, res) => {
  try {
    const testUser = new User({
      name: 'Test Teacher',
      email: 'teacher@test.com',
      password: 'hashed_password_later',
      role: 'teacher',
      department: 'Computer Science'
    });
    
    await testUser.save();
    res.json({ message: '✅ Test user created!', user: testUser });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server - UPDATED BINDING
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Attendify server running on port ${PORT}`);
    console.log(`🌐 Accessible at: http://localhost:${PORT} and http://10.110.222.127:${PORT}`);
});