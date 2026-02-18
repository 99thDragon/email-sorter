// Email Sorter - Background Service Worker
const API_BASE = 'http://localhost:3000';

// Listen for messages from popup and content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender)
    .then(sendResponse)
    .catch(error => sendResponse({ error: error.message }));
  return true; // Keep channel open for async response
});

// Helper to update progress
async function updateProgress(percent, step, type) {
  await chrome.storage.local.set({
    sortingInProgress: true,
    operationType: type,
    sortingProgress: { percent, step }
  });
}

// Helper to clear progress
async function clearProgress() {
  await chrome.storage.local.set({ sortingInProgress: false });
}

// Persistent Sorting Logic
async function handlePersistentSort(limit, rules) {
  try {
    await chrome.storage.local.set({
      sortingInProgress: true,
      sortingStartTime: Date.now(),
      operationType: 'sorting'
    });

    await updateProgress(10, 'Connecting to Gmail...', 'sorting');

    // Step 1: Fetch and Sort
    await updateProgress(20, 'Fetching your emails...', 'sorting');

    // Simulate slight delay for UX or real processing time if needed
    await new Promise(r => setTimeout(r, 500));

    await updateProgress(30, 'AI is analyzing...', 'sorting');

    // Perform the actual sorting via Backend API
    const result = await sortEmails(limit, rules);

    await updateProgress(90, 'Organizing results...', 'sorting');

    // Save results
    const sortedEmails = result.emails || [];
    const stats = result.stats?.byUrgency || {};

    await chrome.storage.local.set({
      sortedEmails: sortedEmails,
      sortingStats: stats,
      lastSortTime: Date.now()
    });

    // Check for auto-apply settings
    const settings = await getSettings();
    if (settings.autoApplyLabels && sortedEmails.length > 0) {
      await handlePersistentLabeling(sortedEmails, settings.autoArchive);
    } else {
      await updateProgress(100, 'Complete!', 'sorting');
      // Keep "Complete" state for a moment so popup can see it
      setTimeout(clearProgress, 2000);

      // Notify user via notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Email Sorter',
        message: `Sorted ${sortedEmails.length} emails!`
      });
    }

    return result;

  } catch (error) {
    console.error('Sort failed:', error);
    await clearProgress();
    throw error;
  }
}

// Persistent Labeling Logic
async function handlePersistentLabeling(emails, autoArchive) {
  try {
    await chrome.storage.local.set({
      sortingInProgress: true,
      sortingStartTime: Date.now(),
      operationType: 'labeling'
    });

    await updateProgress(10, 'Preparing labels...', 'labeling');
    await new Promise(r => setTimeout(r, 500));

    await updateProgress(30, 'Creating missing labels...', 'labeling');
    await new Promise(r => setTimeout(r, 500));

    await updateProgress(50, 'Applying labels to emails...', 'labeling');

    // Perform actual labeling via Backend API
    const result = await applyLabels(emails, autoArchive);

    await updateProgress(100, 'All done!', 'labeling');

    // Notify user
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Email Sorter',
      message: `Applied labels to ${result.results?.labeled || 0} emails!`
    });

    // Keep "Complete" state for a moment
    setTimeout(clearProgress, 2000);

    return result;

  } catch (error) {
    console.error('Labeling failed:', error);
    await clearProgress();
    throw error;
  }
}

// Modified Message Handler to use persistent logic
async function handleMessage(request, sender) {
  switch (request.action) {
    case 'startPersistentSort':
      handlePersistentSort(request.limit, request.rules); // Start async, don't await
      return { success: true, message: 'Sorting started' };

    case 'startPersistentLabel':
      handlePersistentLabeling(request.emails, request.autoArchive); // Start async
      return { success: true, message: 'Labeling started' };

    case 'checkAuth':
      return await checkAuthStatus();
    case 'login':
      return await initiateLogin();
    case 'logout':
      return await logout();
    case 'fetchEmails':
      return await fetchEmails(request.limit);
    // Legacy direct calls (kept for compatibility)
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
    case 'chat':
      return await chatWithAI(request.message, request.history, request.settings);
    default:
      throw new Error(`Unknown action: ${request.action}`);
  }
}

console.log('Email Sorter background service worker loaded');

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
  await chrome.tabs.create({ url: loginUrl });
  return { success: true, message: 'Login page opened' };
}

async function logout() {
  try {
    // Clear local storage
    await chrome.storage.local.remove(['sortedEmails', 'sortingStats', 'lastSortTime', 'sortingInProgress', 'operationType']);
    return await apiCall('/auth/logout');
  } catch (e) {
    // Consider logout successful locally even if API fails
    await chrome.storage.local.remove(['sortedEmails', 'sortingStats', 'lastSortTime', 'sortingInProgress', 'operationType']);
    return { success: true };
  }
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

// Chat with AI
async function chatWithAI(message, history, settings) {
  try {
    return await apiCall('/sort/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history, settings })
    });
  } catch (error) {
    return { response: "Error connecting to AI: " + error.message };
  }
}

// Settings functions
async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({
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
    }, resolve);
  });
}

async function saveSettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.sync.set(settings, () => {
      resolve({ success: true });
    });
  });
}

// Notify content script of updates
function notifyContentScript(tabId, data) {
  chrome.tabs.sendMessage(tabId, data).catch(() => {
    // Tab might not have content script loaded
  });
}

// Listen for tab updates to inject sorting results
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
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

// Keyboard shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  console.log('[Background] Keyboard shortcut:', command);

  if (command === 'sort-emails') {
    // Trigger sorting on active Gmail tab
    const tabs = await chrome.tabs.query({ active: true, url: 'https://mail.google.com/*' });
    if (tabs.length > 0) {
      const settings = await getSettings();
      try {
        const result = await sortEmails(settings.emailLimit, {
          vipSenders: settings.vipSenders || [],
          blockedSenders: settings.blockedSenders || [],
          criticalKeywords: settings.criticalKeywords || [],
          lowKeywords: settings.lowKeywords || []
        });

        // Notify content script
        notifyContentScript(tabs[0].id, {
          action: 'sortingComplete',
          emails: result.emails
        });

        // Show notification
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon48.png',
          title: 'Email Sorter',
          message: `Sorted ${result.emails?.length || 0} emails!`
        });
      } catch (error) {
        console.error('[Background] Sort error:', error);
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon48.png',
          title: 'Email Sorter Error',
          message: error.message
        });
      }
    }
  } else if (command === 'open-settings') {
    // Open settings page
    chrome.runtime.openOptionsPage();
  }
});

console.log('Email Sorter background service worker loaded');
