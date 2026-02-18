// Email Sorter Popup Script - Staged UI Version
let sortedEmails = [];
let settings = {};
let messageInterval = null;

// Cute dog-themed loading messages
const LOADING_MESSAGES = [
  "🐕 Good boy is fetching your emails...",
  "🦴 Sniffing out important messages...",
  "🐾 Following the email trail...",
  "🎾 Playing fetch with your inbox...",
  "🐶 Wagging tail while sorting...",
  "🏃 Running to get your emails...",
  "👃 Using super sniffer to detect urgency...",
  "🐕‍🦺 Service dog organizing your inbox...",
  "🦮 Guiding emails to the right place...",
  "🐩 Grooming your messy inbox...",
  "🌭 Treating each email with care...",
  "🎯 Pointing at important emails...",
  "🛏️ Putting spam emails to sleep...",
  "🐕 Barking at urgent messages...",
  "🎪 Performing inbox tricks..."
];

// Label application messages
const LABEL_MESSAGES = [
  "🏷️ Sticking labels everywhere...",
  "🔖 Organizing your digital cabinet...",
  "🎨 Painting your inbox with colors...",
  "📂 Filing important paperwork...",
  "🏷️ Tagging emails like a pro...",
  "✨ Making your inbox sparkle...",
  "📋 Following the filing system...",
  "🖌️ applying artistic touches...",
  "🏷️ Labeling with precision...",
  "🗂️ Sorting into neat folders..."
];

document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Load settings
  settings = await sendMessage({ action: 'getSettings' });

  // Check auth status (might set stage to initial)
  const isAuthenticated = await checkAuthStatus();

  if (isAuthenticated) {
    // Check AI status
    await checkAIStatus();

    // Set up event listeners
    setupEventListeners();

    // Load auto-apply checkbox state
    const autoApplyCheckbox = document.getElementById('auto-apply-checkbox');
    if (autoApplyCheckbox) {
      autoApplyCheckbox.checked = settings.autoApplyLabels || false;
    }

    // Restore previous sorting results if available (might set stage to results)
    await restoreSortingState();

    // Check for ongoing sorting operation (runs LAST to override others if busy)
    await checkBackgroundProgress();
  } else {
    // Just setup listeners for login/settings even if not connected?
    // Actually we need listeners for login button!
    setupEventListeners();
  }
}

// Show specific stage
function showStage(stageName) {
  // Hide all stages
  document.getElementById('stage-initial')?.classList.add('hidden');
  document.getElementById('stage-loading')?.classList.add('hidden');
  document.getElementById('stage-results')?.classList.add('hidden');
  document.getElementById('stage-celebration')?.classList.add('hidden');

  // Show requested stage
  const stage = document.getElementById(`stage-${stageName}`);
  if (stage) {
    stage.classList.remove('hidden');
  }
}

async function restoreSortingState() {
  try {
    const stored = await chrome.storage.local.get(['sortedEmails', 'sortingStats', 'lastSortTime']);

    if (stored.sortedEmails && stored.sortedEmails.length > 0) {
      sortedEmails = stored.sortedEmails;

      // Update stats display
      const stats = stored.sortingStats || {};
      document.getElementById('critical-count').textContent = stats.critical || 0;
      document.getElementById('high-count').textContent = stats.high || 0;
      document.getElementById('medium-count').textContent = stats.medium || 0;
      document.getElementById('low-count').textContent = stats.low || 0;

      // Update Timestamp
      const timeEl = document.getElementById('last-sorted-time');
      if (timeEl && stored.lastSortTime) {
        timeEl.textContent = formatTime(stored.lastSortTime);
      }

      // Show results stage
      showStage('results');

      // Removed auto-clear to allow persistence after labeling
      // Data will be overwritten on next sort anyway
    }
  } catch (e) {
    console.error('Failed to restore sorting state:', e);
  }
}

// Check if sorting is happening in background
// Check if sorting is happening in background
async function checkBackgroundProgress() {
  let shouldPoll = false;

  try {
    const stored = await chrome.storage.local.get(['sortingInProgress', 'sortingStartTime', 'sortingProgress', 'operationType']);

    if (stored.sortingInProgress) {
      shouldPoll = true;

      // Determine operation type (sorting or labeling)
      // Default to "sorting" (LOADING_MESSAGES) if undefined
      const isLabeling = stored.operationType === 'labeling';
      const messages = isLabeling ? LABEL_MESSAGES : LOADING_MESSAGES;

      // Show loading stage with correct messages if not already shown
      if (document.getElementById('stage-loading').classList.contains('hidden')) {
        showStage('loading');
        // Restart messages if switching or starting fresh
        stopLoadingMessages();
        startLoadingMessages(messages);
      }

      // Restore progress if available
      if (stored.sortingProgress) {
        updateLoadingProgress(
          stored.sortingProgress.percent || 0,
          stored.sortingProgress.step || 'Processing...'
        );
      }

      // Check if it's been too long (over 5 minutes)
      const elapsed = Date.now() - (stored.sortingStartTime || Date.now());
      if (elapsed > 5 * 60 * 1000) {
        // Clear stale progress
        await chrome.storage.local.set({ sortingInProgress: false });
        stopLoadingMessages();
        showStage('initial');
        shouldPoll = false;
      }
    } else {
      // If we were loading but now it's done...
      // Check if we are currently in loading stage (meaning we just finished)
      if (!document.getElementById('stage-loading').classList.contains('hidden')) {
        stopLoadingMessages();
        // Determine type for text
        const isLabeling = stored.operationType === 'labeling'; // This might be stale if background cleared it?
        // Actually background clears sortingInProgress but operationType but might persist or we check stored variable
        // But stored comes from 'await get', so it is the state just before it finished? 
        // No, if sortingInProgress is false, we might have missed the window.
        // Better to pass it or rely on a global check? 
        // Let's assume default sorting if unsure, but usually operationType stays until overwritten.

        await showCelebration(stored.operationType || 'sorting');
      }
      shouldPoll = false;
    }
  } catch (e) {
    console.error('Failed to check background progress:', e);
    // If error occurs, we assume we might still be in progress, so we retry polling
    shouldPoll = true;
  }

  if (shouldPoll) {
    // Poll again in 1 second
    setTimeout(checkBackgroundProgress, 1000);
  }
}

function setupEventListeners() {
  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('sort-btn').addEventListener('click', handleSort);
  document.getElementById('apply-btn').addEventListener('click', handleApplyLabels);
  document.getElementById('sort-again-btn').addEventListener('click', handleSortAgain);
  document.getElementById('settings-link').addEventListener('click', openSettings);

  // Auto-apply checkbox
  const autoApplyCheckbox = document.getElementById('auto-apply-checkbox');
  if (autoApplyCheckbox) {
    autoApplyCheckbox.addEventListener('change', async (e) => {
      settings.autoApplyLabels = e.target.checked;
      await sendMessage({ action: 'saveSettings', settings: { autoApplyLabels: e.target.checked } });
    });
  }
}

async function sendMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, response => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else if (response?.error) {
        reject(new Error(response.error));
      } else {
        resolve(response);
      }
    });
  });
}

async function checkAuthStatus() {
  const statusIndicator = document.getElementById('status-indicator');
  const loginBtn = document.getElementById('login-btn');
  const logoutBtn = document.getElementById('logout-btn');

  statusIndicator.className = 'status checking';
  statusIndicator.querySelector('.text').textContent = 'Checking...';

  try {
    const result = await sendMessage({ action: 'checkAuth' });

    if (result.authenticated) {
      statusIndicator.className = 'status connected';
      statusIndicator.querySelector('.text').textContent = 'Connected';

      // Hide Auth Section (Login Button)
      document.getElementById('auth-section').classList.add('hidden');

      // Show initial stage (ready to sort)
      showStage('initial');
    } else {
      statusIndicator.className = 'status disconnected';
      statusIndicator.querySelector('.text').textContent = 'Not connected';

      // Show Auth Section
      document.getElementById('auth-section').classList.remove('hidden');
      // Ensure specific buttons are correct
      document.getElementById('login-btn').classList.remove('hidden');
      document.getElementById('logout-btn').classList.add('hidden'); // Moved to options

      // Hide all main stages
      showStage('none');
    }

    return result.authenticated;
  } catch (error) {
    statusIndicator.className = 'status disconnected';
    statusIndicator.querySelector('.text').textContent = 'Error';
    showMessage('error', 'Could not connect to backend. Is the server running?');
    return false;
  }
}

async function checkAIStatus() {
  const aiStatus = document.getElementById('ollama-status');

  try {
    const result = await sendMessage({ action: 'checkAI' });

    if (result.openrouter) {
      aiStatus.textContent = 'AI: OpenRouter';
      aiStatus.className = 'running';
    } else if (result.ollama) {
      aiStatus.textContent = 'AI: Ollama';
      aiStatus.className = 'running';
    } else {
      aiStatus.textContent = 'AI: Offline';
      aiStatus.className = 'error';
    }
  } catch (error) {
    aiStatus.textContent = 'AI: Offline';
    aiStatus.className = 'error';
  }
}

async function handleLogin() {
  try {
    await sendMessage({ action: 'login' });
    showMessage('info', 'Login page opened. Complete authentication and refresh.');

    // Poll for auth status
    const pollInterval = setInterval(async () => {
      try {
        const result = await sendMessage({ action: 'checkAuth' });
        if (result.authenticated) {
          clearInterval(pollInterval);
          await checkAuthStatus();
          showMessage('success', 'Successfully connected to Gmail!');
        }
      } catch (e) {
        // Keep polling
      }
    }, 2000);

    // Stop polling after 2 minutes
    setTimeout(() => clearInterval(pollInterval), 120000);
  } catch (error) {
    showMessage('error', error.message);
  }
}

async function handleLogout() {
  try {
    await sendMessage({ action: 'logout' });
    await checkAuthStatus();
    showMessage('success', 'Disconnected from Gmail');
  } catch (error) {
    showMessage('error', error.message);
  }
}

// Start loading messages rotation
function startLoadingMessages() {
  const messageEl = document.getElementById('loading-message');
  let currentIndex = 0;

  messageEl.textContent = LOADING_MESSAGES[0];

  // Change message every 3 seconds
  messageInterval = setInterval(() => {
    currentIndex = (currentIndex + 1) % LOADING_MESSAGES.length;
    messageEl.textContent = LOADING_MESSAGES[currentIndex];
  }, 3000);
}

function stopLoadingMessages() {
  if (messageInterval) {
    clearInterval(messageInterval);
    messageInterval = null;
  }
}

// Update loading progress
function updateLoadingProgress(percent, step) {
  const progressBar = document.getElementById('loading-progress-bar');
  const stepEl = document.getElementById('loading-step');
  const percentEl = document.getElementById('loading-percent');

  if (progressBar) progressBar.style.width = `${percent}%`;
  if (stepEl) stepEl.textContent = step;
  if (percentEl) percentEl.textContent = `${percent}%`;

  // Save progress to storage
  chrome.storage.local.set({
    sortingProgress: { percent, step }
  });
}

async function handleSort() {
  // Switch to loading stage
  showStage('loading');
  startLoadingMessages(LOADING_MESSAGES);

  try {
    // 1. Mark as in progress locally for immediate feedback
    updateLoadingProgress(5, 'Starting background service...');

    // 2. Build rules
    const rules = {
      vipSenders: settings.vipSenders || [],
      blockedSenders: settings.blockedSenders || [],
      criticalKeywords: settings.criticalKeywords || [],
      lowKeywords: settings.lowKeywords || []
    };

    // 3. Send "Fire and Forget" message to background
    // We don't await the result, we await the acknowledgement that it started
    await sendMessage({
      action: 'startPersistentSort',
      limit: settings.emailLimit || 50,
      rules
    });

    // Short delay to let background write to storage
    await sleep(500);

    // KICKSTART POLLING! 
    // This is crucial because the loop might have stopped.
    checkBackgroundProgress();

  } catch (error) {
    stopLoadingMessages();
    showStage('initial');
    showMessage('error', error.message);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function handleApplyLabels() {
  if (sortedEmails.length === 0) {
    showMessage('error', 'No emails to label. Sort first.');
    return;
  }

  // Switch to loading stage
  showStage('loading');
  startLoadingMessages(LABEL_MESSAGES);

  try {
    updateLoadingProgress(5, 'Starting background service...');

    // Send "Fire and Forget" message to background
    await sendMessage({
      action: 'startPersistentLabel',
      emails: sortedEmails,
      autoArchive: settings.autoArchive || false
    });

    // Short delay to let background write to storage
    await sleep(500);

    // KICKSTART POLLING!
    checkBackgroundProgress();

  } catch (error) {
    stopLoadingMessages();
    showStage('results');
    showMessage('error', error.message);
  }
}

function handleSortAgain() {
  handleSort();
}

function openSettings(e) {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
}

// Open Gmail in current tab
function openGmail() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.url?.includes('mail.google.com')) {
      // Already on Gmail, just close popup
      window.close();
    } else {
      // Open Gmail
      chrome.tabs.create({ url: 'https://mail.google.com' });
    }
  });
}

// Celebration Flow
async function showCelebration(type = 'sorting') {
  const textEl = document.querySelector('.celebration-text p');
  const titleEl = document.querySelector('.celebration-text h3');

  if (type === 'labeling') {
    titleEl.textContent = 'Labeling Complete!';
    textEl.textContent = 'Good boy labeled everything!';
  } else {
    titleEl.textContent = 'Sorting Complete!';
    textEl.textContent = 'Good boy sorted everything!';
  }

  showStage('celebration');

  // Wait 3 seconds
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Go to results
  await restoreSortingState();
}

// Format timestamp
function formatTime(timestamp) {
  if (!timestamp) return 'Never';

  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isToday) {
    return `Today at ${timeStr}`;
  } else {
    return `${date.toLocaleDateString()} at ${timeStr}`;
  }
}

function showMessage(type, text) {
  const messageEl = document.getElementById('message');
  messageEl.className = `message ${type}`;
  messageEl.textContent = text;
  messageEl.classList.remove('hidden');

  // Auto-hide after 5 seconds
  setTimeout(() => {
    messageEl.classList.add('hidden');
  }, 5000);
}

// Send message to content script in active Gmail tab
async function notifyGmail(message) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url?.includes('mail.google.com')) {
      chrome.tabs.sendMessage(tab.id, message);
    }
  } catch (e) {
    // Content script might not be ready
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', init);
