// Email Sorter - Gmail Content Script (Firefox)
// Injects urgency badges and color coding into Gmail interface
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

let sortedEmails = [];
let settings = {};

// Initialize when Gmail loads
init();

async function init() {
  console.log('Email Sorter content script loaded');

  // Load settings
  settings = await getSettings();

  // Listen for messages from popup/background
  browserAPI.runtime.onMessage.addListener(handleMessage);

  // Watch for Gmail DOM changes
  observeGmail();
}

function handleMessage(request, sender, sendResponse) {
  switch (request.action) {
    case 'sortingComplete':
      sortedEmails = request.emails || [];
      applyVisualIndicators();
      sendResponse({ success: true });
      break;

    case 'autoSortEnabled':
      console.log('Auto-sort is enabled');
      break;

    case 'settingsUpdated':
      settings = request.settings;
      if (sortedEmails.length > 0) {
        applyVisualIndicators();
      }
      sendResponse({ success: true });
      break;
  }
  return true;
}

async function getSettings() {
  return browserAPI.storage.sync.get({
    colors: {
      critical: '#ef4444',
      high: '#f97316',
      medium: '#eab308',
      low: '#22c55e',
      archive: '#9ca3af'
    }
  });
}

// Watch for Gmail DOM changes (email list updates)
function observeGmail() {
  const observer = new MutationObserver((mutations) => {
    // Check if email rows were added/changed
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        // Slight delay to let Gmail finish rendering
        setTimeout(() => {
          if (sortedEmails.length > 0) {
            applyVisualIndicators();
          }
        }, 100);
        break;
      }
    }
  });

  // Start observing once Gmail container is found
  waitForElement('[role="main"]').then(main => {
    observer.observe(main, { childList: true, subtree: true });
  });
}

// Wait for element to appear
function waitForElement(selector, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const element = document.querySelector(selector);
    if (element) {
      resolve(element);
      return;
    }

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element ${selector} not found`));
    }, timeout);
  });
}

// Apply visual indicators to email rows
function applyVisualIndicators() {
  const emailRows = document.querySelectorAll('tr[jscontroller]');

  emailRows.forEach(row => {
    // Find email ID from Gmail's data attributes or match by subject
    const subjectEl = row.querySelector('[data-thread-perm-id]') ||
                      row.querySelector('.bog') ||
                      row.querySelector('.y6');

    if (!subjectEl) return;

    const subject = subjectEl.textContent?.trim();
    const snippetEl = row.querySelector('.y2');
    const snippet = snippetEl?.textContent?.trim();

    // Find matching sorted email
    const matchedEmail = sortedEmails.find(email => {
      const emailSubject = email.subject?.trim();
      const emailSnippet = email.snippet?.trim();

      // Match by subject (primary) or snippet (fallback)
      return emailSubject === subject ||
             (emailSnippet && snippet && emailSnippet.includes(snippet.slice(0, 30)));
    });

    if (matchedEmail) {
      applyBadgeToRow(row, matchedEmail);
    }
  });
}

// Apply urgency badge to a single row
function applyBadgeToRow(row, email) {
  const urgency = email.classification?.urgency || 'medium';
  const colors = settings.colors || {};

  // Remove existing badge
  const existingBadge = row.querySelector('.email-sorter-badge');
  if (existingBadge) {
    existingBadge.remove();
  }

  // Create badge
  const badge = document.createElement('span');
  badge.className = 'email-sorter-badge';
  badge.dataset.urgency = urgency;
  badge.style.cssText = `
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 8px;
    flex-shrink: 0;
    background-color: ${colors[urgency] || '#eab308'};
  `;

  // Add tooltip
  badge.title = `${urgency.charAt(0).toUpperCase() + urgency.slice(1)}: ${email.classification?.reason || 'AI classified'}`;

  // Find subject cell to prepend badge
  const subjectCell = row.querySelector('.xT') ||
                      row.querySelector('.y6')?.parentElement;

  if (subjectCell) {
    // Insert badge at beginning
    const wrapper = subjectCell.querySelector('.y6')?.parentElement || subjectCell;
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';
    wrapper.insertBefore(badge, wrapper.firstChild);
  }

  // Apply row background tint
  const bgColor = getBackgroundTint(urgency);
  row.style.backgroundColor = bgColor;
}

// Get subtle background color for row
function getBackgroundTint(urgency) {
  const tints = {
    critical: 'rgba(239, 68, 68, 0.08)',
    high: 'rgba(249, 115, 22, 0.06)',
    medium: 'rgba(234, 179, 8, 0.04)',
    low: 'rgba(34, 197, 94, 0.04)',
    archive: 'rgba(156, 163, 175, 0.06)'
  };
  return tints[urgency] || 'transparent';
}

// Add sorting button to Gmail toolbar
function addSortButton() {
  const toolbar = document.querySelector('[gh="mtb"]') ||
                  document.querySelector('.aeH');

  if (!toolbar || toolbar.querySelector('.email-sorter-btn')) {
    return; // Already added or toolbar not found
  }

  const button = document.createElement('div');
  button.className = 'email-sorter-btn G-tF';
  button.innerHTML = `
    <div class="T-I J-J5-Ji" style="user-select: none; padding: 8px 12px; border-radius: 4px; cursor: pointer; background: #3b82f6; color: white; font-size: 13px; font-weight: 500;">
      Sort Emails
    </div>
  `;

  button.addEventListener('click', async () => {
    // Trigger sorting through popup
    button.querySelector('.T-I').textContent = 'Sorting...';
    button.querySelector('.T-I').style.opacity = '0.7';

    try {
      const result = await browserAPI.runtime.sendMessage({
        action: 'sortEmails',
        limit: settings.emailLimit || 50,
        rules: {
          vipSenders: settings.vipSenders || [],
          blockedSenders: settings.blockedSenders || [],
          criticalKeywords: settings.criticalKeywords || [],
          lowKeywords: settings.lowKeywords || []
        }
      });

      if (result.emails) {
        sortedEmails = result.emails;
        applyVisualIndicators();
      }

      button.querySelector('.T-I').textContent = 'Sorted!';
      setTimeout(() => {
        button.querySelector('.T-I').textContent = 'Sort Emails';
        button.querySelector('.T-I').style.opacity = '1';
      }, 2000);
    } catch (error) {
      console.error('Sort error:', error);
      button.querySelector('.T-I').textContent = 'Error';
      setTimeout(() => {
        button.querySelector('.T-I').textContent = 'Sort Emails';
        button.querySelector('.T-I').style.opacity = '1';
      }, 2000);
    }
  });

  toolbar.appendChild(button);
}

// Try to add sort button when Gmail is ready
waitForElement('[gh="mtb"], .aeH').then(() => {
  setTimeout(addSortButton, 1000);
}).catch(() => {
  console.log('Gmail toolbar not found');
});
