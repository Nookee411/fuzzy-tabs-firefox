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
  if (command === "toggle-tabs") {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    const activeTab = tabs[0];
    
    if (activeTab) {
      await sendMessageToContentScript(activeTab.id, { action: 'toggle-tabs' });
    }
  }
});

browser.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  if (message.action === 'get-tabs') {
    try {
      const tabs = await browser.tabs.query({});
      sendResponse(tabs);
    } catch (error) {
      console.error('Error getting tabs:', error);
      sendResponse([]);
    }
    return true;
  }
  
  if (message.action === 'switch-tab') {
    try {
      await browser.tabs.update(message.tabId, { active: true });
      await browser.windows.update(message.windowId, { focused: true });
    } catch (error) {
      console.error('Error switching to tab:', error);
    }
  }
});
