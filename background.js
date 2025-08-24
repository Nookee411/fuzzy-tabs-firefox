async function sendMessageToContentScript(tabId, message, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      await browser.tabs.sendMessage(tabId, message);
      return; // Success, exit function
    } catch (error) {
      console.log(`Attempt ${i + 1} failed:`, error.message);
      if (i === retries - 1) {
        console.error('Failed to send message after', retries, 'attempts');
      } else {
        // Wait a bit before retrying
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }
}

browser.commands.onCommand.addListener(async (command) => {
  console.log('Background: Command:', command);
  if (command === "toggle-tabs") {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const activeTab = tabs[0];
    
    if (activeTab) {
      await sendMessageToContentScript(activeTab.id, { action: 'toggle-tabs' });
    }
  }
  if (command === "toggle-tabs-prev") {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const activeTab = tabs[0];
    
    if (activeTab) {
      await sendMessageToContentScript(activeTab.id, { action: 'toggle-tabs-prev' });
    }
  }
});



browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background: Received message:', message);
  
  if (message.action === 'get-tabs') {
    console.log('Background: Getting tabs...');
    browser.tabs.query({}).then(tabs => {
      console.log('Background: Found', tabs.length, 'tabs');
      sendResponse(tabs);
    }).catch(error => {
      console.error('Background: Error getting tabs:', error);
      sendResponse([]);
    });
    return true; // Keep message channel open for async response
  }
  
  if (message.action === 'switch-tab') {
    console.log('Background: Switching to tab:', message.tabId);
    browser.tabs.update(message.tabId, { active: true }).then(() => {
      return browser.windows.update(message.windowId, { focused: true });
    }).catch(error => {
      console.error('Background: Error switching to tab:', error);
    });
  }
  
  if (message.action === 'search-new-tab') {
    console.log('Background: Opening new tab with search:', message.query);
    browser.tabs.create({
      url: `https://www.google.com/search?q=${encodeURIComponent(message.query)}`
    }).catch(error => {
      console.error('Background: Error creating new tab:', error);
    });
  }
});
