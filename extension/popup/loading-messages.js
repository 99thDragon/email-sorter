// Funny loading messages that rotate
const LOADING_MESSAGES = [
    "\ud83d\udc39 Waking up the hamsters...",
    "\ud83e\udd16 Teaching AI to read emails...",
    "\ud83e\udde0 Consulting the magic 8-ball...",
    "\ud83d\udcda Reading between the lines...",
    "\u2615 Brewing some digital coffee...",
    "\ud83d\udd0d Investigating your inbox...",
    "\ud83c\udfaf Sorting with laser precision...",
    "\ud83e\uddd9 Casting sorting spells...",
    "\ud83d\ude80 Launching email rockets...",
    "\ud83c\udf89 Making your inbox fabulous...",
    "\ud83e\udd13 Putting on smart glasses...",
    "\ud83d\udcac Whispering to the emails...",
    "\ud83c\udfae Leveling up your inbox...",
    "\ud83c\udfa8 Painting urgency colors...",
    "\ud83d\udd2e Predicting email importance..."
];

let currentMessageIndex = 0;
let messageInterval = null;

// Rotate loading messages
function startLoadingMessages() {
    const messageEl = document.getElementById('loading-message');
    currentMessageIndex = 0;

    // Change message every 3 seconds
    messageInterval = setInterval(() => {
        currentMessageIndex = (currentMessageIndex + 1) % LOADING_MESSAGES.length;
        messageEl.textContent = LOADING_MESSAGES[currentMessageIndex];
        messageEl.style.animation = 'none';
        setTimeout(() => {
            messageEl.style.animation = 'fadeInMessage 0.5s ease-in';
        }, 10);
    }, 3000);
}

function stopLoadingMessages() {
    if (messageInterval) {
        clearInterval(messageInterval);
        messageInterval = null;
    }
}

// Export for use in popup.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        LOADING_MESSAGES,
        startLoadingMessages,
        stopLoadingMessages
    };
}
