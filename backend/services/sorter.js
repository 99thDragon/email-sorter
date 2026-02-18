const gmailService = require('./gmail');
const ollamaService = require('./ollama');

// Track which AI service is being used
let currentAIService = null;

// Classify emails using Ollama
async function classifyWithAI(emails) {
  try {
    const ollamaStatus = await ollamaService.checkOllamaStatus();
    if (ollamaStatus.running) {
      console.log('[Sorter] Using Ollama for classification');
      currentAIService = 'ollama';
      return await ollamaService.classifyEmails(emails);
    }
    console.log('[Sorter] Ollama not running');
  } catch (error) {
    console.log('[Sorter] Ollama error:', error.message);
  }

  // Ollama not available - return default classification
  console.log('[Sorter] AI not available, using default classification');
  currentAIService = null;
  return emails.map(email => ({
    ...email,
    classification: { urgency: 'medium', reason: 'AI not available' }
  }));
}

// Get current AI service status
function getAIStatus() {
  return currentAIService;
}

// Default urgency labels in Gmail (archive removed - not needed)
const URGENCY_LABELS = {
  critical: 'EmailSorter/Critical',
  high: 'EmailSorter/High',
  medium: 'EmailSorter/Medium',
  low: 'EmailSorter/Low'
};

// Sort emails and return classifications
async function sortEmails(emails, userRules = {}) {
  // Apply user rules first (VIP senders, blocked senders, etc.)
  const preProcessed = emails.map(email => {
    const override = applyUserRules(email, userRules);
    return { ...email, ruleOverride: override };
  });

  // Classify emails without rule overrides using AI
  const needsAI = preProcessed.filter(e => !e.ruleOverride);
  const hasOverride = preProcessed.filter(e => e.ruleOverride);

  // Get AI classifications using Ollama
  let aiClassified = [];
  if (needsAI.length > 0) {
    aiClassified = await classifyWithAI(needsAI);
  }

  // Merge results
  const results = [
    ...hasOverride.map(e => ({
      ...e,
      classification: e.ruleOverride
    })),
    ...aiClassified
  ];

  // Sort by urgency
  const urgencyOrder = { critical: 0, high: 1, medium: 2, low: 3, archive: 4 };
  results.sort((a, b) => {
    const aOrder = urgencyOrder[a.classification?.urgency] ?? 2;
    const bOrder = urgencyOrder[b.classification?.urgency] ?? 2;
    return aOrder - bOrder;
  });

  return results;
}

// Apply user-defined rules
function applyUserRules(email, rules) {
  const fromLower = email.from.toLowerCase();
  const subjectLower = email.subject.toLowerCase();

  // VIP senders - always high priority
  if (rules.vipSenders) {
    for (const vip of rules.vipSenders) {
      if (fromLower.includes(vip.toLowerCase())) {
        return { urgency: 'high', reason: `VIP sender: ${vip}` };
      }
    }
  }

  // Blocked senders - always archive
  if (rules.blockedSenders) {
    for (const blocked of rules.blockedSenders) {
      if (fromLower.includes(blocked.toLowerCase())) {
        return { urgency: 'archive', reason: `Blocked sender: ${blocked}` };
      }
    }
  }

  // Critical keywords
  if (rules.criticalKeywords) {
    for (const keyword of rules.criticalKeywords) {
      if (subjectLower.includes(keyword.toLowerCase())) {
        return { urgency: 'critical', reason: `Critical keyword: ${keyword}` };
      }
    }
  }

  // Low priority keywords
  if (rules.lowKeywords) {
    for (const keyword of rules.lowKeywords) {
      if (subjectLower.includes(keyword.toLowerCase())) {
        return { urgency: 'low', reason: `Low priority keyword: ${keyword}` };
      }
    }
  }

  return null; // No rule matched, will use AI
}

// Apply labels to Gmail
async function applyLabelsToGmail(sortedEmails, options = {}) {
  console.log(`[Sorter] Starting label application for ${sortedEmails.length} emails`);

  const results = {
    labeled: 0,
    skipped: 0,
    errors: []
  };

  for (const email of sortedEmails) {
    try {
      const urgency = email.classification?.urgency || 'medium';
      const labelName = URGENCY_LABELS[urgency];

      // Skip emails with no label (e.g., archive)
      if (!labelName) {
        console.log(`[Sorter] Email ${email.id}: urgency=${urgency}, skipping (no label)`);
        results.skipped++;
        continue;
      }

      console.log(`[Sorter] Email ${email.id}: urgency=${urgency}, label=${labelName}`);

      // Get or create the label
      const labelId = await gmailService.getOrCreateLabel(labelName, urgency);
      console.log(`[Sorter] Got label ID: ${labelId}`);

      // Apply the label (will remove old urgency labels automatically)
      await gmailService.applyLabel(email.id, labelId, email.labelIds || []);
      results.labeled++;
      console.log(`[Sorter] Applied label to email ${email.id}`);
    } catch (error) {
      console.error(`[Sorter] Error applying label to ${email.id}:`, error.message);
      results.errors.push({
        emailId: email.id,
        error: error.message
      });
    }
  }

  console.log(`[Sorter] Label application complete: ${results.labeled} labeled, ${results.skipped} skipped, ${results.errors.length} errors`);
  return results;
}

// Get sorting statistics
function getSortingStats(sortedEmails) {
  const stats = {
    total: sortedEmails.length,
    byUrgency: {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    }
  };

  for (const email of sortedEmails) {
    const urgency = email.classification?.urgency || 'medium';
    // Count archive as low since we removed archive label
    if (urgency === 'archive') {
      stats.byUrgency.low++;
    } else if (stats.byUrgency[urgency] !== undefined) {
      stats.byUrgency[urgency]++;
    }
  }

  return stats;
}

module.exports = {
  sortEmails,
  applyUserRules,
  applyLabelsToGmail,
  getSortingStats,
  getAIStatus,
  URGENCY_LABELS
};
