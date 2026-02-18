require('dotenv').config();

module.exports = {
  // Server
  port: process.env.PORT || 3000,

  // Google OAuth
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/auth/callback',
    scopes: [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/gmail.labels'
    ]
  },

  // OpenRouter (primary AI)
  openrouter: {
    apiKey: process.env.OPENROUTER_API_KEY || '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',
    model: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.2-3b-instruct:free'
  },

  // Ollama (fallback AI)
  ollama: {
    host: process.env.OLLAMA_HOST || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'llama3.2'
  },

  // Session
  sessionSecret: process.env.SESSION_SECRET,

  // Cache
  cacheTTL: parseInt(process.env.CACHE_TTL) || 3600,

  // Rate Limiting
  rateLimit: {
    max: parseInt(process.env.RATE_LIMIT_MAX) || 100
  },

  // CORS - restrict to extension origin
  cors: {
    origin: [
      'chrome-extension://*',
      'http://localhost:3000'
    ],
    credentials: true
  }
};
