const config = require('../config/config');

// System prompt for email classification
const SYSTEM_PROMPT = `You are an email urgency classifier. Your job is to analyze email metadata and determine its urgency level.

URGENCY LEVELS:
- critical: Immediate action needed. Deadlines today, emergencies, time-sensitive requests from important contacts.
- high: Important but not emergency. Action required within 24 hours, requests from managers/clients.
- medium: Standard priority. Can wait a few hours. Meeting requests, follow-ups, general work emails.
- low: Informational only. Newsletters, notifications, FYI emails, automated updates.
- archive: Not needed in inbox. Marketing, promotions, old thread replies, spam-like content.

RULES:
1. Words like "urgent", "ASAP", "emergency", "deadline" indicate higher priority
2. Emails from newsletter@ or noreply@ are usually low priority
3. Consider the snippet content for context
4. When uncertain, err on the side of higher priority

OUTPUT FORMAT:
You must respond with ONLY a valid JSON object, no other text:
{"urgency": "level", "reason": "brief explanation"}`;

// Call Ollama API
async function classifyEmail(email) {
  const prompt = `Classify this email:

From: ${email.from}
Subject: ${email.subject}
Date: ${email.date}
Preview: ${email.snippet}

Respond with JSON only: {"urgency": "level", "reason": "explanation"}`;

  try {
    const response = await fetch(`${config.ollama.host}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.ollama.model,
        prompt: prompt,
        system: SYSTEM_PROMPT,
        stream: false,
        options: {
          temperature: 0.3, // Lower temperature for more consistent classification
          num_predict: 100  // Limit response length
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    const responseText = data.response.trim();

    // Parse JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('Failed to parse Ollama response:', responseText);
      return { urgency: 'medium', reason: 'Could not parse AI response' };
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Ollama classification error:', error.message);

    // Fallback classification based on keywords
    return fallbackClassify(email);
  }
}

// Fallback classification when Ollama is unavailable
function fallbackClassify(email) {
  const text = `${email.subject} ${email.snippet} ${email.from}`.toLowerCase();

  // Critical keywords
  if (/urgent|asap|emergency|deadline today|immediate/i.test(text)) {
    return { urgency: 'critical', reason: 'Contains urgent keywords (fallback)' };
  }

  // High priority keywords
  if (/important|action required|please respond|time sensitive/i.test(text)) {
    return { urgency: 'high', reason: 'Contains important keywords (fallback)' };
  }

  // Low priority indicators
  if (/newsletter|unsubscribe|noreply@|no-reply@|automated/i.test(text)) {
    return { urgency: 'low', reason: 'Automated/newsletter email (fallback)' };
  }

  // Archive indicators
  if (/marketing|promotion|sale|discount|deal|offer/i.test(text)) {
    return { urgency: 'archive', reason: 'Promotional content (fallback)' };
  }

  return { urgency: 'medium', reason: 'Standard email (fallback)' };
}

// Batch classify multiple emails
async function classifyEmails(emails) {
  const results = [];

  // Process in smaller batches to avoid overwhelming Ollama
  const batchSize = 5;
  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (email) => {
        const classification = await classifyEmail(email);
        return {
          ...email,
          classification
        };
      })
    );
    results.push(...batchResults);
  }

  return results;
}

// Check if Ollama is running
async function checkOllamaStatus() {
  try {
    const response = await fetch(`${config.ollama.host}/api/tags`);
    if (!response.ok) {
      return { running: false, error: 'Ollama not responding' };
    }
    const data = await response.json();
    const models = data.models || [];
    const hasModel = models.some(m => m.name.includes(config.ollama.model));
    return {
      running: true,
      models: models.map(m => m.name),
      hasRequiredModel: hasModel,
      requiredModel: config.ollama.model
    };
  } catch (error) {
    return { running: false, error: error.message };
  }
}

module.exports = {
  classifyEmail,
  classifyEmails,
  checkOllamaStatus,
  fallbackClassify
};
