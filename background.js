browser.browserAction.onClicked.addListener(() => {
  browser.browserAction.openPopup();
});

browser.commands.onCommand.addListener((command) => {
  console.log(command);
  if (command === "_execute_browser_action") {
    browser.browserAction.openPopup();
  }
});

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log(message);
  if (message.action === 'popup-opened') {
    // Handle popup opened
  } else if (message.action === 'popup-closed') {
    // Handle popup closed  
  }
});
