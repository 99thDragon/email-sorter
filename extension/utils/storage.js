// Storage utility for Email Sorter Extension
// Centralized storage management with defaults and validation

const STORAGE_KEYS = {
    // Settings
    AUTO_SORT: 'autoSort',
    AUTO_ARCHIVE: 'autoArchive',
    AUTO_APPLY: 'autoApply',
    EMAIL_LIMIT: 'emailLimit',
    OPENROUTER_KEY: 'openrouterKey',

    // Rules
    VIP_SENDERS: 'vipSenders',
    BLOCKED_SENDERS: 'blockedSenders',
    CRITICAL_KEYWORDS: 'criticalKeywords',
    LOW_KEYWORDS: 'lowKeywords',

    // Colors
    COLORS: 'colors',

    // Statistics
    STATS: 'stats',

    // Sorting state
    SORTED_EMAILS: 'sortedEmails',
    LAST_SORT_TIME: 'lastSortTime'
};

const DEFAULT_SETTINGS = {
    autoSort: false,
    autoArchive: false,
    autoApply: false,
    emailLimit: 50,
    openrouterKey: '',
    vipSenders: [],
    blockedSenders: [],
    criticalKeywords: ['urgent', 'asap', 'emergency'],
    lowKeywords: ['newsletter', 'unsubscribe', 'notification'],
    colors: {
        critical: '#ef4444',
        high: '#f97316',
        medium: '#eab308',
        low: '#22c55e',
        archive: '#9ca3af'
    },
    stats: {
        totalEmailsSorted: 0,
        totalSortingSessions: 0,
        lastSortDate: null,
        urgencyBreakdown: {
            critical: 0,
            high: 0,
            medium: 0,
            low: 0,
            archive: 0
        }
    }
};

// Get all settings
async function getAllSettings() {
    return new Promise((resolve) => {
        chrome.storage.sync.get(DEFAULT_SETTINGS, resolve);
    });
}

// Get a specific setting
async function getSetting(key) {
    return new Promise((resolve) => {
        chrome.storage.sync.get({ [key]: DEFAULT_SETTINGS[key] }, (result) => {
            resolve(result[key]);
        });
    });
}

// Save settings
async function saveSettings(settings) {
    return new Promise((resolve, reject) => {
        chrome.storage.sync.set(settings, () => {
            if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
            } else {
                resolve();
            }
        });
    });
}

// Update statistics
async function updateStats(sortedEmails) {
    const stats = await getSetting('stats');

    // Count urgency levels
    const breakdown = {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        archive: 0
    };

    sortedEmails.forEach(email => {
        const urgency = email.classification?.urgency || 'medium';
        if (breakdown[urgency] !== undefined) {
            breakdown[urgency]++;
        }
    });

    // Update stats
    const updatedStats = {
        totalEmailsSorted: stats.totalEmailsSorted + sortedEmails.length,
        totalSortingSessions: stats.totalSortingSessions + 1,
        lastSortDate: new Date().toISOString(),
        urgencyBreakdown: {
            critical: stats.urgencyBreakdown.critical + breakdown.critical,
            high: stats.urgencyBreakdown.high + breakdown.high,
            medium: stats.urgencyBreakdown.medium + breakdown.medium,
            low: stats.urgencyBreakdown.low + breakdown.low,
            archive: stats.urgencyBreakdown.archive + breakdown.archive
        }
    };

    await saveSettings({ stats: updatedStats });
    return updatedStats;
}

// Reset statistics
async function resetStats() {
    await saveSettings({ stats: DEFAULT_SETTINGS.stats });
}

// Export settings
async function exportSettings() {
    const settings = await getAllSettings();
    const exportData = {
        version: '1.1.0',
        exportDate: new Date().toISOString(),
        settings: settings
    };
    return JSON.stringify(exportData, null, 2);
}

// Import settings
async function importSettings(jsonString) {
    try {
        const data = JSON.parse(jsonString);
        if (!data.settings) {
            throw new Error('Invalid settings file');
        }
        await saveSettings(data.settings);
        return true;
    } catch (error) {
        console.error('Import error:', error);
        return false;
    }
}

// Get AI provider (Ollama or OpenRouter)
async function getAIProvider() {
    const openrouterKey = await getSetting('openrouterKey');
    return openrouterKey && openrouterKey.trim() ? 'openrouter' : 'ollama';
}

// Validate OpenRouter API key format
function validateOpenRouterKey(key) {
    if (!key || !key.trim()) {
        return { valid: true, message: 'Using Ollama (local AI)' };
    }

    if (!key.startsWith('sk-or-v1-')) {
        return { valid: false, message: 'Invalid key format. Should start with "sk-or-v1-"' };
    }

    if (key.length < 20) {
        return { valid: false, message: 'Key appears too short' };
    }

    return { valid: true, message: 'Using OpenRouter (cloud AI)' };
}

// Export all functions
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        STORAGE_KEYS,
        DEFAULT_SETTINGS,
        getAllSettings,
        getSetting,
        saveSettings,
        updateStats,
        resetStats,
        exportSettings,
        importSettings,
        getAIProvider,
        validateOpenRouterKey
    };
}
