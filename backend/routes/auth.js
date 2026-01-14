const express = require('express');
const router = express.Router();
const gmailService = require('../services/gmail');

// GET /auth/login - Start OAuth flow
router.get('/login', (req, res) => {
  try {
    const authUrl = gmailService.getAuthUrl();
    res.redirect(authUrl);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate auth URL: ' + error.message });
  }
});

// GET /auth/callback - OAuth callback
router.get('/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error) {
    return res.status(400).send(`
      <html>
        <body style="font-family: system-ui; padding: 40px; text-align: center;">
          <h1>Authentication Failed</h1>
          <p>Error: ${error}</p>
          <p>You can close this window.</p>
        </body>
      </html>
    `);
  }

  if (!code) {
    return res.status(400).send(`
      <html>
        <body style="font-family: system-ui; padding: 40px; text-align: center;">
          <h1>Authentication Failed</h1>
          <p>No authorization code received.</p>
          <p>You can close this window.</p>
        </body>
      </html>
    `);
  }

  try {
    await gmailService.getTokensFromCode(code);
    res.send(`
      <html>
        <body style="font-family: system-ui; padding: 40px; text-align: center;">
          <h1 style="color: #22c55e;">Authentication Successful!</h1>
          <p>You can now close this window and return to the extension.</p>
          <script>
            // Notify extension that auth is complete
            if (window.opener) {
              window.opener.postMessage({ type: 'AUTH_SUCCESS' }, '*');
            }
            setTimeout(() => window.close(), 2000);
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send(`
      <html>
        <body style="font-family: system-ui; padding: 40px; text-align: center;">
          <h1>Authentication Failed</h1>
          <p>Error: ${error.message}</p>
          <p>You can close this window and try again.</p>
        </body>
      </html>
    `);
  }
});

// GET /auth/status - Check authentication status
router.get('/status', (req, res) => {
  const authenticated = gmailService.isAuthenticated();
  res.json({
    authenticated,
    message: authenticated ? 'Connected to Gmail' : 'Not authenticated'
  });
});

// GET /auth/logout - Clear tokens
router.get('/logout', (req, res) => {
  gmailService.clearTokens();
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
