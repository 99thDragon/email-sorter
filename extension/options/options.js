// Email Sorter Options Page

const DEFAULT_SETTINGS = {
  autoSort: false,
  autoArchive: false,
  emailLimit: 50,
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

  // Tag inputs
  setupTagInput('vipInput', 'vipSenders');
  setupTagInput('blockedInput', 'blockedSenders');
  setupTagInput('criticalInput', 'criticalKeywords');
  setupTagInput('lowInput', 'lowKeywords');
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

async function saveSettings() {
  const saveBtn = document.getElementById('saveBtn');
  const saveStatus = document.getElementById('saveStatus');

  saveBtn.textContent = 'Saving...';
  saveBtn.disabled = true;

  // Collect form values
  const newSettings = {
    autoSort: document.getElementById('autoSort').checked,
    autoArchive: document.getElementById('autoArchive').checked,
    emailLimit: parseInt(document.getElementById('emailLimit').value),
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
          }).catch(() => {});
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
