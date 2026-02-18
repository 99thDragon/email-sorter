// Email Sorter Options Page

const DEFAULT_SETTINGS = {
  autoSort: false,
  autoArchive: false,
  emailLimit: 50,
  openrouterKey: '',
  vipSenders: [],
  blockedSenders: [],
  criticalKeywords: ['urgent', 'asap', 'emergency', 'deadline'],
  lowKeywords: ['newsletter', 'unsubscribe', 'automated', 'notification'],
  colors: {
    critical: '#ef4444',
    high: '#f97316',
    medium: '#eab308',
    low: '#22c55e',
    archive: '#9ca3af'
  }
};

let settings = { ...DEFAULT_SETTINGS };

document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadSettings();
  populateForm();
  setupEventListeners();
}

async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (result) => {
      settings = result;
      resolve();
    });
  });
}

function populateForm() {
  // Toggles
  document.getElementById('autoSort').checked = settings.autoSort;
  document.getElementById('autoArchive').checked = settings.autoArchive;

  // Select
  document.getElementById('emailLimit').value = settings.emailLimit;

  // OpenRouter API Key
  const openrouterKey = settings.openrouterKey || '';
  document.getElementById('openrouterKey').value = openrouterKey;
  updateProviderStatus(openrouterKey);

  // Tags
  renderTags('vipSenders', settings.vipSenders);
  renderTags('blockedSenders', settings.blockedSenders);
  renderTags('criticalKeywords', settings.criticalKeywords);
  renderTags('lowKeywords', settings.lowKeywords);

  // Colors
  document.getElementById('colorCritical').value = settings.colors?.critical || DEFAULT_SETTINGS.colors.critical;
  document.getElementById('colorHigh').value = settings.colors?.high || DEFAULT_SETTINGS.colors.high;
  document.getElementById('colorMedium').value = settings.colors?.medium || DEFAULT_SETTINGS.colors.medium;
  document.getElementById('colorLow').value = settings.colors?.low || DEFAULT_SETTINGS.colors.low;
  document.getElementById('colorArchive').value = settings.colors?.archive || DEFAULT_SETTINGS.colors.archive;
}

function setupEventListeners() {
  // Save button
  document.getElementById('saveBtn').addEventListener('click', saveSettings);

  // Reset button
  document.getElementById('resetBtn').addEventListener('click', resetSettings);

  // Disconnect button
  const disconnectBtn = document.getElementById('disconnectBtn');
  if (disconnectBtn) {
    disconnectBtn.addEventListener('click', handleDisconnect);
  }

  // OpenRouter key input - update provider status on change
  document.getElementById('openrouterKey').addEventListener('input', (e) => {
    updateProviderStatus(e.target.value);
  });

  // Tag inputs
  setupTagInput('criticalInput', 'criticalKeywords');
  setupTagInput('lowInput', 'lowKeywords');

  // Chat
  setupChatListeners();
}

function setupTagInput(inputId, settingKey) {
  const input = document.getElementById(inputId);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      e.preventDefault();
      const value = input.value.trim().toLowerCase();

      if (!settings[settingKey].includes(value)) {
        settings[settingKey].push(value);
        renderTags(settingKey, settings[settingKey]);
      }

      input.value = '';
    }
  });
}

function renderTags(containerId, tags) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  tags.forEach((tag, index) => {
    const tagEl = document.createElement('span');
    tagEl.className = 'tag';
    tagEl.innerHTML = `
      ${escapeHtml(tag)}
      <span class="tag-remove" data-index="${index}">&times;</span>
    `;

    tagEl.querySelector('.tag-remove').addEventListener('click', () => {
      settings[containerId].splice(index, 1);
      renderTags(containerId, settings[containerId]);
    });

    container.appendChild(tagEl);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Update AI provider status display
function updateProviderStatus(apiKey) {
  const statusEl = document.getElementById('currentProvider');
  if (apiKey && apiKey.trim()) {
    statusEl.textContent = 'OpenRouter (Cloud AI)';
    statusEl.style.color = '#3b82f6';
  } else {
    statusEl.textContent = 'Ollama (Local AI)';
    statusEl.style.color = '#22c55e';
  }
}

// Validate OpenRouter API key
function validateOpenRouterKey(key) {
  if (!key || !key.trim()) {
    return { valid: true, message: '' }; // Empty is valid (uses Ollama)
  }

  if (!key.startsWith('sk-or-v1-')) {
    return { valid: false, message: 'Invalid key format. Should start with "sk-or-v1-"' };
  }

  if (key.length < 20) {
    return { valid: false, message: 'Key appears too short' };
  }

  return { valid: true, message: '' };
}

async function saveSettings() {
  const saveBtn = document.getElementById('saveBtn');
  const saveStatus = document.getElementById('saveStatus');

  saveBtn.textContent = 'Saving...';
  saveBtn.disabled = true;

  // Collect form values
  const openrouterKey = document.getElementById('openrouterKey').value.trim();

  // Validate OpenRouter key if provided
  const validation = validateOpenRouterKey(openrouterKey);
  if (!validation.valid) {
    saveBtn.textContent = 'Save Settings';
    saveBtn.disabled = false;
    saveStatus.textContent = validation.message;
    saveStatus.style.color = '#ef4444';
    setTimeout(() => {
      saveStatus.textContent = '';
      saveStatus.style.color = '';
    }, 3000);
    return;
  }

  const newSettings = {
    autoSort: document.getElementById('autoSort').checked,
    autoArchive: document.getElementById('autoArchive').checked,
    emailLimit: parseInt(document.getElementById('emailLimit').value),
    openrouterKey: openrouterKey,
    vipSenders: settings.vipSenders,
    blockedSenders: settings.blockedSenders,
    criticalKeywords: settings.criticalKeywords,
    lowKeywords: settings.lowKeywords,
    colors: {
      critical: document.getElementById('colorCritical').value,
      high: document.getElementById('colorHigh').value,
      medium: document.getElementById('colorMedium').value,
      low: document.getElementById('colorLow').value,
      archive: document.getElementById('colorArchive').value
    }
  };

  return new Promise((resolve) => {
    chrome.storage.sync.set(newSettings, () => {
      settings = newSettings;
      saveBtn.textContent = 'Save Settings';
      saveBtn.disabled = false;
      saveStatus.textContent = 'Settings saved!';
      saveStatus.className = 'save-status';

      // Notify content scripts of settings update
      chrome.tabs.query({ url: 'https://mail.google.com/*' }, (tabs) => {
        tabs.forEach((tab) => {
          chrome.tabs.sendMessage(tab.id, {
            action: 'settingsUpdated',
            settings: newSettings
          }).catch(() => { });
        });
      });

      setTimeout(() => {
        saveStatus.textContent = '';
      }, 3000);

      resolve();
    });
  });
}

async function resetSettings() {
  if (!confirm('Are you sure you want to reset all settings to defaults?')) {
    return;
  }

  settings = { ...DEFAULT_SETTINGS };
  populateForm();

  const saveStatus = document.getElementById('saveStatus');
  saveStatus.textContent = 'Reset to defaults. Click Save to apply.';
  saveStatus.className = 'save-status';
}

async function handleDisconnect() {
  if (!confirm('Are you sure you want to disconnect? You will need to login again to sort emails.')) {
    return;
  }

  try {
    const btn = document.getElementById('disconnectBtn');
    btn.textContent = 'Disconnecting...';
    btn.disabled = true;

    // Send logout message to background script
    await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: 'logout' }, (response) => {
        if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
        else resolve(response);
      });
    });

    btn.textContent = 'Disconnected';
    alert('Account disconnected successfully.');

    // Optionally close options page
    // window.close();
  } catch (err) {
    console.error('Disconnect failed:', err);
    alert('Failed to disconnect: ' + err.message);
    document.getElementById('disconnectBtn').disabled = false;
    document.getElementById('disconnectBtn').disabled = false;
    document.getElementById('disconnectBtn').textContent = 'Disconnect Account';
  }
}

// Chat Functions
function setupChatListeners() {
  const fab = document.getElementById('chat-fab');
  const window = document.getElementById('chat-window');
  const close = document.getElementById('close-chat');
  const sendBtn = document.getElementById('send-chat-btn');
  const input = document.getElementById('chat-input');

  let chatHistory = [];

  fab.addEventListener('click', () => {
    window.classList.toggle('hidden');
    if (!window.classList.contains('hidden')) {
      input.focus();
    }
  });

  close.addEventListener('click', () => {
    window.classList.add('hidden');
  });

  sendBtn.addEventListener('click', () => sendMessageToAI());

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      sendMessageToAI();
    }
  });

  // Function to send message
  async function sendMessageToAI() {
    const text = input.value.trim();
    if (!text) return;

    // Add user message
    addMessage(text, 'user');
    input.value = '';
    input.disabled = true;
    sendBtn.disabled = true;

    // Show typing generic message or loading state?
    // Let's just wait.

    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'chat',
          message: text,
          history: chatHistory.slice(-10), // Send last 10 messages for context
          settings: settings
        }, resolve);
      });

      // Add assistant response
      addMessage(response.response || "Woof! Something went wrong.", 'assistant');

      // Handle updates if any
      if (response.updates) {
        // Merge updates
        settings = { ...settings, ...response.updates };

        // Refresh UI
        populateForm();

        // Save automatically
        await saveSettings();

        addMessage("✅ I've applied those changes for you! 🐾", 'assistant');
      }

    } catch (e) {
      addMessage("Error: " + e.message, 'assistant');
    } finally {
      input.disabled = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  // Function to add message to UI
  function addMessage(text, sender) {
    const container = document.getElementById('chat-messages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}`;
    msgDiv.textContent = text;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;

    // Add to history
    chatHistory.push({ role: sender, content: text });
  }
}
