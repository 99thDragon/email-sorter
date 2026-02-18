# Changelog

All notable changes to Email Sorter will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-01-20

### Added

#### Backend Improvements
- **Rate Limiting:** Added request rate limiting (100 requests per 15 minutes) to prevent API abuse
- **Session Management:** Implemented secure session handling with express-session
- **Retry Logic:** Added exponential backoff retry logic for both Ollama and OpenRouter API calls
- **Caching:** Implemented classification caching to reduce duplicate AI requests (1-hour TTL)
- **Timeout Handling:** Added 30-second timeouts for AI API calls to prevent hanging requests
- **Graceful Shutdown:** Added SIGTERM and SIGINT handlers for clean server shutdown
- **Better Logging:** Enhanced error logging with timestamps and stack traces
- **Configuration:** Added new environment variables for session secret, cache TTL, and rate limiting

#### Extension Features
- **Keyboard Shortcuts:**
  - `Alt+Shift+S` - Sort emails quickly
  - `Alt+Shift+O` - Open settings
- **OpenRouter Support:** Added optional OpenRouter API key field in settings
  - Ollama remains the default (local AI)
  - Automatic provider detection based on API key presence
  - Real-time provider status indicator in settings
- **Notifications:** Added browser notifications for keyboard shortcut feedback
- **Utility Files:**
  - `utils/storage.js` - Centralized storage management with import/export
  - `utils/analytics.js` - Local analytics tracking (no external services)
- **Better Manifest:** Updated extension name and description for better discoverability

#### Documentation
- **PRIVACY.md:** Comprehensive privacy policy
- **CHANGELOG.md:** This file
- **Enhanced README:** Better installation instructions and troubleshooting

### Improved

#### Backend
- **Ollama Service:**
  - Improved fallback classification with more keywords
  - Better error messages and logging
  - Batch processing with progress indicators
- **OpenRouter Service:**
  - Added retry logic with exponential backoff
  - Better error handling for rate limits
  - Improved batch response parsing
- **Server:**
  - Better startup messages with version number
  - Improved CORS handling
  - Enhanced error responses with timestamps

#### Extension
- **Settings Page:**
  - Added OpenRouter API key validation
  - Real-time provider status updates
  - Better form validation and error messages
- **Background Script:**
  - Keyboard shortcut handling
  - Better error handling
  - Notification support

### Changed
- **Version:** Bumped to 1.1.0
- **Dependencies:** Added express-rate-limit, express-session, and node-cache
- **Permissions:** Added notifications permission for keyboard shortcut feedback

### Fixed
- **Error Handling:** Better error messages throughout the application
- **Retry Logic:** Prevents infinite retries with max retry limits
- **Timeout Issues:** Added timeouts to prevent hanging requests

## [1.0.0] - 2026-01-XX

### Added
- Initial release
- Gmail integration with OAuth 2.0
- Ollama AI classification
- Visual urgency indicators in Gmail
- Settings page with customization options
- VIP senders and blocked senders
- Custom keywords for critical/low priority
- Color customization
- Auto-sort and auto-archive options
- Gmail label creation and application
- Chrome extension with popup interface
- Backend server with Express.js
- Content script for Gmail integration

### Features
- 5 urgency levels: Critical, High, Medium, Low, Archive
- Color-coded badges in Gmail inbox
- Row background tinting
- Customizable email limit (25-200 emails)
- Fallback classification when AI is unavailable
- Progress tracking during sorting
- Statistics display

---

## Migration Guide

### From 1.0.0 to 1.1.0

#### Backend Changes

1. **Update Dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Update .env File:**
   Add these new variables to your `.env`:
   ```env
   SESSION_SECRET=your_random_secret_here
   CACHE_TTL=3600
   RATE_LIMIT_MAX=100
   ```

3. **Restart Backend:**
   ```bash
   npm start
   ```

#### Extension Changes

1. **Reload Extension:**
   - Go to `chrome://extensions/`
   - Click the reload icon for Email Sorter

2. **Optional - Add OpenRouter Key:**
   - Open extension settings
   - Add your OpenRouter API key if you want to use cloud AI
   - Leave empty to continue using Ollama (default)

3. **Try Keyboard Shortcuts:**
   - `Alt+Shift+S` to sort emails
   - `Alt+Shift+O` to open settings

#### No Breaking Changes
- All existing settings are preserved
- Ollama remains the default AI provider
- No changes required to your workflow

---

## Roadmap

### Planned for 1.2.0
- Statistics dashboard in popup
- Email sorting history
- Time saved estimates
- Export/import settings via UI
- Dark mode for popup and settings
- More keyboard shortcuts
- Batch label operations
- Smart suggestions based on sorting patterns

### Under Consideration
- Support for other email providers
- Mobile app
- Scheduled sorting
- Email templates based on urgency
- Integration with task managers
- Custom urgency levels
- Machine learning improvements

---

[1.1.0]: https://github.com/yourusername/email-sorter/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/yourusername/email-sorter/releases/tag/v1.0.0
