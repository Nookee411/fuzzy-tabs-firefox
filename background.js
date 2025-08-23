browser.browserAction.onClicked.addListener(() => {
  browser.browserAction.openPopup();
});

browser.commands.onCommand.addListener((command) => {
  if (command === "_execute_browser_action") {
    browser.browserAction.openPopup();
  }
});
