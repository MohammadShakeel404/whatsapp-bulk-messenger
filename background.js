// Inject content script programmatically when needed
chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
    if (request.action === 'injectContentScript') {
      try {
        // Find WhatsApp Web tab
        const tabs = await chrome.tabs.query({url: 'https://web.whatsapp.com/*'});
        
        if (tabs.length === 0) {
          sendResponse({success: false, error: 'WhatsApp Web not found'});
          return;
        }
        
        const tab = tabs[0];
        
        // Check if content script is already injected
        try {
          await chrome.tabs.sendMessage(tab.id, {action: 'ping'});
          sendResponse({success: true, alreadyInjected: true});
          return;
        } catch (e) {
          // Content script not injected yet, continue
        }
        
        // Inject content script
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
        
        console.log('✅ Content script injected successfully');
        sendResponse({success: true, injected: true});
        
      } catch (error) {
        console.error('❌ Failed to inject content script:', error);
        sendResponse({success: false, error: error.message});
      }
    }
    return true;
  });
  
  // Handle extension icon click
  chrome.action.onClicked.addListener(async () => {
    try {
      const tabs = await chrome.tabs.query({url: 'https://web.whatsapp.com/*'});
      if (tabs.length === 0) {
        // Open WhatsApp Web if not open
        chrome.tabs.create({url: 'https://web.whatsapp.com'});
      }
    } catch (error) {
      console.error('Error handling icon click:', error);
    }
  });