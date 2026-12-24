/* The page with the one question. Its texts are in _locales. The answer is kept in this browser twice: as "chats" for all sites
   that berkeDark reads on, and as "words" for claude.ai, the only one the question was about in version 2.0. */
const text = name => chrome.i18n.getMessage(name);
const main = document.querySelector('main'), buttons = { true: document.getElementById('yes'), false: document.getElementById('no') };

document.documentElement.lang = text('language');
document.title = text('name');
for (const element of document.querySelectorAll('[data-text]')) element.textContent = text(element.dataset.text);

/* In the sample "[number 90]" stands for a number, and so on. */
for (const element of document.querySelectorAll('[data-sample]')) {
  for (const [, kind, word, plain] of text(element.dataset.sample).matchAll(/\[(number|date|path) ([^\]]+)\]|([^[]+)/g)) {
    if (plain) element.append(plain);
    else element.append(Object.assign(document.createElement('i'), { className: kind, textContent: word }));
  }
}

async function show() {
  const { chats, words } = await chrome.storage.local.get(['chats', 'words']);
  main.classList.toggle('on', chats === true);
  for (const answer in buttons) buttons[answer].setAttribute('aria-pressed', String(chats) === answer);
  const state = chats !== undefined ? (chats ? 'welcomeIsOn' : 'welcomeIsOff') : words ? 'welcomeIsOnlyClaude' : null;
  document.getElementById('state').textContent = state ? text(state) : '';
}

for (const answer in buttons) buttons[answer].addEventListener('click', () => chrome.storage.local.set({ chats: answer === 'true', words: answer === 'true' }));
chrome.storage.onChanged.addListener(show);
show();
