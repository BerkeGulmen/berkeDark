/* Once, right after the installation, open the page that asks whether words may be coloured too. Version 2.0 asked it for
   claude.ai alone, so after the update from there it is asked once more, for all sites. Nothing else runs here. */
chrome.runtime.onInstalled.addListener(({ reason, previousVersion }) => {
  if (reason === 'install' || previousVersion === '2.0') chrome.tabs.create({ url: 'welcome.html' });
});
