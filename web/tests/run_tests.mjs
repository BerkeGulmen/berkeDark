/*
 * Tests of berkeDark on claude.ai: node web/tests/run_tests.mjs
 *
 * They need Node 22 or later, openssl and Chromium (another program of that kind: CHROMIUM=name). A separate Chromium
 * without a window and with an empty profile loads the folder above. A small server on this computer plays claude.ai with
 * page.html, under a policy as strict as the site's. Every other address is cut off.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), PACKAGE = dirname(HERE);
const ROOM = mkdtempSync(join(tmpdir(), 'berkedark-web-'));
const sleep = milliseconds => new Promise(done => setTimeout(done, milliseconds));

/* ------------------------------------------------------------------ what the script has to find */

/* a paragraph of a reply -> the marks in it, in the order of the text */
const WORDS = [
  ['Gone by 200 metres, 3.5% at (90) m.', 'number 200 | number 3.5% | number 90'],
  ['On 2026-12-23 at 16:05, or 16:05:30.', 'date 2026-12-23 | date 16:05 | date 16:05:30'],
  ['1,000 or 0-200 or 5–8, 17’de, 2.0.1', 'number 1,000 | number 0-200 | number 5–8 | number 17 | number 2.0.1'],
  ['x86, v2, 10px and 3rd are words', ''],
  ['1. a number at the start with a point is a list’s', ''],
  ['in <code>src/light.py:12</code> with <code>k = 0.5</code>', 'path src/light.py:12'],
  ['<code>m/s</code>, <code>/tmp</code>, <code>README.md</code>, <code>a/b/c</code>, <code>e.g.</code>', 'path /tmp | path README.md | path a/b/c'],
  ['<a href="#">https://example.org/sea</a> and <a href="#">tide tables</a>', 'link-bare https://example.org/sea'],
  ['<strong>Red:</strong> gone within 10 m', 'label Red: | number 10'],
  ['<strong>A line that is bold from end to end</strong>', 'heading-line A line that is bold from end to end'],
  ['Gone in 1969? “2,000”, he said, or «7»… „1984“', 'number 1969 | number 2,000 | number 7 | number 1984'],
  ['<code>console.log</code>, <code>process.env</code>, <code>self.d</code>, <code>MM/DD/YYYY</code>, <code>app.log</code>, <code>math.h</code>, <code>logger.py</code>', 'path app.log | path math.h | path logger.py'],
  ['Gone by 200<a href="#">1</a> and 3.5%<a href="#">2</a>.', 'number 200 | number 3.5%'],
];
/* a block of shell code -> its parts */
const COMMANDS = [
  ['cd /tmp/sea && python3 light.py --depth 90 "open sea" | tail -n 3 > out.txt',
    'name cd | path /tmp/sea | operator && | name python3 | path light.py | option --depth | number 90 | string "open sea" | operator | | name tail | option -n | number 3 | operator > | path out.txt'],
  ['mkdir -p /tmp/sea; echo done # note', 'name mkdir | option -p | path /tmp/sea | operator ; | name echo | comment # note'],
  ['A=1 B="x y" make 2>&1 && ls $HOME', 'variable A=1 | variable B= | string "x y" | name make | number 2 | operator >& | number 1 | operator && | name ls | variable $HOME'],
  ["cat <<'END' > a.txt\nfirst line\n  END\necho ok", "name cat | operator << | string 'END' | operator > | path a.txt | name echo"],
  ['for f in *.c; do gcc $f \\\n  -o out/x; done', 'name for | operator ; | name do | name gcc | variable $f | option -o | path out/x | operator ; | name done'],
  ['$ npm install\nadded 12 packages', 'operator $ | name npm'],
  ['# Install\n$ docker run \\\n  -d nginx\n5f3a done', 'operator $ | name docker | option -d'],
  ['me@sea:~/a$ ls -l\ntotal 12', 'operator $ | name ls | option -l'],
  ['[me@sea ~]$ ls -l\ntotal 12', 'operator $ | name ls | option -l'],
  ['(venv) $ pip install light\nCollecting light', 'operator $ | name pip'],
  ["cat <<'END OF TEXT' > a.txt\nfirst line\nEND OF TEXT\necho ok", "name cat | operator << | string 'END OF TEXT' | operator > | path a.txt | name echo"],
  ["echo $'it\\'s dark' && ls -l /tmp", "name echo | operator $ | string 'it\\'s dark' | operator && | name ls | option -l | path /tmp"],
  ['cat > run.sh <<-EOF\n$ not a prompt\nEOF\nls', 'name cat | operator > | path run.sh | operator <<- | name ls'],
  ["grep 'a\\' b.txt; echo \"x \\\" y\" c\\ d", `name grep | string 'a\\' | path b.txt | operator ; | name echo | string "x \\" y"`],
  ['echo $((1 << 2))\nls /tmp', 'name echo | operator $ | operator (( | name 1 | operator << | number 2 | operator )) | name ls | path /tmp'],
];

/* a line of code -> its parts. "(#cc7bf4 from)" is a word in the colour that the site gives it; the rest has none. */
const CODES = [
  ['(#cc7bf4 from) sea (#cc7bf4 import) Light', 'keyword from | keyword import'],
  ['(#818898 // depth, light)', 'comment // depth, light'],
  ['(#70b8ff place)((#9be963 "lamp"), (#5eeded -16), {(#f47b85 seed): (#5eeded 41)});', 'function-call place | punctuation ( | string "lamp" | punctuation , | number -16 | punctuation , | punctuation { | property-key seed | punctuation : | number 41 | punctuation });'],
  ['(#cc7bf4 function) (#70b8ff dive)((#f7ab5f depth)) { (#cc7bf4 return) (#5eeded null); }', 'keyword function | function-definition dive | punctuation ( | parameter depth | punctuation ) | punctuation { | keyword return | constant-language null | punctuation ; | punctuation }'],
];

/* ------------------------------------------------------------------ the browser and the server */

execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=claude.ai',
  '-keyout', join(ROOM, 'key.pem'), '-out', join(ROOM, 'cert.pem')], { stdio: 'ignore' });
const page = readFileSync(join(HERE, 'page.html'), 'utf8'), asked = new Set();
const server = createServer({ key: readFileSync(join(ROOM, 'key.pem')), cert: readFileSync(join(ROOM, 'cert.pem')) }, (request, reply) => {
  const { searchParams, pathname } = new URL(request.url, 'https://claude.ai');
  asked.add(request.headers.host + request.url.split('?')[0]);
  reply.writeHead(200, { 'content-type': 'text/html; charset=utf-8',
    'content-security-policy': "default-src 'none'; font-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'unsafe-inline'" });
  reply.end(pathname === '/plain' ? '<!doctype html><title>A moment</title><h1>One moment, please</h1><p>claude.ai checks something</p>' : page.replace('__MODE__', searchParams.get('mode') || 'dark'));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));

const program = process.env.CHROMIUM || ['chromium', 'chromium-browser'].find(name => { try { execFileSync(name, ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } });
if (!program) { console.log('Chromium was not found. Name it: CHROMIUM=/path/to/chromium node web/tests/run_tests.mjs'); process.exit(2); }
const browser = spawn(program, ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-quic', '--ignore-certificate-errors', '--window-size=1600,900', '--lang=en',
  '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',   // a computer with a mouse
  '--remote-debugging-port=0', `--user-data-dir=${ROOM}/profile`, '--disable-features=DisableLoadExtensionCommandLineSwitch', `--disable-extensions-except=${PACKAGE}`, `--load-extension=${PACKAGE}`,
  `--host-resolver-rules=MAP claude.ai 127.0.0.1:${server.address().port}, MAP other.example 127.0.0.1:${server.address().port}, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`,
  'about:blank'], { stdio: 'ignore', env: { ...process.env, LANGUAGE: 'en' } });
async function end(code) {
  browser.kill();
  server.close();
  await sleep(500);
  rmSync(ROOM, { recursive: true, force: true });
  process.exit(code);
}
setTimeout(() => { console.log('FAILED  the tests did not end within a minute'); end(1); }, 60000).unref();
process.on('uncaughtException', error => { console.log('FAILED  ' + error.message); end(1); });

const portFile = join(ROOM, 'profile/DevToolsActivePort');
while (!existsSync(portFile) || !readFileSync(portFile, 'utf8')) await sleep(100);
const base = 'http://127.0.0.1:' + readFileSync(portFile, 'utf8').split('\n')[0];
const targets = async () => (await fetch(base + '/json')).json();

async function attach(target) {
  const socket = new WebSocket(target.webSocketDebuggerUrl), open = new Map(), errors = [];
  let id = 0;
  await new Promise(done => { socket.onopen = done; });
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) { open.get(message.id)(message); open.delete(message.id); }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise(done => { open.set(++id, done); socket.send(JSON.stringify({ id, method, params })); });
  async function run(work, ...values) {
    const expression = typeof work === 'string' ? work : `(${work})(...${JSON.stringify(values)})`;
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  await send('Page.enable');
  await send('Runtime.enable');
  return { send, run, errors, show: () => send('Page.bringToFront') };
}
async function open(address) {
  const target = await (await fetch(base + '/json/new?about:blank', { method: 'PUT' })).json(), tab = await attach(target);
  await tab.send('Page.navigate', { url: address });
  for (let i = 0; i < 50 && await tab.run('document.readyState') !== 'complete'; i++) await sleep(100);
  await tab.show();
  await sleep(300);
  return tab;
}

/* ------------------------------------------------------------------ the tests */

let bad = 0, good = 0;
function same(what, is, wanted) {
  if (JSON.stringify(is) === JSON.stringify(wanted)) { good++; return; }
  bad++;
  console.log(`FAILED  ${what}\n        is      ${JSON.stringify(is)}\n        wanted  ${JSON.stringify(wanted)}`);
}

/* the marks inside an element, as "number 200 | date 16:05"; the kinds without their domain */
const marksIn = selector => {
  const root = document.querySelector(selector), found = [];
  for (const [name, highlight] of CSS.highlights) {
    for (const { startContainer, startOffset, endContainer, endOffset } of highlight) {
      if (!root.contains(startContainer) || name === 'bd-code-text') continue;
      const before = document.createRange(), own = document.createRange();
      before.setStart(root, 0); before.setEnd(startContainer, startOffset);
      own.setStart(startContainer, startOffset); own.setEnd(endContainer, endOffset);
      found.push([before.toString().length, name.replace(/^bd-(?:prose-|command-|code-)?/, '') + ' ' + own]);
    }
  }
  return found.sort((a, b) => a[0] - b[0]).map(entry => entry[1]).join(' | ');
};
const style = (selector, property, part) => getComputedStyle(document.querySelector(selector), part)[property];

let question;
for (let i = 0; i < 50 && !question; i++) { question = (await targets()).find(target => target.url.endsWith('/welcome.html')); if (!question) await sleep(100); }
same('the page with the question opens after the installation', !!question, true);
question = await attach(question);

const dark = await open('https://claude.ai/chat/1');
const html = await dark.run('document.documentElement.outerHTML');
const look = async tab => [await tab.run(style, 'body', 'backgroundColor'), await tab.run(style, '#first', 'color'), await tab.run(style, '#sent', 'color'), await tab.run(style, '#sent', 'fontStyle'), await tab.run(style, '#input', 'color')];
const LOOK = ['rgb(7, 15, 31)', 'rgb(255, 232, 194)', 'rgb(111, 220, 240)', 'italic', 'rgb(63, 255, 127)'];
same('the look on claude.ai', await look(dark), LOOK);
same('the type comes from the package', await dark.run(async () => { await document.fonts.ready; return [getComputedStyle(document.querySelector('#first')).fontFamily.split(',')[0], [...document.fonts].filter(face => face.family.includes('berkeDark') && face.status === 'loaded').length > 0]; }), ['"berkeDark Mono"', true]);
const box = `(name => { const { left, right, top } = document.getElementById(name).getBoundingClientRect(); return { left, right, top }; })`;
const input = () => dark.run(`(() => { const plus = ${box}('plus'), voice = ${box}('voice'), field = document.getElementById('field');
  const end = field.getBoundingClientRect().right - parseFloat(getComputedStyle(field).paddingRight);
  return [plus.right <= voice.left && voice.left - plus.right < 20, plus.top === voice.top, end <= plus.left]; })()`);
same('the plus sign stands before the other buttons, and words end before it', await input(), [true, true, true]);
await dark.run(() => { document.getElementById('body').dataset.stacked = ''; });
same('with several lines the site\'s own order stays', await dark.run(`${box}('plus').left < 400`), true);
await dark.run(() => { delete document.getElementById('body').dataset.stacked; });
same('the star moves without drawing the page anew', await dark.run(() => { const moves = document.getElementById('star').getAnimations({ subtree: true });
  return [moves.length, moves.every(move => move.effect.getKeyframes().every(frame => 'transform' in frame && !('content' in frame)))]; }), [1, true]);
same('and it does not lengthen the conversation', await dark.run(async () => {
  const star = document.getElementById('star'), place = star.nextSibling, room = document.createElement('div'), heights = new Set();
  room.style = 'height: 60px; overflow: auto';
  room.append(Object.assign(document.createElement('div'), { style: 'height: 100px' }), star);
  document.querySelector('main').append(room);
  for (let i = 0; i < 14; i++) { heights.add(room.scrollHeight); await new Promise(done => setTimeout(done, 100)); }
  place.before(star);
  room.remove();
  return heights.size;
}), 1);
same('a list in a card keeps the shape that the site gave it', [await dark.run(style, '#choices', 'paddingInlineStart'), await dark.run(() => getComputedStyle(document.getElementById('item').parentElement).paddingInlineStart !== '0px')], ['0px', true]);
same('the same between the words of a reply', await dark.run(style, '#inside', 'paddingInlineStart'), '0px');
same('rules of the site that are read later do not win', await dark.run(() => [getComputedStyle(document.documentElement).getPropertyValue('--cds-gray-500') !== '#123456', getComputedStyle(document.getElementById('plain')).color]), [true, 'rgb(255, 232, 194)']);
const BLUE = 'rgb(87, 191, 255)', WHITE = 'rgb(250, 252, 255)', INK = 'rgb(20, 20, 19)', ROSE = 'rgb(255, 92, 124)';
same('titles: on the page, of a dialog, on white paper, in a box that turns dark', await dark.run(() => ['title', 'dialog-title', 'paper-title', 'box-title'].map(id => getComputedStyle(document.getElementById(id)).color)), [BLUE, WHITE, INK, BLUE]);
same('the ring in a filled button has the ink of its words', await dark.run(() => { const [filled, open] = ['ring-filled', 'ring'].map(id => getComputedStyle(document.getElementById(id))); return [filled.color === open.color, open.color]; }), [false, ROSE]);
same('the buttons of your message cover no words', await dark.run(() => document.getElementById('actions').getBoundingClientRect().top >= document.getElementById('sent').getBoundingClientRect().bottom), true);
same('a list can begin with any number', await dark.run(() => [-5, 0, 9, 10, 100, 2024].map(start => {
  const list = Object.assign(document.createElement('ol'), { innerHTML: '<li>x</li>' });
  list.setAttribute('start', start);
  document.getElementById('reply').append(list);
  const { paddingInlineStart, fontSize } = getComputedStyle(list);
  list.remove();
  return Math.round(parseFloat(paddingInlineStart) / parseFloat(fontSize) / .6);
})), [3, 3, 3, 4, 5, 6]);
const mode = (language, name) => dark.run((language, name) => {
  const button = document.getElementById('mode'), before = button.getAttribute('aria-label');
  document.documentElement.lang = language; button.setAttribute('aria-label', name);
  const { color } = getComputedStyle(button);
  document.documentElement.lang = 'en'; button.setAttribute('aria-label', before);
  return color;
}, language, name);
same('the colour of a mode is read from its English name only', [await mode('en-US', 'Bypass permissions'), await mode('en', 'Auto'), await mode('fr', 'Contourner les autorisations') === await mode('en', 'Ask')], [ROSE, 'rgb(255, 210, 92)', true]);
for (let i = 0; i < 12 && await dark.run('document.activeElement.id') !== 'bubble'; i++) for (const type of ['rawKeyDown', 'keyUp']) await dark.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
same('what the keyboard stands on has a blue ring', await dark.run(() => [document.activeElement.id, getComputedStyle(document.activeElement).boxShadow]), ['bubble', 'rgb(63, 127, 255) 0px 0px 0px 2px']);
for (let i = 0; i < 9 && await dark.run('document.activeElement.id') !== 'pressed'; i++) for (const type of ['rawKeyDown', 'keyUp']) await dark.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
same('also on a pressed button, whose own frame gives way', await dark.run(() => [document.activeElement.id, getComputedStyle(document.activeElement).boxShadow, getComputedStyle(document.getElementById('paint')).boxShadow]), ['pressed', 'rgb(63, 127, 255) 0px 0px 0px 2px', 'none']);
const plain = await open('https://claude.ai/plain');
same('a page that is not the app stays as it is', [await plain.run(style, 'body', 'backgroundColor'), await plain.run(style, 'h1', 'color'), await plain.run(style, 'html', 'colorScheme'), await plain.run(style, 'body', 'content', '::after')], ['rgba(0, 0, 0, 0)', 'rgb(0, 0, 0)', 'normal', 'none']);
await dark.show();
same('nothing is marked before the answer', await dark.run('CSS.highlights.size'), 0);

await question.show();
await question.run(() => document.getElementById('yes').click());
await sleep(300);
same('the answer is kept', await question.run(() => chrome.storage.local.get()), { words: true });
await dark.show();
await sleep(500);
same('numbers in a reply', await dark.run(marksIn, '#reply'), 'number 200 | number 1000');
same('a row of a tool', await dark.run(marksIn, '#row'), 'count 13 | path light.py');
same('your message is not read', await dark.run(marksIn, '#sent'), '');
same('the input is not read', await dark.run(marksIn, '#input'), '');
same('the page stays as it was', await dark.run('document.documentElement.outerHTML') === html, true);

/* new text, as when a reply is being written */
await dark.run(cases => {
  for (const [i, words] of cases.entries()) {
    const paragraph = document.createElement('p');
    paragraph.id = 'words' + i;
    paragraph.innerHTML = words;
    document.querySelector('#reply').append(paragraph);
  }
}, WORDS.map(entry => entry[0]));
await dark.run(cases => {
  for (const [i, command] of cases.entries()) {
    const group = document.createElement('div');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'bash code');
    group.innerHTML = '<pre><code></code></pre>';
    group.firstChild.id = 'command' + i;
    group.querySelector('code').textContent = command;
    document.querySelector('#reply').append(group);
  }
}, COMMANDS.map(entry => entry[0]));
/* The site puts a styled element around all of the code, and lines of their own only into some blocks. */
await dark.run(cases => {
  for (const [i, line] of cases.entries()) for (const hasLines of [true, false]) {
    const group = document.createElement('div');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'python code');
    group.innerHTML = '<pre><span style="color: #eaecf0"><code style="color: #eaecf0"></code></span></pre>';
    group.firstChild.id = (hasLines ? 'lines' : 'code') + i;
    const words = line.replace(/\((#\w{6}) (".*?"|[^)]*)\)/g, '<span style="color: $1">$2</span>');
    group.querySelector('code').innerHTML = hasLines ? `<span data-code-line-group>${words}</span>` : words;
    document.querySelector('#reply').append(group);
  }
}, CODES.map(entry => entry[0]));
await sleep(900);
for (const [i, [words, wanted]] of WORDS.entries()) same('words: ' + words, await dark.run(marksIn, '#words' + i), wanted);
for (const [i, [command, wanted]] of COMMANDS.entries()) same('command: ' + command, await dark.run(marksIn, '#command' + i), wanted);
const comeTo = async id => { await dark.run(id => document.getElementById(id).scrollIntoView(), id); await sleep(600); };
await comeTo('lines0');
for (const [i, [line, wanted]] of CODES.entries()) for (const place of ['lines', 'code']) same(`code (${place}): ${line}`, await dark.run(marksIn, `#${place}${i}`), wanted);

/* Colours by a variable tell nothing about a word; lines without a box of their own; cells beside the screen. */
await dark.run(() => {
  const add = (id, inner) => document.querySelector('#reply').append(Object.assign(document.createElement('div'), { id, innerHTML: inner }));
  const words = ['import', '"text"', '42'].map(word => `<span style="color: rgb(from var(--ink) r g b)">${word}</span>`).join(' ');
  add('by-variable', `<div role="group" aria-label="python code"><pre><span data-code-line-group>${words}</span></pre></div>`);
  add('no-box', '<div role="group" aria-label="python code"><pre><span data-code-line-group style="display: contents"><span style="color: #cc7bf4">import</span> sea</span></pre></div>');
  add('wide', `<div style="width: 400px; overflow-x: auto"><table><tr>${'<td><div style="width: 180px">7</div></td>'.repeat(12)}</tr></table></div>`);
});
await comeTo('by-variable');
same('a colour that is a variable: the word itself decides', await dark.run(marksIn, '#by-variable'), 'keyword import | string "text" | number 42');
same('a line of code without a box of its own', await dark.run(marksIn, '#no-box'), 'keyword import');
const cells = (await dark.run(marksIn, '#wide')).split(' | ').length;
same('cells close beside the screen are marked, those far away are not', cells > 3 && cells < 9, true);
await comeTo('reply');

await dark.run(() => { document.querySelector('#first').firstChild.data = 'Most of the light is gone by 250 metres, at 12:30.'; });
await sleep(300);
same('changed words are marked again', await dark.run(marksIn, '#first'), 'number 250 | date 12:30');

await dark.run(() => CSS.highlights.clear());
await dark.run(() => { document.querySelector('#first').firstChild.data = 'Most of the light is gone by 260 metres.'; });
await sleep(300);
same('marks that the page has cleared come back', [await dark.run(marksIn, '#first'), await dark.run(marksIn, '#cell')], ['number 260', 'number 1000']);
await dark.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
await sleep(200);
same('no marks under the colours of a contrast theme', await dark.run('CSS.highlights.size'), 0);
await dark.send('Emulation.setEmulatedMedia', { features: [] });
await sleep(200);
same('and with the usual colours they are there again', await dark.run(marksIn, '#first'), 'number 260');

/* In a very long reply only the paragraphs near the screen carry marks. */
await dark.run(() => {
  const long = document.createElement('div');
  long.id = 'long';
  for (let i = 0; i < 1500; i++) long.append(Object.assign(document.createElement('p'), { textContent: 'A line of 5 words.' }));
  document.querySelector('#reply').append(long);
});
await sleep(900);
const many = await dark.run(() => [...CSS.highlights.get('bd-prose-number')].filter(({ startContainer }) => document.getElementById('long').contains(startContainer)).length);
same('a long reply carries few marks at a time', many < 150, true);
await dark.run(() => document.querySelector('#long p:last-child').scrollIntoView());
await sleep(700);
same('its end is marked when it comes close, its beginning no more', [await dark.run(marksIn, '#long p:last-child'), await dark.run(marksIn, '#long p:first-child')], ['number 5', '']);
await dark.run(() => { document.getElementById('long').remove(); scrollTo(0, 0); });
await sleep(400);

/* The same for a command that is one single piece. */
await dark.run(() => {
  const group = document.createElement('div');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'bash code');
  group.innerHTML = '<pre id="high"><code></code></pre>';
  group.querySelector('code').textContent = 'echo "a b" | tail -n 3 > out.txt # note\n'.repeat(1500);
  document.querySelector('#reply').append(group);
});
await dark.run(() => document.getElementById('high').scrollIntoView());
await sleep(700);
const spots = () => dark.run(() => { const text = document.getElementById('high').firstChild.firstChild, found = [];
  for (const [name, highlight] of CSS.highlights) if (name.startsWith('bd-command-')) for (const range of highlight) if (range.startContainer === text) found.push(range.startOffset / text.length);
  return [found.length > 100 && found.length < 3000, Math.min(...found) < .01, Math.max(...found) > .99, Math.max(...found)]; });
const [, , , reach] = await spots();
same('of a very long command the text near the screen is marked', (await spots()).slice(0, 3), [true, true, false]);
await dark.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 2400, deviceScaleFactor: 1, mobile: false });
await sleep(500);
same('and more of it in a higher window', (await spots())[3] > 1.5 * reach, true);
await dark.send('Emulation.clearDeviceMetricsOverride');
await sleep(300);
await dark.run(() => document.getElementById('high').scrollIntoView({ block: 'end' }));
await sleep(700);
same('and its end when that comes close', (await spots()).slice(0, 3), [true, false, true]);
await dark.run(() => { document.getElementById('high').parentElement.remove(); scrollTo(0, 0); });
await sleep(400);

const light = await open('https://claude.ai/chat/2?mode=light');
same('the look when the site is set to Light', await look(light), LOOK);
same('code in your message has the inks of a dark page', await light.run(() => ['ink-keyword', 'ink-plain', 'ink-string'].map(id => getComputedStyle(document.getElementById(id)).color)), ['rgb(204, 123, 244)', 'rgb(234, 236, 240)', 'rgb(155, 233, 99)']);
same('dark words become light, red words stay red', [await light.run(style, '#ink', 'color'), await light.run(style, '#red', 'color')], [LOOK[1], 'rgb(204, 0, 0)']);
same('a page opened after the answer', await light.run(marksIn, '#reply'), 'number 200 | number 1000');

await question.show();
await question.run(() => document.getElementById('no').click());
await sleep(300);
await dark.show();
await sleep(300);
same('a no takes every mark away', [await dark.run(marksIn, 'body'), await light.run(marksIn, 'body')], ['', '']);
await dark.run(() => { document.querySelector('#first').firstChild.data = 'Again 300 metres.'; });
await sleep(400);
same('after a no nothing new is marked', await dark.run(marksIn, 'body'), '');
await question.run(() => document.getElementById('yes').click());
await dark.show();
await sleep(500);
same('and a yes brings them back', await dark.run(marksIn, '#first'), 'number 300');

await dark.send('Emulation.setEmulatedMedia', { media: 'print' });
same('printing stays as the site made it', [await dark.run(style, 'body', 'backgroundColor'), await dark.run(style, '#first', 'color')], ['rgb(38, 38, 36)', 'rgb(236, 236, 236)']);
await dark.send('Emulation.setEmulatedMedia', { media: '' });
const other = await open('https://other.example/');
same('another website is not touched', [await other.run(style, 'body', 'backgroundColor'), await other.run(marksIn, 'body')], ['rgb(38, 38, 36)', '']);

const texts = Object.fromEntries(['en', 'tr'].map(code => [code, JSON.parse(readFileSync(join(PACKAGE, '_locales', code, 'messages.json'), 'utf8'))]));
same('both languages have the same texts', Object.keys(texts.tr), Object.keys(texts.en));
same('the question page shows its texts', await question.run(() => [...document.querySelectorAll('[data-text]')].filter(element => !element.textContent).length), 0);

const list = await open('chrome://extensions/');
const own = await list.run(() => new Promise(done => chrome.developerPrivate.getExtensionsInfo({ includeDisabled: true }, all => done(all.map(({ name, state, manifestErrors, runtimeErrors, permissions }) => [name, state, manifestErrors.length, runtimeErrors.length, permissions.simplePermissions.length, permissions.runtimeHostPermissions.hosts.map(host => host.host).join()])))));
same('the browser takes the package without a complaint', own, [['berkeDark', 'ENABLED', 0, 0, 0, 'https://claude.ai/*']]);
same('no error on a page', [...dark.errors, ...light.errors, ...question.errors, ...await dark.run('problems'), ...await light.run('problems')], []);
same('nothing else was asked for', [...asked].filter(address => !/^(?:claude\.ai\/(?:chat\/\d|plain|favicon\.ico)|other\.example\/(?:favicon\.ico)?)$/.test(address)), []);

console.log(bad ? `${bad} of ${bad + good} tests failed` : `all ${good} tests passed`);
await end(bad ? 1 : 0);
