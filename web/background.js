/* Once, right after the installation: open the page that asks whether words may be coloured too. Nothing else runs here. */
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: 'welcome.html' });
});
