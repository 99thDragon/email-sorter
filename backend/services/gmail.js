const { google } = require('googleapis');
const config = require('../config/config');

// In-memory token storage (in production, use secure storage)
let tokens = null;

// Create OAuth2 client
function createOAuth2Client() {
  return new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
}

// Get authorization URL
function getAuthUrl() {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: config.google.scopes,
    prompt: 'consent'
  });
}

// Exchange code for tokens
async function getTokensFromCode(code) {
  const oauth2Client = createOAuth2Client();
  const { tokens: newTokens } = await oauth2Client.getToken(code);
  tokens = newTokens;
  return tokens;
}

// Get authenticated client
function getAuthenticatedClient() {
  if (!tokens) {
    throw new Error('Not authenticated. Please login first.');
  }
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials(tokens);

  // Handle token refresh
  oauth2Client.on('tokens', (newTokens) => {
    if (newTokens.refresh_token) {
      tokens.refresh_token = newTokens.refresh_token;
    }
    tokens.access_token = newTokens.access_token;
    tokens.expiry_date = newTokens.expiry_date;
  });

  return oauth2Client;
}

// Check if authenticated
function isAuthenticated() {
  return tokens !== null;
}

// Clear tokens (logout)
function clearTokens() {
  tokens = null;
}

// Fetch emails from inbox
async function fetchEmails(maxResults = 50) {
  const auth = getAuthenticatedClient();
  const gmail = google.gmail({ version: 'v1', auth });

  // Get list of messages
  const listResponse = await gmail.users.messages.list({
    userId: 'me',
    maxResults,
    labelIds: ['INBOX']
  });

  const messages = listResponse.data.messages || [];

  // Fetch details for each message
  const emails = await Promise.all(
    messages.map(async (msg) => {
      const detail = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id,
        format: 'metadata',
        metadataHeaders: ['From', 'Subject', 'Date']
      });

      const headers = detail.data.payload.headers;
      const getHeader = (name) => headers.find(h => h.name === name)?.value || '';

      return {
        id: msg.id,
        threadId: msg.threadId,
        from: getHeader('From'),
        subject: getHeader('Subject'),
        date: getHeader('Date'),
        snippet: detail.data.snippet,
        labelIds: detail.data.labelIds || []
      };
    })
  );

  return emails;
}

// Create or get label ID
async function getOrCreateLabel(labelName, color) {
  const auth = getAuthenticatedClient();
  const gmail = google.gmail({ version: 'v1', auth });

  // Check if label exists
  const labelsResponse = await gmail.users.labels.list({ userId: 'me' });
  const existingLabel = labelsResponse.data.labels.find(
    l => l.name === labelName
  );

  if (existingLabel) {
    return existingLabel.id;
  }

  // Create new label - using Gmail's allowed color palette
  // See: https://developers.google.com/gmail/api/reference/rest/v1/users.labels
  const colorMap = {
    critical: { backgroundColor: '#cc3a21', textColor: '#ffffff' },  // Dark red
    high: { backgroundColor: '#cc3a21', textColor: '#ffffff' },      // Red (closest to #c5221f)
    medium: { backgroundColor: '#fbe983', textColor: '#000000' },    // Yellow (closest to #fbbc04)
    low: { backgroundColor: '#16a766', textColor: '#ffffff' }        // Green (closest to #34a853)
  };

  const newLabel = await gmail.users.labels.create({
    userId: 'me',
    requestBody: {
      name: labelName,
      labelListVisibility: 'labelShow',
      messageListVisibility: 'show',
      color: colorMap[color] || colorMap.medium
    }
  });

  return newLabel.data.id;
}

// Apply label to message (removes old urgency labels first)
async function applyLabel(messageId, labelId, currentLabelIds = []) {
  const auth = getAuthenticatedClient();
  const gmail = google.gmail({ version: 'v1', auth });

  // Get all existing labels to find EmailSorter labels
  const labelsResponse = await gmail.users.labels.list({ userId: 'me' });
  const allLabels = labelsResponse.data.labels || [];

  // Find all EmailSorter urgency labels
  const urgencyLabelIds = allLabels
    .filter(label => label.name.startsWith('EmailSorter/'))
    .map(label => label.id);

  // Find which urgency labels this email currently has
  const existingUrgencyLabels = currentLabelIds.filter(id =>
    urgencyLabelIds.includes(id)
  );

  // 1. Filter out the target label from removal list
  // We don't want to remove the label we are trying to add!
  const labelsToRemove = existingUrgencyLabels.filter(id => id !== labelId);

  // 2. Check if we actually need to add the target label
  const alreadyHasTarget = currentLabelIds.includes(labelId);

  // 3. Optimization: If already has target and no bad labels to remove -> DONE
  if (alreadyHasTarget && labelsToRemove.length === 0) {
    return; // Already correct! Fast exit.
  }

  // 4. Construct request
  const modifications = {};

  if (!alreadyHasTarget) {
    modifications.addLabelIds = [labelId];
  }

  if (labelsToRemove.length > 0) {
    modifications.removeLabelIds = labelsToRemove;
  }

  if (Object.keys(modifications).length > 0) {
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: modifications
    });
  }
}

// Move message to folder (archive or trash)
async function moveMessage(messageId, action) {
  const auth = getAuthenticatedClient();
  const gmail = google.gmail({ version: 'v1', auth });

  const modifications = {};

  if (action === 'archive') {
    modifications.removeLabelIds = ['INBOX'];
  } else if (action === 'trash') {
    await gmail.users.messages.trash({ userId: 'me', id: messageId });
    return;
  }

  if (Object.keys(modifications).length > 0) {
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: modifications
    });
  }
}

module.exports = {
  getAuthUrl,
  getTokensFromCode,
  isAuthenticated,
  clearTokens,
  fetchEmails,
  getOrCreateLabel,
  applyLabel,
  moveMessage
};
