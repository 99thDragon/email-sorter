# Email Sorter - AI-Powered Gmail Urgency Sorter

A Chrome extension that uses local AI (Ollama) to automatically sort your Gmail emails by urgency level.

## Features

- **AI-Powered Sorting**: Uses Ollama (local AI) to classify emails by urgency
- **Visual Indicators**: Color-coded badges and row highlighting in Gmail
- **Customizable Rules**: VIP senders, blocked senders, and keyword overrides
- **Privacy-First**: All processing happens locally, no data leaves your machine
- **Gmail Labels**: Automatically creates and applies urgency labels

## Prerequisites

Before installing, you need:

### 1. Node.js (v18+)
Download from https://nodejs.org/

### 2. Ollama
1. Download from https://ollama.ai/
2. Install and run Ollama
3. Pull a model:
   ```bash
   ollama pull llama3.2
   ```
   Or for a lighter model:
   ```bash
   ollama pull mistral
   ```

### 3. Google Cloud Project (for Gmail API)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. Enable the Gmail API:
   - Go to "APIs & Services" > "Library"
   - Search for "Gmail API"
   - Click "Enable"
4. Configure OAuth consent screen:
   - Go to "APIs & Services" > "OAuth consent screen"
   - Select "External" user type
   - Fill in app name: "Email Sorter"
   - Add your email as test user
   - Add scopes: `gmail.readonly`, `gmail.modify`, `gmail.labels`
5. Create OAuth credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Application type: "Web application"
   - Add authorized redirect URI: `http://localhost:3000/auth/callback`
   - Download or copy the Client ID and Client Secret

## Installation

### 1. Clone/Download the Project

```bash
cd email-sorter
```

### 2. Set Up Backend

```bash
cd backend

# Install dependencies
npm install

# Create .env file from example
cp .env.example .env

# Edit .env with your Google credentials
# GOOGLE_CLIENT_ID=your_client_id
# GOOGLE_CLIENT_SECRET=your_client_secret
```

Edit the `.env` file with your Google OAuth credentials:

```env
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/callback
PORT=3000
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

### 3. Start the Backend

```bash
npm start
```

You should see:
```
Email Sorter Backend running on http://localhost:3000
```

### 4. Convert Icons (Optional)

The extension includes SVG icons. Chrome requires PNG icons, so convert them:

Using ImageMagick:
```bash
cd extension/icons
convert icon16.svg icon16.png
convert icon48.svg icon48.png
convert icon128.svg icon128.png
```

Or create simple PNG icons manually, or use any 16x16, 48x48, and 128x128 PNG files.

### 5. Load Chrome Extension

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select the `extension` folder
5. The Email Sorter icon should appear in your toolbar

## Usage

### First Time Setup

1. Click the Email Sorter extension icon
2. Click "Connect Gmail"
3. Complete the Google OAuth flow
4. Grant necessary permissions
5. Return to the extension popup

### Sorting Emails

1. Open Gmail in Chrome
2. Click the Email Sorter extension icon
3. Click "Sort My Emails"
4. Wait for AI to analyze your emails
5. Review the urgency breakdown
6. Click "Apply Labels to Gmail" to add labels

### Settings

Click "Settings" in the popup to configure:

- **Auto-sort**: Automatically sort when Gmail opens
- **Auto-archive**: Move "Archive" emails out of inbox
- **VIP Senders**: Senders always marked High priority
- **Blocked Senders**: Senders always marked Archive
- **Keywords**: Custom keywords for Critical/Low priority
- **Colors**: Customize urgency colors

## Urgency Levels

| Level | Color | Description |
|-------|-------|-------------|
| Critical | Red | Immediate action needed, emergencies |
| High | Orange | Important, action required soon |
| Medium | Yellow | Standard priority, can wait |
| Low | Green | Informational, newsletters |
| Archive | Gray | Promotional, not needed in inbox |

## Troubleshooting

### "Could not connect to backend"
- Make sure the backend server is running (`npm start` in backend folder)
- Check that port 3000 is not in use

### "AI: Offline"
- Make sure Ollama is running: `ollama serve`
- Verify the model is installed: `ollama list`

### "Not authenticated"
- Click "Connect Gmail" and complete the OAuth flow
- Make sure your email is added as a test user in Google Cloud Console

### Gmail badges not appearing
- Refresh the Gmail page after sorting
- Make sure the content script is loaded (check Chrome DevTools console)

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Chrome         │────▶│  Local Backend  │────▶│  Ollama         │
│  Extension      │◀────│  (Node.js)      │◀────│  (Local AI)     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                │
                                ▼
                        ┌─────────────────┐
                        │  Gmail API      │
                        │  (OAuth)        │
                        └─────────────────┘
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/auth/login` | GET | Start OAuth flow |
| `/auth/callback` | GET | OAuth callback |
| `/auth/status` | GET | Check auth status |
| `/auth/logout` | GET | Clear tokens |
| `/emails` | GET | Fetch inbox emails |
| `/sort` | POST | Sort emails with AI |
| `/sort/apply` | POST | Apply Gmail labels |
| `/sort/status` | GET | Check Ollama status |

## Security

- OAuth tokens stored only on local backend server
- No email content stored persistently
- All AI processing happens locally via Ollama
- CORS restricted to extension origin
- Backend runs only on localhost

## License

MIT
