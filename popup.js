let contacts = [];
let imageFile = null;

// Initialize on load
document.addEventListener('DOMContentLoaded', async function() {
    // Check if WhatsApp Web is open and inject content script
    await initializeExtension();
});

async function initializeExtension() {
    try {
        // First, inject content script if needed
        const response = await chrome.runtime.sendMessage({action: 'injectContentScript'});
        
        if (response.success) {
            showStatus('✅ Extension ready!', 'success');
        } else {
            showStatus('❌ ' + (response.error || 'Failed to initialize'), 'error');
        }
    } catch (error) {
        console.error('Initialization error:', error);
        showStatus('❌ Extension error: ' + error.message, 'error');
    }
}

// File upload handling
document.getElementById('fileInput').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const content = e.target.result;
                if (file.name.endsWith('.csv')) {
                    contacts = parseCSV(content);
                } else {
                    contacts = parseExcel(content);
                }
                updateContactCount();
                showStatus(`✅ Loaded ${contacts.length} contacts from file`, 'success');
            } catch (error) {
                showStatus('❌ Error reading file: ' + error.message, 'error');
            }
        };
        reader.readAsText(file);
    }
});

// Manual contact input
document.getElementById('manualContacts').addEventListener('input', function(e) {
    const lines = e.target.value.split('\n').filter(line => line.trim());
    contacts = lines.map(line => {
        const parts = line.trim().split(',');
        return {
            number: parts[0].trim(),
            name: parts[1] ? parts[1].trim() : ''
        };
    });
    updateContactCount();
});

// Image handling
document.getElementById('imageInput').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            imageFile = e.target.result;
            showStatus(`📷 Image selected: ${file.name}`, 'info');
        };
        reader.readAsDataURL(file);
    }
});

// Send button
document.getElementById('sendButton').addEventListener('click', sendMessages);

function parseCSV(content) {
    const lines = content.split('\n').filter(line => line.trim());
    const contacts = [];
    
    for (let line of lines) {
        const parts = line.split(',').map(part => part.trim());
        let number = parts[0].replace(/[^\d]/g, '');
        
        if (!number.startsWith('91') && number.length === 10) {
            number = '91' + number;
        }
        
        contacts.push({
            number: number,
            name: parts[1] || ''
        });
    }
    return contacts;
}

function parseExcel(content) {
    return parseCSV(content);
}

function updateContactCount() {
    document.getElementById('contactCount').textContent = `${contacts.length} contacts loaded`;
}

function showStatus(message, type) {
    const statusEl = document.getElementById('status');
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.style.display = 'block';
    
    setTimeout(() => {
        statusEl.style.display = 'none';
    }, 5000);
}

async function sendMessages() {
    const message = document.getElementById('message').value.trim();
    const delay = parseInt(document.getElementById('delay').value) || 3;

    if (contacts.length === 0) {
        showStatus('❌ Please add contacts first', 'error');
        return;
    }

    if (!message) {
        showStatus('❌ Please enter a message', 'error');
        return;
    }

    // Check if WhatsApp Web is open
    const tabs = await chrome.tabs.query({url: 'https://web.whatsapp.com/*'});
    if (tabs.length === 0) {
        showStatus('❌ Please open WhatsApp Web first (web.whatsapp.com)', 'error');
        return;
    }

    const sendButton = document.getElementById('sendButton');
    sendButton.disabled = true;
    sendButton.textContent = '⏳ Sending...';

    try {
        // Ensure content script is injected
        await chrome.runtime.sendMessage({action: 'injectContentScript'});
        
        // Wait a bit for injection to complete
        await sleep(1000);
        
        // Send message to content script
        const response = await chrome.tabs.sendMessage(tabs[0].id, {
            action: 'sendBulkMessages',
            contacts: contacts,
            message: message,
            imageFile: imageFile,
            delay: delay
        });

        if (response && response.success) {
            showStatus(`✅ Bulk messages sent successfully! Sent ${contacts.length} messages.`, 'success');
        } else {
            showStatus('❌ ' + (response?.error || 'Failed to send messages'), 'error');
        }
        
    } catch (error) {
        console.error('Send messages error:', error);
        showStatus('❌ Error: ' + error.message, 'error');
    } finally {
        sendButton.disabled = false;
        sendButton.textContent = '🚀 Send Bulk Messages';
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}