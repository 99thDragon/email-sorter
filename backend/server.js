const express = require('express');
const cors = require('cors');
const config = require('./config/config');

const authRoutes = require('./routes/auth');
const emailsRoutes = require('./routes/emails');
const sortRoutes = require('./routes/sort');

const app = express();

// Middleware
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    // Allow Chrome extensions, Firefox extensions, and localhost
    if (origin.startsWith('chrome-extension://') ||
        origin.startsWith('moz-extension://') ||
        origin.includes('localhost')) {
      return callback(null, true);
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/auth', authRoutes);
app.use('/emails', emailsRoutes);
app.use('/sort', sortRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// Start server
app.listen(config.port, () => {
  console.log(`Email Sorter Backend running on http://localhost:${config.port}`);
  console.log('Endpoints:');
  console.log('  GET  /health           - Health check');
  console.log('  GET  /auth/login       - Start OAuth flow');
  console.log('  GET  /auth/callback    - OAuth callback');
  console.log('  GET  /auth/status      - Check auth status');
  console.log('  GET  /auth/logout      - Clear tokens');
  console.log('  GET  /emails           - Fetch emails');
  console.log('  POST /sort             - Sort emails with AI');
  console.log('  POST /sort/apply       - Apply labels to Gmail');
});
