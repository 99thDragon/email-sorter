// Local analytics for Email Sorter Extension
// No external tracking - all data stays local

// Track usage events
function trackEvent(eventName, properties = {}) {
    const event = {
        name: eventName,
        timestamp: new Date().toISOString(),
        properties
    };

    console.log('[Analytics]', event.name, event.properties);

    // Store in local storage for debugging
    chrome.storage.local.get({ events: [] }, (result) => {
        const events = result.events;
        events.push(event);

        // Keep only last 100 events
        if (events.length > 100) {
            events.shift();
        }

        chrome.storage.local.set({ events });
    });
}

// Track sorting session
function trackSortingSession(emailCount, duration, provider) {
    trackEvent('sorting_session', {
        emailCount,
        duration,
        provider,
        timestamp: Date.now()
    });
}

// Track error
function trackError(errorType, errorMessage, context = {}) {
    trackEvent('error', {
        errorType,
        errorMessage,
        context,
        userAgent: navigator.userAgent
    });
}

// Track feature usage
function trackFeatureUsage(featureName) {
    trackEvent('feature_used', {
        feature: featureName
    });
}

// Get analytics summary
async function getAnalyticsSummary() {
    return new Promise((resolve) => {
        chrome.storage.local.get({ events: [] }, (result) => {
            const events = result.events;

            const summary = {
                totalEvents: events.length,
                sortingSessions: events.filter(e => e.name === 'sorting_session').length,
                errors: events.filter(e => e.name === 'error').length,
                recentEvents: events.slice(-10).reverse()
            };

            resolve(summary);
        });
    });
}

// Clear analytics data
async function clearAnalytics() {
    return new Promise((resolve) => {
        chrome.storage.local.set({ events: [] }, resolve);
    });
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        trackEvent,
        trackSortingSession,
        trackError,
        trackFeatureUsage,
        getAnalyticsSummary,
        clearAnalytics
    };
}
