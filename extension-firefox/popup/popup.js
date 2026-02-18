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

  // Check AI status
  await checkAIStatus();

  // Set up event listeners
  setupEventListeners();

  // Load auto-apply checkbox state
  const autoApplyCheckbox = document.getElementById('auto-apply-checkbox');
  autoApplyCheckbox.checked = settings.autoApplyLabels || false;

  // Restore previous sorting results if available
  await restoreSortingState();
}

async function restoreSortingState() {
  try {
    const stored = await browserAPI.storage.local.get(['sortedEmails', 'sortingStats', 'lastSortTime']);

    if (stored.sortedEmails && stored.sortedEmails.length > 0) {
      sortedEmails = stored.sortedEmails;

      // Update stats display
      const stats = stored.sortingStats || {};
      document.getElementById('critical-count').textContent = stats.critical || 0;
      document.getElementById('high-count').textContent = stats.high || 0;
      document.getElementById('medium-count').textContent = stats.medium || 0;
      document.getElementById('low-count').textContent = stats.low || 0;

      // Show results section
      document.getElementById('results-section').classList.remove('hidden');

      // Show when last sorted
      if (stored.lastSortTime) {
        const timeAgo = getTimeAgo(stored.lastSortTime);
        showMessage('info', `Last sorted ${timeAgo} (${sortedEmails.length} emails)`);
      }
    }
  } catch (e) {
    console.error('Failed to restore sorting state:', e);
  }
}

function getTimeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

async function saveSortingState(emails, stats) {
  try {
    await browserAPI.storage.local.set({
      sortedEmails: emails,
      sortingStats: stats,
      lastSortTime: Date.now()
    });
  } catch (e) {
    console.error('Failed to save sorting state:', e);
  }
}

function setupEventListeners() {
  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('sort-btn').addEventListener('click', handleSort);
  document.getElementById('apply-btn').addEventListener('click', handleApplyLabels);
  document.getElementById('settings-link').addEventListener('click', openSettings);

  // Auto-apply checkbox
  document.getElementById('auto-apply-checkbox').addEventListener('change', async (e) => {
    settings.autoApplyLabels = e.target.checked;
    await sendMessage({ action: 'saveSettings', settings: { autoApplyLabels: e.target.checked } });
  });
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
  const autoApplyCheckbox = document.getElementById('auto-apply-checkbox');
  const applyStep = document.getElementById('step-apply');

  sortBtn.disabled = true;
  progress.classList.remove('hidden');
  resultsSection.classList.add('hidden');

  // Show/hide apply step based on checkbox
  const willAutoApply = autoApplyCheckbox.checked;
  if (willAutoApply) {
    applyStep.classList.remove('hidden');
  } else {
    applyStep.classList.add('hidden');
  }

  // Reset progress
  resetProgress();

  try {
    // Step 1: Fetching emails
    updateProgress(10, 'Fetching emails...', 'fetch');
    await sleep(300);

    // Build rules from settings
    const rules = {
      vipSenders: settings.vipSenders || [],
      blockedSenders: settings.blockedSenders || [],
      criticalKeywords: settings.criticalKeywords || [],
      lowKeywords: settings.lowKeywords || []
    };

    updateProgress(20, 'Connecting to Gmail...', 'fetch');

    // Step 2: AI Analysis (this is the main operation)
    updateProgress(30, 'Analyzing with AI...', 'analyze');

    const result = await sendMessage({
      action: 'sortEmails',
      limit: settings.emailLimit || 50,
      rules
    });

    // Step 3: Sorting complete
    updateProgress(willAutoApply ? 70 : 90, 'Organizing results...', 'sort');
    await sleep(200);

    sortedEmails = result.emails || [];

    // Update stats
    const stats = result.stats?.byUrgency || {};
    document.getElementById('critical-count').textContent = stats.critical || 0;
    document.getElementById('high-count').textContent = stats.high || 0;
    document.getElementById('medium-count').textContent = stats.medium || 0;
    document.getElementById('low-count').textContent = stats.low || 0;

    // Save sorting state for persistence
    await saveSortingState(sortedEmails, stats);

    // Step 4: Auto-apply labels if enabled
    if (willAutoApply && sortedEmails.length > 0) {
      updateProgress(80, 'Applying Gmail labels...', 'apply');

      const applyResult = await sendMessage({
        action: 'applyLabels',
        emails: sortedEmails,
        autoArchive: settings.autoArchive || false
      });

      updateProgress(100, 'Complete!', 'apply');
      completeAllSteps();
      await sleep(500);

      resultsSection.classList.remove('hidden');
      showMessage('success', `Sorted ${sortedEmails.length} emails and applied labels to ${applyResult.results?.labeled || 0}!`);
    } else {
      updateProgress(100, 'Complete!', 'sort');
      completeAllSteps();
      await sleep(500);

      resultsSection.classList.remove('hidden');
      showMessage('success', `Sorted ${sortedEmails.length} emails!`);
    }

    // Notify content script
    notifyGmail({ action: 'sortingComplete', emails: sortedEmails });
  } catch (error) {
    showMessage('error', error.message);
  } finally {
    sortBtn.disabled = false;
    progress.classList.add('hidden');
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function resetProgress() {
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  const progressPercent = document.getElementById('progress-percent');

  progressBar.style.width = '0%';
  progressText.textContent = 'Preparing...';
  progressPercent.textContent = '0%';

  // Reset steps
  document.querySelectorAll('.step').forEach(step => {
    step.classList.remove('active', 'completed');
  });
}

function updateProgress(percent, text, currentStep) {
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  const progressPercent = document.getElementById('progress-percent');

  progressBar.style.width = `${percent}%`;
  progressText.textContent = text;
  progressPercent.textContent = `${percent}%`;

  // Update steps (include apply step if visible)
  const applyStepEl = document.getElementById('step-apply');
  const steps = applyStepEl.classList.contains('hidden')
    ? ['fetch', 'analyze', 'sort']
    : ['fetch', 'analyze', 'sort', 'apply'];

  const currentIndex = steps.indexOf(currentStep);

  steps.forEach((step, index) => {
    const stepEl = document.getElementById(`step-${step}`);
    if (index < currentIndex) {
      stepEl.classList.remove('active');
      stepEl.classList.add('completed');
    } else if (index === currentIndex) {
      stepEl.classList.add('active');
      stepEl.classList.remove('completed');
    } else {
      stepEl.classList.remove('active', 'completed');
    }
  });
}

function completeAllSteps() {
  document.querySelectorAll('.step').forEach(step => {
    step.classList.remove('active');
    step.classList.add('completed');
  });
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
