const express = require('express');
const cors = require('cors');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const config = require('./config/config');

const authRoutes = require('./routes/auth');
const emailsRoutes = require('./routes/emails');
const sortRoutes = require('./routes/sort');

const app = express();

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: config.rateLimit?.max || 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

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
app.use(limiter);

// Session management
app.use(session({
  secret: config.sessionSecret || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true if using HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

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
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] Error:`, err.message);
  console.error('Stack:', err.stack);
  
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    timestamp
  });
});

// Start server
const server = app.listen(config.port, () => {
  console.log(`\n✓ Email Sorter Backend v1.1.0 running on http://localhost:${config.port}`);
  console.log('\nEndpoints:');
  console.log('  GET  /health           - Health check');
  console.log('  GET  /auth/login       - Start OAuth flow');
  console.log('  GET  /auth/callback    - OAuth callback');
  console.log('  GET  /auth/status      - Check auth status');
  console.log('  GET  /auth/logout      - Clear tokens');
  console.log('  GET  /emails           - Fetch emails');
  console.log('  POST /sort             - Sort emails with AI');
  console.log('  POST /sort/apply       - Apply labels to Gmail');
  console.log('\nPress Ctrl+C to stop\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\nSIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\nSIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
