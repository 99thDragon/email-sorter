const express = require('express');
const router = express.Router();
const gmailService = require('../services/gmail');

// Middleware to check authentication
function requireAuth(req, res, next) {
  if (!gmailService.isAuthenticated()) {
    return res.status(401).json({
      error: 'Not authenticated',
      message: 'Please login first at /auth/login'
    });
  }
  next();
}

// GET /emails - Fetch emails from inbox
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const maxResults = parseInt(req.query.limit) || 50;
    const emails = await gmailService.fetchEmails(maxResults);

    res.json({
      success: true,
      count: emails.length,
      emails
    });
  } catch (error) {
    next(error);
  }
});

// GET /emails/:id - Get single email details
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const emails = await gmailService.fetchEmails(100);
    const email = emails.find(e => e.id === req.params.id);

    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    res.json({ success: true, email });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
