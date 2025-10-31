// Simple ping/pong for connection testing
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'ping') {
      sendResponse({pong: true});
      return;
    }
    
    if (request.action === 'sendBulkMessages') {
      handleBulkMessages(request).then(response => {
        sendResponse(response);
      });
      return true; // Keep channel open for async response
    }
  });
  
  async function handleBulkMessages(data) {
    try {
      const { contacts, message, imageFile, delay } = data;
      console.log(`🚀 Starting bulk messaging for ${contacts.length} contacts`);
      
      for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        const personalizedMessage = message.replace('{name}', contact.name || 'there');
        
        console.log(`📱 Processing ${i + 1}/${contacts.length}: ${contact.number}`);
        
        try {
          // Use WhatsApp Web's internal API
          const success = await sendWhatsAppMessage(contact.number, personalizedMessage, imageFile);
          
          if (success) {
            console.log(`✅ Sent to ${contact.number}`);
          } else {
            console.log(`⚠️  Failed to send to ${contact.number}`);
          }
          
          if (i < contacts.length - 1) {
            await sleep(delay * 1000);
          }
          
        } catch (error) {
          console.error(`❌ Error with ${contact.number}:`, error);
        }
      }
      
      return {success: true, sent: contacts.length};
      
    } catch (error) {
      return {success: false, error: error.message};
    }
  }
  
  async function sendWhatsAppMessage(number, message, imageFile) {
    try {
      // Method 1: Use WhatsApp Web's internal Store API (most reliable)
      if (window.Store && window.Store.Chat && window.Store.Chat.find) {
        return await sendUsingStoreAPI(number, message, imageFile);
      }
      
      // Method 2: Use URL navigation
      return await sendUsingURL(number, message, imageFile);
      
    } catch (error) {
      console.error('Send message error:', error);
      return false;
    }
  }
  
  async function sendUsingStoreAPI(number, message, imageFile) {
    try {
      // Find chat using Store API
      const chat = await window.Store.Chat.find(number + '@c.us');
      
      if (!chat) {
        console.log(`❌ Chat not found for ${number}`);
        return false;
      }
      
      // Send text message
      await chat.sendMessage(message);
      
      // Send image if provided
      if (imageFile) {
        const mediaBlob = await fetch(imageFile).then(r => r.blob());
        await chat.sendMessage(mediaBlob, {caption: message});
      }
      
      return true;
      
    } catch (error) {
      console.log('Store API failed, trying URL method:', error);
      return await sendUsingURL(number, message, imageFile);
    }
  }
  
  async function sendUsingURL(number, message, imageFile) {
    try {
      // Navigate to chat URL
      const chatUrl = `https://web.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(message)}`;
      
      // Create invisible iframe to send message
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = chatUrl;
      
      document.body.appendChild(iframe);
      
      // Wait for navigation to complete
      await sleep(3000);
      
      // Remove iframe
      document.body.removeChild(iframe);
      
      return true;
      
    } catch (error) {
      console.error('URL method failed:', error);
      return false;
    }
  }
  
  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  // Try to access WhatsApp Web's internal Store API
  function initializeStoreAPI() {
    // Wait for WhatsApp to load its internal APIs
    const checkInterval = setInterval(() => {
      if (window.Store && window.Store.Chat) {
        console.log('✅ WhatsApp Store API available');
        clearInterval(checkInterval);
      } else {
        // Try to expose Store API if it exists
        const webpackExports = Object.values(window.webpackChunkwhatsapp_web_client || {})
          .flat()
          .find(module => module?.exports?.Chat && module?.exports?.Msg);
        
        if (webpackExports) {
          window.Store = webpackExports.exports;
          console.log('✅ Exposed WhatsApp Store API');
          clearInterval(checkInterval);
        }
      }
    }, 1000);
    
    // Stop checking after 10 seconds
    setTimeout(() => clearInterval(checkInterval), 10000);
  }
  
  // Initialize when loaded
  initializeStoreAPI();
  console.log('🚀 WhatsApp Bulk Messenger content script loaded');