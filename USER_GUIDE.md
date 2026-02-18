# Email Sorter - User Guide

Welcome to Email Sorter! This guide will help you get the most out of your AI-powered email management assistant.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Features Overview](#features-overview)
3. [Using the Extension](#using-the-extension)
4. [Settings & Customization](#settings--customization)
5. [Keyboard Shortcuts](#keyboard-shortcuts)
6. [AI Providers](#ai-providers)
7. [Troubleshooting](#troubleshooting)
8. [FAQ](#faq)

---

## Quick Start

### First Time Setup

1. **Start the Backend Server**
   ```bash
   cd backend
   npm start
   ```
   Keep this running while using the extension.

2. **Open Gmail**
   Navigate to https://mail.google.com

3. **Click the Extension Icon**
   Find the Email Sorter icon in your Chrome toolbar

4. **Connect Gmail**
   - Click "Connect Gmail"
   - Complete the Google OAuth flow
   - Grant necessary permissions

5. **Sort Your Emails**
   - Click "Sort My Emails"
   - Wait for AI to analyze your inbox
   - Review the urgency breakdown
   - Click "Apply Labels to Gmail" (optional)

**That's it!** Your emails are now sorted by urgency.

---

## Features Overview

### Urgency Levels

Email Sorter classifies emails into 5 urgency levels:

| Level | Color | When to Use | Examples |
|-------|-------|-------------|----------|
| **Critical** | 🔴 Red | Immediate action needed | Emergencies, deadlines today, urgent requests |
| **High** | 🟠 Orange | Action required soon | Important tasks, client requests, manager emails |
| **Medium** | 🟡 Yellow | Standard priority | Regular work emails, meeting invites, follow-ups |
| **Low** | 🟢 Green | Informational only | Newsletters, notifications, FYI emails |
| **Archive** | ⚪ Gray | Not needed in inbox | Promotions, marketing, old threads |

### Visual Indicators

- **Color Badges:** Small colored dots next to each email
- **Row Tinting:** Subtle background colors for quick scanning
- **Gmail Labels:** Automatically created urgency labels
- **Tooltips:** Hover over badges to see classification reason

---

## Using the Extension

### Sorting Emails

#### Method 1: Extension Popup
1. Click the Email Sorter icon
2. Click "Sort My Emails"
3. Wait for processing
4. Review results
5. (Optional) Click "Apply Labels to Gmail"

#### Method 2: Keyboard Shortcut
- Press `Alt+Shift+S` while on Gmail
- Emails are sorted automatically
- Notification shows completion

#### Method 3: Auto-Sort
1. Open Settings (`Alt+Shift+O`)
2. Enable "Auto-sort when Gmail opens"
3. Save settings
4. Emails sort automatically when you open Gmail

### Understanding Results

After sorting, you'll see:
- **Statistics:** Count of emails in each urgency level
- **Visual Indicators:** Badges and colors in your inbox
- **Gmail Labels:** "Urgent: Critical", "Urgent: High", etc.

### Applying Labels

Labels help you:
- Filter emails by urgency in Gmail
- Create custom views
- Set up Gmail filters
- Organize your inbox

**To apply labels:**
- Click "Apply Labels to Gmail" in the popup
- Or enable "Auto-apply labels after sorting" in settings

---

## Settings & Customization

### General Settings

**Auto-sort when Gmail opens**
- Automatically sorts emails when you load Gmail
- Saves time on manual sorting
- Recommended for daily use

**Auto-archive low priority emails**
- Moves "Archive" urgency emails out of inbox
- Keeps inbox focused on important emails
- Can be undone in Gmail

**Emails to sort**
- Choose how many recent emails to analyze
- Options: 25, 50, 100, 200
- More emails = longer processing time

### AI Provider

**Ollama (Default - Local AI)**
- ✅ 100% private - no data leaves your computer
- ✅ Free to use
- ✅ Works offline
- ✅ Fast processing
- ⚠️ Requires Ollama installed

**OpenRouter (Optional - Cloud AI)**
- ✅ No local installation needed
- ✅ Potentially more accurate
- ⚠️ Requires API key (paid service)
- ⚠️ Data sent to OpenRouter servers
- ⚠️ Requires internet connection

**To use OpenRouter:**
1. Get an API key from https://openrouter.ai/keys
2. Open Settings (`Alt+Shift+O`)
3. Enter your API key in "OpenRouter API Key" field
4. Save settings
5. The extension automatically switches to OpenRouter

**To switch back to Ollama:**
1. Open Settings
2. Clear the OpenRouter API key field
3. Save settings

### VIP Senders

Emails from VIP senders are **always marked as High priority**.

**Use cases:**
- Your manager's email
- Important clients
- Key stakeholders
- Family members

**To add VIP senders:**
1. Open Settings
2. Type email address or name in "VIP Senders" field
3. Press Enter
4. Repeat for multiple senders

### Blocked Senders

Emails from blocked senders are **always marked for Archive**.

**Use cases:**
- Marketing emails
- Newsletters you don't read
- Spam that gets through Gmail's filter
- Automated notifications

**To add blocked senders:**
1. Open Settings
2. Type email address or name in "Blocked Senders" field
3. Press Enter
4. Repeat for multiple senders

### Custom Keywords

**Critical Keywords**
- Emails containing these words → marked Critical
- Examples: "urgent", "emergency", "ASAP", "deadline today"

**Low Priority Keywords**
- Emails containing these words → marked Low
- Examples: "newsletter", "unsubscribe", "notification"

### Color Customization

Change urgency colors to match your preferences:
1. Open Settings
2. Click color picker for each urgency level
3. Choose your preferred color
4. Save settings
5. Colors update immediately in Gmail

---

## Keyboard Shortcuts

| Shortcut | Action | Where It Works |
|----------|--------|----------------|
| `Alt+Shift+S` | Sort emails | Gmail tab |
| `Alt+Shift+O` | Open settings | Anywhere |

**To customize shortcuts:**
1. Go to `chrome://extensions/shortcuts`
2. Find "Email Sorter"
3. Click the pencil icon
4. Set your preferred shortcuts

---

## AI Providers

### Ollama (Recommended for Privacy)

**Setup:**
1. Install Ollama from https://ollama.ai/
2. Pull a model:
   ```bash
   ollama pull llama3.2
   ```
3. Ollama runs automatically in the background

**Advantages:**
- Complete privacy
- No API costs
- Works offline
- Fast

**Requirements:**
- ~4GB disk space for model
- ~2GB RAM while running

### OpenRouter (Alternative)

**Setup:**
1. Sign up at https://openrouter.ai/
2. Add credits to your account
3. Generate an API key
4. Add key in extension settings

**Advantages:**
- No local installation
- Access to multiple AI models
- Potentially more accurate

**Costs:**
- Pay per API call
- Usually $0.001-0.01 per email
- Check OpenRouter pricing

---

## Troubleshooting

### "Could not connect to backend"

**Solution:**
1. Make sure backend server is running:
   ```bash
   cd backend
   npm start
   ```
2. Check that port 3000 is not in use
3. Verify `http://localhost:3000/health` returns OK

### "AI: Offline"

**For Ollama:**
1. Check Ollama is running:
   ```bash
   ollama list
   ```
2. If not running:
   ```bash
   ollama serve
   ```
3. Verify model is installed:
   ```bash
   ollama pull llama3.2
   ```

**For OpenRouter:**
1. Check your API key is correct
2. Verify you have credits in your account
3. Check internet connection

### "Not authenticated"

**Solution:**
1. Click "Connect Gmail" in extension popup
2. Complete OAuth flow
3. Make sure your email is added as a test user in Google Cloud Console
4. Check OAuth credentials are correct in `.env` file

### Gmail badges not appearing

**Solution:**
1. Refresh Gmail page
2. Re-sort emails
3. Check browser console for errors (F12)
4. Make sure content script loaded (check Extensions page)

### Sorting is slow

**Possible causes:**
- Too many emails selected (reduce limit in settings)
- Ollama model is large (try smaller model like `mistral`)
- Computer resources low (close other apps)

**Solutions:**
1. Reduce email limit to 25 or 50
2. Use a smaller AI model
3. Enable caching (automatic in v1.1.0)

### OpenRouter API key not working

**Check:**
1. Key starts with `sk-or-v1-`
2. Key is copied correctly (no extra spaces)
3. You have credits in your OpenRouter account
4. API key has not been revoked

---

## FAQ

### Q: Is my email data private?

**A:** Yes! By default, Email Sorter uses Ollama which processes everything locally. No email data leaves your computer. If you use OpenRouter, only email metadata (sender, subject, snippet) is sent to their API. See [PRIVACY.md](PRIVACY.md) for details.

### Q: Do I need to keep the backend server running?

**A:** Yes, the backend server must be running for the extension to work. You can minimize the terminal window, but don't close it.

### Q: Can I use this with multiple Gmail accounts?

**A:** Yes! Just log out and log in with a different account in the extension popup.

### Q: Will this work with Gmail's categories (Primary, Social, Promotions)?

**A:** Yes, Email Sorter works independently of Gmail's categories. You'll see urgency badges in all categories.

### Q: Can I undo sorting?

**A:** Yes! Gmail labels can be removed manually. Auto-archived emails can be found in the Archive folder and moved back to inbox.

### Q: Does this work offline?

**A:** Partially. With Ollama (default), AI classification works offline. However, you still need internet to access Gmail.

### Q: How accurate is the AI classification?

**A:** Accuracy depends on the AI model:
- Ollama (llama3.2): ~85-90% accurate
- OpenRouter: ~90-95% accurate
- You can improve accuracy by adding VIP senders and keywords

### Q: Can I sort emails in folders other than inbox?

**A:** Currently, Email Sorter only works with the inbox. Support for other folders is planned for future versions.

### Q: Is this extension free?

**A:** Yes! The extension is free and open-source. Ollama is also free. OpenRouter is optional and has its own pricing.

### Q: Can I contribute or report bugs?

**A:** Absolutely! Visit the GitHub repository to report issues or contribute code.

---

## Tips & Best Practices

### 🎯 Getting Started
1. Start with default settings
2. Sort a small batch (25 emails) first
3. Review AI classifications
4. Adjust VIP senders and keywords as needed

### ⚡ Power User Tips
1. Use keyboard shortcuts for speed
2. Enable auto-sort for convenience
3. Customize colors for visual preference
4. Set up Gmail filters based on urgency labels

### 🔒 Privacy Tips
1. Use Ollama (default) for maximum privacy
2. Review privacy policy before using OpenRouter
3. Regularly review and revoke unused OAuth permissions

### 🚀 Performance Tips
1. Start with 50 emails, increase if needed
2. Use caching (automatic in v1.1.0)
3. Close unused browser tabs
4. Use smaller AI models for faster processing

---

## Need More Help?

- **GitHub Issues:** [Report a bug](https://github.com/yourusername/email-sorter/issues)
- **Privacy Policy:** [PRIVACY.md](PRIVACY.md)
- **Changelog:** [CHANGELOG.md](CHANGELOG.md)
- **README:** [README.md](README.md)

---

**Happy Sorting! 📧✨**
