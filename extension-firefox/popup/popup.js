// Email Sorter Popup Script (Firefox)
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;
let sortedEmails = [];
let settings = {};

document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Load settings
  settings = await sendMessage({ action: 'getSettings' });

  // Check auth status
  await checkAuthStatus();

  // Check Ollama status
  await checkOllamaStatus();

  // Set up event listeners
  setupEventListeners();
}

function setupEventListeners() {
  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('sort-btn').addEventListener('click', handleSort);
  document.getElementById('apply-btn').addEventListener('click', handleApplyLabels);
  document.getElementById('settings-link').addEventListener('click', openSettings);
}

async function sendMessage(message) {
  try {
    const response = await browserAPI.runtime.sendMessage(message);
    if (response?.error) {
      throw new Error(response.error);
    }
    return response;
  } catch (error) {
    throw new Error(error.message || 'Message failed');
  }
}

async function checkAuthStatus() {
  const statusIndicator = document.getElementById('status-indicator');
  const loginBtn = document.getElementById('login-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const controlsSection = document.getElementById('controls-section');

  statusIndicator.className = 'status checking';
  statusIndicator.querySelector('.text').textContent = 'Checking...';

  try {
    const result = await sendMessage({ action: 'checkAuth' });

    if (result.authenticated) {
      statusIndicator.className = 'status connected';
      statusIndicator.querySelector('.text').textContent = 'Connected';
      loginBtn.classList.add('hidden');
      logoutBtn.classList.remove('hidden');
      controlsSection.classList.remove('hidden');
    } else {
      statusIndicator.className = 'status disconnected';
      statusIndicator.querySelector('.text').textContent = 'Not connected';
      loginBtn.classList.remove('hidden');
      logoutBtn.classList.add('hidden');
      controlsSection.classList.add('hidden');
    }
  } catch (error) {
    statusIndicator.className = 'status disconnected';
    statusIndicator.querySelector('.text').textContent = 'Error';
    showMessage('error', 'Could not connect to backend. Is the server running?');
  }
}

async function checkOllamaStatus() {
  const ollamaStatus = document.getElementById('ollama-status');

  try {
    const result = await sendMessage({ action: 'checkOllama' });

    if (result.running) {
      ollamaStatus.textContent = 'AI: Ready';
      ollamaStatus.className = 'running';
    } else {
      ollamaStatus.textContent = 'AI: Offline';
      ollamaStatus.className = 'error';
    }
  } catch (error) {
    ollamaStatus.textContent = 'AI: Offline';
    ollamaStatus.className = 'error';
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
    document.getElementById('results-section').classList.add('hidden');
    showMessage('success', 'Disconnected from Gmail');
  } catch (error) {
    showMessage('error', error.message);
  }
}

async function handleSort() {
  const sortBtn = document.getElementById('sort-btn');
  const progress = document.getElementById('progress');
  const resultsSection = document.getElementById('results-section');

  sortBtn.disabled = true;
  progress.classList.remove('hidden');
  resultsSection.classList.add('hidden');

  try {
    // Build rules from settings
    const rules = {
      vipSenders: settings.vipSenders || [],
      blockedSenders: settings.blockedSenders || [],
      criticalKeywords: settings.criticalKeywords || [],
      lowKeywords: settings.lowKeywords || []
    };

    const result = await sendMessage({
      action: 'sortEmails',
      limit: settings.emailLimit || 50,
      rules
    });

    sortedEmails = result.emails || [];

    // Update stats
    const stats = result.stats?.byUrgency || {};
    document.getElementById('critical-count').textContent = stats.critical || 0;
    document.getElementById('high-count').textContent = stats.high || 0;
    document.getElementById('medium-count').textContent = stats.medium || 0;
    document.getElementById('low-count').textContent = stats.low || 0;
    document.getElementById('archive-count').textContent = stats.archive || 0;

    resultsSection.classList.remove('hidden');
    showMessage('success', `Sorted ${sortedEmails.length} emails!`);

    // Notify content script
    notifyGmail({ action: 'sortingComplete', emails: sortedEmails });
  } catch (error) {
    showMessage('error', error.message);
  } finally {
    sortBtn.disabled = false;
    progress.classList.add('hidden');
  }
}

async function handleApplyLabels() {
  const applyBtn = document.getElementById('apply-btn');

  if (sortedEmails.length === 0) {
    showMessage('error', 'No emails to label. Sort first.');
    return;
  }

  applyBtn.disabled = true;
  applyBtn.textContent = 'Applying...';

  try {
    const result = await sendMessage({
      action: 'applyLabels',
      emails: sortedEmails,
      autoArchive: settings.autoArchive || false
    });

    showMessage('success', `Applied labels to ${result.results?.labeled || 0} emails!`);
  } catch (error) {
    showMessage('error', error.message);
  } finally {
    applyBtn.disabled = false;
    applyBtn.textContent = 'Apply Labels to Gmail';
  }
}

function openSettings(e) {
  e.preventDefault();
  browserAPI.runtime.openOptionsPage();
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
    const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (tab?.url?.includes('mail.google.com')) {
      browserAPI.tabs.sendMessage(tab.id, message);
    }
  } catch (e) {
    // Content script might not be ready
  }
}
