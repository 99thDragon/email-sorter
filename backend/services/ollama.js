const config = require('../config/config');
const NodeCache = require('node-cache');

// Cache for email classifications (TTL from config)
const classificationCache = new NodeCache({ stdTTL: config.cacheTTL || 3600 });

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

// Call Ollama API with retry logic
async function classifyEmail(email, retryCount = 0) {
  const maxRetries = 3;

  // Check cache first
  const cacheKey = `${email.from}:${email.subject}`;
  const cached = classificationCache.get(cacheKey);
  if (cached) {
    console.log('[Ollama] Using cached classification');
    return cached;
  }

  const prompt = `Classify this email:

From: ${email.from}
Subject: ${email.subject}
Date: ${email.date}
Preview: ${email.snippet}

Respond with JSON only: {"urgency": "level", "reason": "explanation"}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(`${config.ollama.host}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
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

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    const responseText = data.response.trim();

    // Parse JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('[Ollama] Failed to parse response:', responseText);
      return { urgency: 'medium', reason: 'Could not parse AI response' };
    }

    const result = JSON.parse(jsonMatch[0]);

    // Cache the result
    classificationCache.set(cacheKey, result);

    return result;
  } catch (error) {
    console.error(`[Ollama] Classification error (attempt ${retryCount + 1}/${maxRetries + 1}):`, error.message);

    // Retry with exponential backoff
    if (retryCount < maxRetries && error.name !== 'AbortError') {
      const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
      console.log(`[Ollama] Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return classifyEmail(email, retryCount + 1);
    }

    // Fallback classification based on keywords
    console.log('[Ollama] Using fallback classification');
    return fallbackClassify(email);
  }
}

// Fallback classification when Ollama is unavailable
function fallbackClassify(email) {
  const text = `${email.subject} ${email.snippet} ${email.from}`.toLowerCase();

  // Critical keywords
  if (/urgent|asap|emergency|deadline today|immediate|critical|breaking/i.test(text)) {
    return { urgency: 'critical', reason: 'Contains urgent keywords (fallback)' };
  }

  // High priority keywords
  if (/important|action required|please respond|time sensitive|deadline|approval needed/i.test(text)) {
    return { urgency: 'high', reason: 'Contains important keywords (fallback)' };
  }

  // Low priority indicators
  if (/newsletter|unsubscribe|noreply@|no-reply@|automated|notification|digest/i.test(text)) {
    return { urgency: 'low', reason: 'Automated/newsletter email (fallback)' };
  }

  // Archive indicators
  if (/marketing|promotion|sale|discount|deal|offer|advertisement|promo/i.test(text)) {
    return { urgency: 'archive', reason: 'Promotional content (fallback)' };
  }

  return { urgency: 'medium', reason: 'Standard email (fallback)' };
}

// Batch classify multiple emails
async function classifyEmails(emails) {
  const results = [];
  console.log(`[Ollama] Classifying ${emails.length} emails...`);

  // Process in smaller batches to avoid overwhelming Ollama
  const batchSize = 5;
  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize);
    console.log(`[Ollama] Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(emails.length / batchSize)}`);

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

    // Small delay between batches
    if (i + batchSize < emails.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  console.log(`[Ollama] Classification complete`);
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

// Chat with AI Assistant about Settings
const CHAT_SYSTEM_PROMPT = `You are the "Email Dog" assistant 🐕. Your job is to help the user configure their Email Sorter extension settings.

Context provided:
Current Settings: {{SETTINGS}}

Your capabilities:
1. Explain what settings do.
2. Suggest keywords/colors based on user descriptions.
3. CHANGE settings if explicitly asked or confirmed.

PROTOCOL (Follow strictly):
- **Scenario A: Direct Command** (e.g., "Add 'taxes' to critical", "Block bob@aol.com")
  -> ACTION: Apply changes immediately using the JSON block.

- **Scenario B: Analysis/Suggestion** (e.g., "Analyze this job description", "What settings should I use?")
  -> ACTION: **DO NOT** apply changes yet.
  -> 1. Analyze the text.
  -> 2. PROPOSE a set of changes (e.g., "I suggest adding 'deadline' to critical...").
  -> 3. Ask for confirmation (e.g., "Shall I apply these changes?").

- **Scenario C: Confirmation** (e.g., "Yes, do it", "Apply them", "Sounds good")
  -> ACTION: Apply the changes proposed in the previous turn using the JSON block.

To APPLY changes (only in Scenarios A or C):
Include a JSON block:
\`\`\`json
{
  "updates": {
    "key": "value"
  }
}
\`\`\`
(Always include existing items + new ones for arrays).

Tone:
- Helpful, friendly, and playful (like a smart service dog).
- Use dog emojis occasionally 🐾.
- If unsure, ASK clarifying questions (e.g., "Do you want that as High or Critical?").`;

async function chat(message, settingsContext, history = []) {
  const settingsStr = JSON.stringify(settingsContext, null, 2);

  // Format history for context
  const historyStr = history.map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`).join('\n');

  let systemPrompt = CHAT_SYSTEM_PROMPT.replace('{{SETTINGS}}', settingsStr);

  if (history.length > 0) {
    systemPrompt += `\n\nRecent Conversation History:\n${historyStr}`;
  }

  try {
    const response = await fetch(`${config.ollama.host}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.ollama.model,
        prompt: message,
        system: systemPrompt,
        stream: false,
        options: {
          temperature: 0.3, // Lower temp for reliable JSON
          num_predict: 500
        }
      })
    });

    if (!response.ok) throw new Error('Ollama API error');
    const data = await response.json();
    let fullResponse = data.response;
    let updates = null;

    // Extract JSON block if present
    const jsonMatch = fullResponse.match(/```json\s*(\{[\s\S]*?\})\s*```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        if (parsed.updates) {
          updates = parsed.updates;
        }
        // Remove the JSON block from the visible response to keep it clean?
        // Or keep it? Let's remove it for a cleaner chat.
        fullResponse = fullResponse.replace(jsonMatch[0], '').trim();
      } catch (e) {
        console.error('[Ollama] Failed to parse chat updates:', e);
      }
    }

    // Ensure we have a response
    if (!fullResponse && updates) {
      fullResponse = "I've applied those changes for you! 🐾";
    } else if (!fullResponse) {
      fullResponse = "Woof? I heard you, but I wasn't sure what to say. 🐶";
    }

    return { response: fullResponse, updates: updates };
  } catch (error) {
    console.error('[Ollama] Chat error:', error);
    return { response: "Woof! I'm having trouble connecting to my brain (Ollama). Is it running? 🐕❓" };
  }
}

module.exports = {
  classifyEmail,
  classifyEmails,
  checkOllamaStatus,
  fallbackClassify,
  chat
};
