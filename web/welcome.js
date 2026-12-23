/* The page with the one question. Its texts are in _locales, the answer is kept in this browser as "words". */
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

function show(words) {
  main.classList.toggle('on', words === true);
  for (const answer in buttons) buttons[answer].setAttribute('aria-pressed', String(words) === answer);
  document.getElementById('state').textContent = words === undefined ? '' : text(words ? 'welcomeIsOn' : 'welcomeIsOff');
}

for (const answer in buttons) buttons[answer].addEventListener('click', () => chrome.storage.local.set({ words: answer === 'true' }));
chrome.storage.onChanged.addListener(({ words }) => { if (words) show(words.newValue); });
chrome.storage.local.get('words', ({ words }) => show(words));
