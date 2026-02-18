const express = require('express');
const router = express.Router();
const gmailService = require('../services/gmail');
const ollamaService = require('../services/ollama');
const sorterService = require('../services/sorter');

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

// GET /sort/status - Check Ollama status
router.get('/status', async (req, res) => {
  const status = await ollamaService.checkOllamaStatus();
  res.json(status);
});

// GET /sort/ai-status - Check Ollama status
router.get('/ai-status', async (req, res) => {
  const ollamaStatus = await ollamaService.checkOllamaStatus().catch(() => ({ running: false }));

  res.json({
    openrouter: false,
    ollama: ollamaStatus.running || false,
    current: sorterService.getAIStatus()
  });
});

// POST /sort/chat - Chat with AI about settings
router.post('/chat', async (req, res, next) => {
  try {
    const { message, history, settings } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message required' });
    }

    const response = await ollamaService.chat(message, settings || {}, history || []);
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// POST /sort - Sort emails using AI
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { limit = 50, rules = {} } = req.body;

    // Fetch emails
    console.log(`Fetching ${limit} emails...`);
    const emails = await gmailService.fetchEmails(limit);

    if (emails.length === 0) {
      return res.json({
        success: true,
        message: 'No emails to sort',
        emails: [],
        stats: { total: 0, byUrgency: {} }
      });
    }

    // Sort emails with AI
    console.log(`Sorting ${emails.length} emails with AI...`);
    const sortedEmails = await sorterService.sortEmails(emails, rules);

    // Get statistics
    const stats = sorterService.getSortingStats(sortedEmails);

    res.json({
      success: true,
      message: `Sorted ${sortedEmails.length} emails`,
      emails: sortedEmails,
      stats
    });
  } catch (error) {
    next(error);
  }
});

// POST /sort/apply - Apply labels to Gmail
router.post('/apply', requireAuth, async (req, res, next) => {
  try {
    const { emails, autoArchive = false } = req.body;

    if (!emails || !Array.isArray(emails)) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'emails array is required'
      });
    }

    console.log(`Applying labels to ${emails.length} emails...`);
    const results = await sorterService.applyLabelsToGmail(emails, { autoArchive });

    res.json({
      success: true,
      message: `Labeled ${results.labeled} emails, archived ${results.archived}`,
      results
    });
  } catch (error) {
    next(error);
  }
});

// POST /sort/single - Classify a single email (for testing)
router.post('/single', async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'email object is required'
      });
    }

    const classification = await ollamaService.classifyEmail(email);
    res.json({
      success: true,
      email,
      classification
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
