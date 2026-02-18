// OpenRouter AI Service
const config = require('../config/config');

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

// Check if OpenRouter is available
async function checkStatus() {
  try {
    if (!config.openrouter.apiKey) {
      return { available: false, reason: 'No API key configured' };
    }

    // Test with a simple request
    const response = await fetch(`${OPENROUTER_BASE_URL}/models`, {
      headers: {
        'Authorization': `Bearer ${config.openrouter.apiKey}`,
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Email Sorter'
      }
    });

    if (response.ok) {
      return { available: true };
    } else {
      const error = await response.json().catch(() => ({}));
      return { available: false, reason: error.error?.message || 'API error' };
    }
  } catch (error) {
    return { available: false, reason: error.message };
  }
}

// Classify a single email
async function classifyEmail(email, retryCount = 0) {
  const maxRetries = 3;
  const prompt = buildClassificationPrompt(email);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.openrouter.apiKey}`,
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Email Sorter',
        'Content-Type': 'application/json'
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.openrouter.model,
        messages: [
          {
            role: 'system',
            content: `You are an email urgency classifier. Classify emails into one of these categories:
- critical: Emergencies, deadlines today, immediate action required
- high: Important, action required within 24 hours
- medium: Standard priority, can wait a few days
- low: Newsletters, notifications, FYI emails

Respond with ONLY a JSON object in this format: {"urgency": "level", "reason": "brief reason"}`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 100
      })
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';

    return parseClassificationResponse(content);
  } catch (error) {
    console.error(`[OpenRouter] Classification error (attempt ${retryCount + 1}/${maxRetries + 1}):`, error.message);

    // Retry with exponential backoff
    if (retryCount < maxRetries && error.name !== 'AbortError') {
      const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
      console.log(`[OpenRouter] Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return classifyEmail(email, retryCount + 1);
    }

    // Final fallback
    throw error;
  }
}

// Classify multiple emails in batches
async function classifyEmails(emails) {
  const BATCH_SIZE = 10; // Process 10 emails per API call
  const results = [];

  // Split emails into batches
  for (let i = 0; i < emails.length; i += BATCH_SIZE) {
    const batch = emails.slice(i, i + BATCH_SIZE);
    console.log(`[OpenRouter] Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(emails.length / BATCH_SIZE)} (${batch.length} emails)`);

    try {
      const batchResults = await classifyEmailBatch(batch);
      results.push(...batchResults);
    } catch (error) {
      console.error(`[OpenRouter] Batch error:`, error.message);
      // Default all in batch to medium on error
      for (const email of batch) {
        results.push({
          ...email,
          classification: { urgency: 'medium', reason: 'Classification failed' }
        });
      }
    }

    // Small delay between batches to avoid rate limits
    if (i + BATCH_SIZE < emails.length) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  return results;
}

// Classify a batch of emails in a single API call
async function classifyEmailBatch(emails) {
  const emailList = emails.map((email, index) =>
    `${index + 1}. From: ${email.from}\n   Subject: ${email.subject}\n   Preview: ${email.snippet || '(no preview)'}`
  ).join('\n\n');

  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.openrouter.apiKey}`,
      'HTTP-Referer': 'http://localhost:3000',
      'X-Title': 'Email Sorter',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: config.openrouter.model,
      messages: [
        {
          role: 'system',
          content: `You are an email urgency classifier. Classify each email into one of these categories:
- critical: Emergencies, deadlines today, immediate action required
- high: Important, action required within 24 hours
- medium: Standard priority, can wait a few days
- low: Newsletters, notifications, FYI emails, promotional

Respond with ONLY a JSON array like: [{"id": 1, "urgency": "level"}, {"id": 2, "urgency": "level"}, ...]
Use the email numbers (1, 2, 3...) as the id field.`
        },
        {
          role: 'user',
          content: `Classify these ${emails.length} emails:\n\n${emailList}`
        }
      ],
      temperature: 0.3,
      max_tokens: 500
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || 'OpenRouter API error');
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';

  return parseBatchResponse(content, emails);
}

// Parse batch classification response
function parseBatchResponse(response, emails) {
  const results = [];

  try {
    // Try to extract JSON array from the response
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      const validLevels = ['critical', 'high', 'medium', 'low'];

      for (let i = 0; i < emails.length; i++) {
        const email = emails[i];
        const classification = parsed.find(c => c.id === i + 1);
        const urgency = classification?.urgency?.toLowerCase() || 'medium';

        results.push({
          ...email,
          classification: {
            urgency: validLevels.includes(urgency) ? urgency : 'medium',
            reason: 'AI classification'
          }
        });
      }
      return results;
    }
  } catch (e) {
    console.error('[OpenRouter] Failed to parse batch response:', e.message);
  }

  // Fallback: return all as medium
  return emails.map(email => ({
    ...email,
    classification: { urgency: 'medium', reason: 'Parse failed' }
  }));
}

// Build the prompt for classification
function buildClassificationPrompt(email) {
  return `Classify this email:

From: ${email.from}
Subject: ${email.subject}
Preview: ${email.snippet || '(no preview)'}

What urgency level is this email?`;
}

// Parse the AI response
function parseClassificationResponse(response) {
  try {
    // Try to extract JSON from the response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      const urgency = parsed.urgency?.toLowerCase() || 'medium';
      const validLevels = ['critical', 'high', 'medium', 'low'];

      return {
        urgency: validLevels.includes(urgency) ? urgency : 'medium',
        reason: parsed.reason || 'AI classification'
      };
    }
  } catch (e) {
    // Parsing failed
  }

  // Fallback: look for keywords
  const lower = response.toLowerCase();
  if (lower.includes('critical')) return { urgency: 'critical', reason: 'AI classification' };
  if (lower.includes('high')) return { urgency: 'high', reason: 'AI classification' };
  if (lower.includes('low')) return { urgency: 'low', reason: 'AI classification' };

  return { urgency: 'medium', reason: 'AI classification' };
}

module.exports = {
  checkStatus,
  classifyEmail,
  classifyEmails
};
