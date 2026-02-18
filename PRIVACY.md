# Privacy Policy - Email Sorter Extension

**Last Updated:** January 20, 2026  
**Version:** 1.1.0

## Overview

Email Sorter is a privacy-first browser extension that helps you automatically sort Gmail emails by urgency using AI. We take your privacy seriously and are committed to protecting your data.

## Data Collection

### What We Collect

**Email Metadata Only:**
- Email sender addresses
- Email subjects
- Email snippets (preview text)
- Email dates
- Gmail thread IDs

**Settings Data:**
- Your preferences (VIP senders, blocked senders, keywords)
- Color customizations
- OpenRouter API key (if provided, stored locally)
- Usage statistics (local only)

### What We DON'T Collect

- **NO email body content** - We never read the full content of your emails
- **NO personal information** - We don't collect names, addresses, or phone numbers
- **NO tracking data** - No analytics sent to external servers
- **NO selling of data** - We never sell or share your data with third parties

## How We Use Your Data

### Local AI Processing (Ollama - Default)

When using Ollama (the default option):
- All email classification happens **100% locally** on your computer
- **NO data leaves your machine**
- No internet connection required for AI processing
- Complete privacy and offline capability

### Cloud AI Processing (OpenRouter - Optional)

If you choose to provide an OpenRouter API key:
- Email metadata is sent to OpenRouter's API for classification
- OpenRouter's privacy policy applies: https://openrouter.ai/privacy
- You control this by providing or removing your API key
- You can switch back to Ollama anytime by clearing the API key

### Gmail API Access

We use Google's Gmail API to:
- Fetch email metadata from your inbox
- Create and apply urgency labels
- Archive emails (if you enable auto-archive)

**Authentication:**
- OAuth 2.0 authentication via Google
- Tokens stored only on your local backend server
- You can revoke access anytime through Google Account settings

## Data Storage

### Local Storage

- **Extension Settings:** Stored in Chrome's sync storage (syncs across your devices)
- **Sorting Results:** Temporarily stored in local storage
- **OAuth Tokens:** Stored on your local backend server only
- **Statistics:** Stored locally in the extension

### No Cloud Storage

We do **NOT** store any of your data on external servers (except when using OpenRouter, as described above).

## Third-Party Services

### Google Gmail API

- **Purpose:** Access your Gmail to read metadata and apply labels
- **Privacy Policy:** https://policies.google.com/privacy
- **Scopes Used:**
  - `gmail.readonly` - Read email metadata
  - `gmail.modify` - Apply labels
  - `gmail.labels` - Create urgency labels

### OpenRouter (Optional)

- **Purpose:** Cloud AI classification (only if you provide an API key)
- **Privacy Policy:** https://openrouter.ai/privacy
- **Data Sent:** Email sender, subject, and snippet
- **Control:** You can disable by removing your API key

### Ollama (Default)

- **Purpose:** Local AI classification
- **Privacy:** 100% local, no data sent anywhere
- **Website:** https://ollama.ai/

## Your Rights

You have the right to:

1. **Access Your Data:** View all stored settings via the extension settings page
2. **Delete Your Data:** 
   - Clear extension data by uninstalling the extension
   - Revoke Gmail access through Google Account settings
   - Clear sorting history and statistics in settings
3. **Export Your Data:** Export settings via the settings page
4. **Opt-Out:** Stop using the extension at any time

## Data Retention

- **Sorting Results:** Cleared when you close Gmail or refresh the page
- **Settings:** Retained until you uninstall the extension
- **OAuth Tokens:** Retained until you log out or revoke access
- **Statistics:** Retained until you reset them or uninstall

## Security

### How We Protect Your Data

- **Local Processing:** Default AI processing happens entirely on your device
- **Encrypted Communication:** All API calls use HTTPS
- **No External Tracking:** No analytics or tracking scripts
- **Minimal Permissions:** We only request necessary Chrome permissions
- **Open Source:** Code is available for review

### Backend Security

- **Local Only:** Backend runs only on localhost (your computer)
- **Session Management:** Secure session handling with httpOnly cookies
- **Rate Limiting:** Protection against abuse
- **CORS Protection:** Restricted to extension origin only

## Children's Privacy

Email Sorter is not intended for users under 13 years of age. We do not knowingly collect data from children.

## Changes to This Policy

We may update this privacy policy from time to time. Changes will be reflected in the "Last Updated" date above. Continued use of the extension after changes constitutes acceptance of the updated policy.

## Contact

If you have questions about this privacy policy or data practices:

- **GitHub Issues:** [Report an issue](https://github.com/yourusername/email-sorter/issues)
- **Email:** your-email@example.com

## Transparency

This extension is designed with privacy as a core principle:
- **Privacy by Default:** Ollama (local AI) is the default option
- **No Tracking:** We don't use Google Analytics or similar services
- **Minimal Data:** We only access what's necessary for functionality
- **User Control:** You control all settings and can disable features anytime

---

**Summary:** Email Sorter processes your email metadata locally by default. You control all data, and we never sell or share your information. When using optional cloud AI (OpenRouter), standard API privacy policies apply.
