const gmailService = require('./gmail');
const ollamaService = require('./ollama');

// Default urgency labels in Gmail
const URGENCY_LABELS = {
  critical: 'EmailSorter/Critical',
  high: 'EmailSorter/High',
  medium: 'EmailSorter/Medium',
  low: 'EmailSorter/Low',
  archive: 'EmailSorter/Archive'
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

  // Get AI classifications
  let aiClassified = [];
  if (needsAI.length > 0) {
    aiClassified = await ollamaService.classifyEmails(needsAI);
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
  const results = {
    labeled: 0,
    archived: 0,
    errors: []
  };

  for (const email of sortedEmails) {
    try {
      const urgency = email.classification?.urgency || 'medium';
      const labelName = URGENCY_LABELS[urgency];

      // Get or create the label
      const labelId = await gmailService.getOrCreateLabel(labelName, urgency);

      // Apply the label
      await gmailService.applyLabel(email.id, labelId);
      results.labeled++;

      // Auto-archive if enabled and urgency is 'archive'
      if (options.autoArchive && urgency === 'archive') {
        await gmailService.moveMessage(email.id, 'archive');
        results.archived++;
      }
    } catch (error) {
      results.errors.push({
        emailId: email.id,
        error: error.message
      });
    }
  }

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
      low: 0,
      archive: 0
    }
  };

  for (const email of sortedEmails) {
    const urgency = email.classification?.urgency || 'medium';
    stats.byUrgency[urgency]++;
  }

  return stats;
}

module.exports = {
  sortEmails,
  applyUserRules,
  applyLabelsToGmail,
  getSortingStats,
  URGENCY_LABELS
};
