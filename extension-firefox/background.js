// Email Sorter - Firefox Background Script
const API_BASE = 'http://localhost:3000';

// Use browser API (Firefox native) with chrome fallback
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

// Listen for messages from popup and content script
browserAPI.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender)
    .then(sendResponse)
    .catch(error => sendResponse({ error: error.message }));
  return true; // Keep channel open for async response
});

async function handleMessage(request, sender) {
  switch (request.action) {
    case 'checkAuth':
      return await checkAuthStatus();

    case 'login':
      return await initiateLogin();

    case 'logout':
      return await logout();

    case 'fetchEmails':
      return await fetchEmails(request.limit);

    case 'sortEmails':
      return await sortEmails(request.limit, request.rules);

    case 'applyLabels':
      return await applyLabels(request.emails, request.autoArchive);

    case 'checkOllama':
      return await checkOllamaStatus();

    case 'checkAI':
      return await checkAIStatus();

    case 'getSettings':
      return await getSettings();

    case 'saveSettings':
      return await saveSettings(request.settings);

    default:
      throw new Error(`Unknown action: ${request.action}`);
  }
}

// API Helper
async function apiCall(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || 'API request failed');
  }

  return response.json();
}

// Auth functions
async function checkAuthStatus() {
  try {
    return await apiCall('/auth/status');
  } catch (error) {
    return { authenticated: false, error: error.message };
  }
}

async function initiateLogin() {
  // Open login page in new tab
  const loginUrl = `${API_BASE}/auth/login`;
  await browserAPI.tabs.create({ url: loginUrl });
  return { success: true, message: 'Login page opened' };
}

async function logout() {
  return await apiCall('/auth/logout');
}

// Email functions
async function fetchEmails(limit = 50) {
  return await apiCall(`/emails?limit=${limit}`);
}

async function sortEmails(limit = 50, rules = {}) {
  return await apiCall('/sort', {
    method: 'POST',
    body: JSON.stringify({ limit, rules })
  });
}

async function applyLabels(emails, autoArchive = false) {
  return await apiCall('/sort/apply', {
    method: 'POST',
    body: JSON.stringify({ emails, autoArchive })
  });
}

// Ollama status
async function checkOllamaStatus() {
  try {
    return await apiCall('/sort/status');
  } catch (error) {
    return { running: false, error: error.message };
  }
}

// Check AI status (OpenRouter + Ollama)
async function checkAIStatus() {
  try {
    return await apiCall('/sort/ai-status');
  } catch (error) {
    return { openrouter: false, ollama: false, error: error.message };
  }
}

// Settings functions
async function getSettings() {
  return browserAPI.storage.sync.get({
    // Default settings
    autoSort: false,
    autoArchive: false,
    autoApplyLabels: true, // Apply labels automatically after sorting
    emailLimit: 50,
    sortInterval: 15, // minutes
    vipSenders: [],
    blockedSenders: [],
    criticalKeywords: ['urgent', 'asap', 'emergency', 'deadline'],
    lowKeywords: ['newsletter', 'unsubscribe', 'automated'],
    colors: {
      critical: '#ef4444',
      high: '#f97316',
      medium: '#eab308',
      low: '#22c55e',
      archive: '#9ca3af'
    }
  });
}

async function saveSettings(settings) {
  await browserAPI.storage.sync.set(settings);
  return { success: true };
}

// Notify content script of updates
function notifyContentScript(tabId, data) {
  browserAPI.tabs.sendMessage(tabId, data).catch(() => {
    // Tab might not have content script loaded
  });
}

// Listen for tab updates to inject sorting results
browserAPI.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.includes('mail.google.com')) {
    // Gmail tab loaded, could trigger auto-sort here if enabled
    getSettings().then(settings => {
      if (settings.autoSort) {
        // Auto-sort is enabled
        notifyContentScript(tabId, { action: 'autoSortEnabled' });
      }
    });
  }
});

console.log('Email Sorter Firefox background script loaded');
