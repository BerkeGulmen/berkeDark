/*
 * Tests of berkeDark on GitHub: node web/tests/github_tests.mjs
 *
 * They need what run_tests.mjs needs: Node 22 or later, openssl and Chromium (another program of that kind: CHROMIUM=name).
 * A separate Chromium without a window and with an empty profile loads the folder above. A small server on this computer
 * plays github.com, gist.github.com and other websites with github.html, under a policy as strict as GitHub's. Every other
 * address is cut off.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), PACKAGE = dirname(HERE), PROJECT = dirname(PACKAGE);
const ROOM = mkdtempSync(join(tmpdir(), 'berkedark-github-'));
const sleep = milliseconds => new Promise(done => setTimeout(done, milliseconds));
const read = (...path) => readFileSync(join(...path), 'utf8');

/* ------------------------------------------------------------------ what has to be seen */

/* A colour is named as in berkeDark's pool, never by its number: prose.date is what a date has, "bg:" is a ground, "=" a
   colour of the palette. */
const pool = JSON.parse(read(PROJECT, 'pool/pool.json')), editor = JSON.parse(read(PROJECT, 'themes/berkeDark-color-theme.json'));
const rgb = hex => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const colour = name => name === 'nothing' ? 'rgba(0, 0, 0, 0)' : rgb(pool.palette[name[0] === '=' ? name.slice(1) : name.startsWith('bg:') ? pool.roles[name.slice(3)].bg : pool.roles[name].fg].hex);
/* what berkeDark's theme for VS Code gives to a kind of word */
const inEditor = scope => rgb(editor.tokenColors.findLast(rule => [rule.scope].flat().includes(scope)).settings.foreground);

/* element -> its colour, or the colour of another property, or of "::before" */
const GROUND = 'backgroundColor', EDGE = 'borderInlineStartColor';
const LOOK = {
  'the page': [['body', 'bg:base.background', GROUND], ['#words', 'base.text'], ['#muted', 'base.muted'], ['#link', 'prose.link.text'], ['#title', 'chat.brand'], ['#title-newer', 'chat.brand'], ['body', '=blue', 'borderTopColor', '::after'], ['#h3-link', 'prose.heading.3'], ['#message', 'base.muted'], ['#face', 'bg:base.background', EDGE]],
  'a part of the page with a theme of its own': [['#nested', 'bg:base.background', GROUND], ['#nested', 'base.text'], ['#nested-head', '=address-ground', GROUND], ['#nested-input', 'chat.user.input.text'], ['#nested-hue', '=sky']],
  'tabs': [['#tab', 'ui.tab.active'], ['#tab-other', 'base.text'], ['#filter-chosen', 'chat.suggestion'], ['#filter-chosen', 'nothing', GROUND], ['#side-chosen', 'chat.suggestion'], ['#side-chosen', 'chat.suggestion', EDGE], ['#side-chosen', 'nothing', GROUND], ['#tab-explore', 'ui.tab.active'], ['#tab-explore', 'ui.tab.active', 'borderBottomColor']],
  'dates and numbers': [['#date', 'prose.date'], ['#counter', 'prose.number'], ['#counter', 'nothing', GROUND], ['#number', 'prose.number'], ['#stars', 'prose.number'], ['#stars-words', 'base.muted'], ['#comments', 'prose.number'], ['#comments-words', 'base.muted']],
  'folders and files': [['#folder', 'shell.file.directory'], ['#folder-sign', 'shell.file.directory'], ['#file', 'prose.path']],
  'commits, branches, people, subjects': [['#commit', 'code.constant.user'], ['#branch', 'shell.prompt.branch'], ['#branch', 'nothing', GROUND], ['#person', 'shell.prompt.user'], ['#person-without-page', 'shell.prompt.user'], ['#program', 'shell.prompt.user'], ['#topic', 'prose.label']],
  'states': [['#open', 'status.success', GROUND], ['#merged', 'chat.dialog.option.selected', GROUND], ['#closed', 'status.error', GROUND], ['#draft', 'base.muted', GROUND],
    ['#open', 'bg:base.background'], ['#merged', 'bg:base.background'], ['#closed', 'bg:base.background'], ['#draft', 'bg:base.background'], ['#passed', 'status.success'], ['#failed', 'status.error'], ['#signed', 'status.success', EDGE]],
  'a year of contributions': [['#day-0', '=address-ground', GROUND], ['#day-4', 'status.success', GROUND]],
  'headings': [['#h1', 'prose.heading.1'], ['#h2', 'prose.heading.2'], ['#h3', 'prose.heading.3'], ['#h4', 'prose.heading.4'], ['#h5', 'prose.heading.5'], ['#h6', 'prose.heading.6']],
  'words in a text': [['#text', 'prose.text'], ['#strong', 'prose.strong'], ['#em', 'prose.emphasis'], ['#del', 'prose.strike'], ['#code-word', 'prose.code.inline'], ['#code-word', 'nothing', GROUND],
    ['#key', 'prose.key'], ['#key', 'bg:prose.key', GROUND], ['#text-link', 'prose.link.text']],
  'lists and tasks': [['#item', 'prose.list.bullet', 'color', '::marker'], ['#step', 'prose.list.number', 'color', '::marker'], ['#task-open', 'prose.task.open', 'color', '::before'], ['#task-done', 'prose.task.done', 'color', '::before']],
  'tables, quotes and rules': [['#head', 'prose.table.header'], ['#cell', 'prose.table.border', EDGE], ['#row', 'nothing', GROUND], ['#quote', 'prose.quote.text'], ['#quote', 'prose.quote.bar', EDGE], ['#rule', 'prose.rule', 'borderTopColor']],
  'the five kinds of alerts': [['#note', 'status.info', EDGE], ['#tip', 'status.success', EDGE], ['#important', 'chat.dialog.option.selected', EDGE], ['#warning', 'status.warning', EDGE], ['#caution', 'status.error', EDGE],
    ['#note p', 'status.info'], ['#caution p', 'status.error']],
  'a block of code': [['#block', 'code.text'], ['#block', 'nothing', GROUND], ['#command', 'command.name'], ['#command-variable', 'command.variable']],
  'chosen lines': [['#chosen', 'bg:base.band', GROUND], ['#chosen-older', 'bg:base.band', GROUND], ['#added-new-chosen', 'bg:diff.added', GROUND], ['#added-chosen', 'bg:diff.added', GROUND]],
  'the older editor': [['#old-editor', 'bg:base.background', GROUND], ['#old-editor-numbers', 'bg:base.background', GROUND], ['#old-editor-cursor', 'base.cursor', EDGE]],
  'changes': [['#added', 'bg:diff.added', GROUND], ['#added-new', 'bg:diff.added', GROUND], ['#removed', 'bg:diff.removed', GROUND], ['#added-word', 'bg:diff.added.word', GROUND], ['#added-new-word', 'bg:diff.added.word', GROUND],
    ['#removed-word', 'bg:diff.removed.word', GROUND], ['#added-word', 'code.text'], ['#added-call', 'code.function.call'], ['#added-keyword', 'code.keyword'], ['#added-type', 'code.type'], ['#added-in-string', 'code.string'], ['#added-line', 'diff.added.mark', 'color', '::before'], ['#removed-line', 'diff.removed.mark', 'color', '::before'], ['#added-new-sign', 'diff.added.mark'], ['#hunk', '=address-ground', GROUND]],
  'the counters of a change': [['#added-count', 'status.success'], ['#removed-count', 'status.error'], ['#added-new-count', 'status.success'], ['#removed-new-count', 'status.error'],
    ['#added-square', 'status.success', GROUND], ['#removed-square', 'status.error', GROUND], ['#added-new-square', 'status.success', GROUND], ['#removed-new-square', 'status.error', GROUND]],
  'a variable inside of a string': [['#in-string', 'command.variable'], ['#in-string-2', 'command.variable']],
  'what is typed': [['#input', 'chat.user.input.text'], ['#area', 'chat.user.input.text'], ['#area', 'base.cursor', 'caretColor'], ['#filter', 'chat.user.input.text'], ['#filter-value', 'shell.file.link'], ['#input', 'base.cursor', 'caretColor'], ['#search-done', 'chat.user.input.text'], ['#search-hint', 'base.muted'], ['#search-key', 'base.text'], ['#edited', 'code.keyword']],
  'buttons': [['#button', 'base.text'], ['#button', 'nothing', GROUND], ['#button-main', 'ui.button'], ['#button-main', 'bg:ui.button', GROUND], ['#button-off', 'base.disabled'], ['#button-off', 'nothing', GROUND],
    ['#button-new', 'bg:ui.button', GROUND], ['#counter-in-button', 'ui.button'], ['#button-pressed', 'chat.suggestion'], ['#button-inactive', 'base.muted'], ['#bare', 'nothing', GROUND], ['#clear', 'nothing', GROUND]],
  'dialogs and menus': [['#dialog-title', 'chat.dialog.title'], ['#entry', 'bg:base.selection', GROUND], ['#entry-words', 'chat.dialog.option.selected'], ['#entry-chosen', 'chat.suggestion'], ['#old-menu', '=blue', EDGE], ['#old-entry', 'bg:base.selection', GROUND], ['#old-entry', 'chat.dialog.option.selected'], ['#popover', '=blue', EDGE], ['#popover', '=blue', 'borderBottomColor', '::before']],
  'hints and notices': [['#hint', 'base.text'], ['#hint', 'bg:base.background', GROUND], ['#hint', '=blue', 'outlineColor'], ['#hint-old', 'base.text', 'color', '::after'], ['#hint-old', 'bg:base.background', GROUND, '::after'], ['#hint-old', '=blue', 'outlineColor', '::after'], ['#notice', 'nothing', GROUND]],
  'parts with a colour of their own': [['#old-part', '=address-ground', GROUND], ['#old-part', 'base.text']],
};
/* a word of code as GitHub marks it -> what it is for the theme of VS Code */
const CODE = [['pl-k', 'keyword'], ['pl-en', 'support.function'], ['pl-s', 'string'], ['pl-c1', 'constant.language'], ['pl-s1', 'variable'], ['pl-smi', 'entity.name.type'], ['pl-v', 'entity.name.class'],
  ['pl-kos', 'punctuation.separator'], ['pl-ent', 'meta.object-literal.key'], ['pl-cce', 'constant.character.escape']];
/* the dark colours of code are mixed with some white */
const MIXED = [['pl-c', 'code.comment'], ['pl-e', 'code.attribute'], ['pl-sr', 'code.string.regex'], ['pl-ii', 'code.invalid'], ['added-comment', 'code.comment'], ['added-comment-word', 'code.comment'], ['added-heading', 'code.markup.heading'],
  ['added-heading-word', 'code.markup.heading'], ['added-bold', 'code.markup.bold'], ['added-class', 'code.class'], ['added-search', 'code.string.regex'], ['added-regex', 'code.string.regex'], ['added-attribute', 'code.attribute'],
  ['added-attribute-part', 'code.attribute'], ['added-attribute-word', 'code.attribute'], ['added-escape', 'code.string.escape']];

const THEMES = ['light', 'light_high_contrast', 'light_colorblind', 'light_colorblind_high_contrast', 'light_tritanopia', 'light_tritanopia_high_contrast',
  'dark', 'dark_dimmed', 'dark_dimmed_high_contrast', 'dark_high_contrast', 'dark_colorblind', 'dark_colorblind_high_contrast', 'dark_tritanopia', 'dark_tritanopia_high_contrast'];

/* ------------------------------------------------------------------ the browser and the server */

/* GitHub's themes are lists of variables on every element that has "data-color-mode". Some of these only point to another
   one, as on the site; all others get a colour that no other theme has. */
const POINTS_TO = { '--fgColor-link': '--fgColor-accent', '--focus-outlineColor': '--focus-outline-color', '--button-default-fgColor-rest': '--control-fgColor-rest' };
const page = read(HERE, 'github.html'), names = [...new Set(page.match(/--(?:[\w-]*Color|color-prettylights)[\w-]*/g))].flatMap(name => {
  const other = POINTS_TO[name] || name.startsWith('--color-') && name.replace('--color-', '--').replace(/(?<=syntax-(?!markup)[\w-]+)-(?!text$|bg$)(\w)/g, (_, letter) => letter.toUpperCase());
  return other ? [[name, other], [other]] : [[name]];
});
const themes = THEMES.map((theme, place) => {
  const light = theme.startsWith('light');
  const values = names.map(([name, other], at) => `${name}: ${other ? `var(${other})` : `hsl(${(at * 47 + place * 25) % 360} 60% ${light === /bgColor/.test(name) ? 88 - place : 22 + place}%)`};`).join(' ') + ` color-scheme: ${light ? 'light' : 'dark'};`;
  return `[data-color-mode="light"][data-light-theme="${theme}"], [data-color-mode="dark"][data-dark-theme="${theme}"] { ${values} }
@media (prefers-color-scheme: light) { [data-color-mode="auto"][data-light-theme="${theme}"] { ${values} } }
@media (prefers-color-scheme: dark) { [data-color-mode="auto"][data-dark-theme="${theme}"] { ${values} } }`;
}).join('\n');

execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=github.com',
  '-keyout', join(ROOM, 'key.pem'), '-out', join(ROOM, 'cert.pem')], { stdio: 'ignore' });
const asked = new Set();
const server = createServer({ key: read(ROOM, 'key.pem'), cert: read(ROOM, 'cert.pem') }, (request, reply) => {
  const { pathname } = new URL(request.url, 'https://github.com');
  asked.add(request.headers.host + pathname);
  reply.writeHead(200, { 'content-type': 'text/html; charset=utf-8',
    'content-security-policy': "default-src 'none'; font-src github.githubassets.com; img-src data:; style-src 'self' 'unsafe-inline'; script-src 'unsafe-inline'" });
  /* a page of GitHub about itself, known by a class, and one without GitHub's setting of the theme, as plain text and feeds are */
  let text = page.replace('__THEMES__', () => themes);
  if (pathname === '/features') text = text.replace('<body>', '<body class="marketing-stack">');
  if (pathname === '/plain') text = text.replace(/<html[^>]*>/, '<html lang="en">');
  reply.end(text);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));

const program = process.env.CHROMIUM || ['chromium', 'chromium-browser'].find(name => { try { execFileSync(name, ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } });
if (!program) { console.log('Chromium was not found. Name it: CHROMIUM=/path/to/chromium node web/tests/github_tests.mjs'); process.exit(2); }
const HOSTS = ['github.com', 'gist.github.com', 'docs.github.com', 'claude.ai', 'other.example'];
const browser = spawn(program, ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-quic', '--ignore-certificate-errors', '--window-size=1600,900', '--lang=en',
  '--remote-debugging-port=0', `--user-data-dir=${ROOM}/profile`, '--disable-features=DisableLoadExtensionCommandLineSwitch', `--disable-extensions-except=${PACKAGE}`, `--load-extension=${PACKAGE}`,
  `--host-resolver-rules=${HOSTS.map(host => `MAP ${host} 127.0.0.1:${server.address().port}`).join(', ')}, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`,
  'about:blank'], { stdio: 'ignore', env: { ...process.env, LANGUAGE: 'en' } });
async function end(code) {
  browser.kill();
  server.close();
  await sleep(500);
  rmSync(ROOM, { recursive: true, force: true });
  process.exit(code);
}
const MINUTES = process.env.FIREFOX ? 2 : 1;
setTimeout(() => { console.log(`FAILED  the tests did not end within ${MINUTES} min`); end(1); }, MINUTES * 60000).unref();
process.on('uncaughtException', error => { console.log('FAILED  ' + error.message); end(1); });

const portFile = join(ROOM, 'profile/DevToolsActivePort');
while (!existsSync(portFile) || !readFileSync(portFile, 'utf8')) await sleep(100);
const base = 'http://127.0.0.1:' + readFileSync(portFile, 'utf8').split('\n')[0];

async function open(address) {
  const target = await (await fetch(base + '/json/new?about:blank', { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(), worlds = [];
  let id = 0;
  await new Promise(done => { socket.onopen = done; });
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) { waiting.get(message.id)(message); waiting.delete(message.id); }
    /* the scripts of an extension live in a world of their own beside the page */
    if (message.method === 'Runtime.executionContextCreated' && message.params.context.auxData?.type === 'isolated') worlds.push(message.params.context.name);
  };
  const send = (method, params = {}) => new Promise(done => { waiting.set(++id, done); socket.send(JSON.stringify({ id, method, params })); });
  async function run(work, ...values) {
    const expression = typeof work === 'string' ? work : `(${work})(...${JSON.stringify(values)})`;
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });   // a tab behind another one has the keys too
  await send('Page.navigate', { url: address });
  for (let i = 0; i < 50 && await run('document.readyState') !== 'complete'; i++) await sleep(100);
  await send('Page.bringToFront');
  await sleep(300);
  const media = (system = 'dark', medium = '', forced = 'none', contrast = 'no-preference') => send('Emulation.setEmulatedMedia', { media: medium, features: [{ name: 'prefers-color-scheme', value: system }, { name: 'forced-colors', value: forced }, { name: 'prefers-contrast', value: contrast }] });
  await media();
  /* at how many elements the browser has to look again after something was done to the page */
  async function looked(work) {
    let count = 0;
    const ended = new Promise(done => socket.addEventListener('message', ({ data }) => {
      const { method, params } = JSON.parse(data);
      if (method === 'Tracing.dataCollected') for (const { name, args } of params.value) if (name === 'UpdateLayoutTree') count += args.elementCount || 0;
      if (method === 'Tracing.tracingComplete') done();
    }));
    await run('document.body.offsetHeight');
    const { error } = await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline'], excludedCategories: ['*'] } });
    await run(`(${work})(); document.body.offsetHeight`);
    if (error) return null;   // only Chromium tells
    await send('Tracing.end');
    await ended;
    return count;
  }
  return { send, run, worlds, media, looked };
}

/* ------------------------------------------------------------------ the tests */

let bad = 0, good = 0;
function same(what, is, wanted) {
  if (JSON.stringify(is) === JSON.stringify(wanted)) { good++; return; }
  bad++;
  console.log(`FAILED  ${what}\n        is      ${JSON.stringify(is)}\n        wanted  ${JSON.stringify(wanted)}`);
}

/* how much of the first colour is in a mix of two, in hundredths; NaN for a colour that is no mix of them */
const parts = text => { const found = text.match(/[\d.]+(?:e-\d+)?/g).slice(0, 3).map(Number); return text.startsWith('color(') ? found.map(part => part * 255) : found; };
const share = (mix, one, other) => {
  const [m, a, b] = [mix, one, other].map(parts), most = [0, 1, 2].sort((i, j) => Math.abs(a[j] - b[j]) - Math.abs(a[i] - b[i]))[0], part = (m[most] - b[most]) / (a[most] - b[most]);
  return m.every((value, i) => Math.abs(value - a[i] * part - b[i] * (1 - part)) < 1.5) ? Math.round(part * 100) : NaN;
};

const style = (selector, property, part) => getComputedStyle(document.querySelector(selector), part)[property];

/* everything that can be seen of every element, one text for each: its colours, lines, shadows, type */
const look = tab => tab.run(() => Object.fromEntries([document.documentElement, ...document.body.querySelectorAll('*:not(script)')].flatMap((element, place) => [null, '::before', '::after', '::placeholder'].map(part => {
  const style = getComputedStyle(element, part), name = element.localName + (element.id ? '#' + element.id : ' ' + place) + (part || '');
  if (part && ['none', 'normal'].includes(style.content) && !(part === '::placeholder' && element.placeholder)) return [name, ''];
  return [name, ['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'borderTopWidth', 'outlineColor', 'boxShadow', 'fill', 'caretColor', 'accentColor', 'colorScheme',
    'textDecorationLine', 'textDecorationColor', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'display', 'opacity', 'filter', 'content', 'borderTopLeftRadius', 'paddingLeft'].map(property => style[property]).join(' | ')];
}))));
const different = (one, other) => Object.keys(one).filter(name => one[name] !== other[name]);

const github = await open('https://github.com/somebody/project'), other = await open('https://other.example/somebody/project');
for (const [what, entries] of Object.entries(LOOK)) {
  const found = await github.run(entries => entries.map(([selector, , property = 'color', part]) => getComputedStyle(document.querySelector(selector), part)[property]), entries);
  same(what, entries.map(([selector, name, property, part], i) => [selector + (part || ''), property || 'color', found[i]]), entries.map(([selector, name, property, part]) => [selector + (part || ''), property || 'color', colour(name)]));
}
for (const [mark, scope] of CODE) same(`code: ${mark} is ${scope} in VS Code`, await github.run(style, '#' + mark, 'color'), inEditor(scope));
const mixes = await github.run(names => names.map(name => getComputedStyle(document.getElementById(name)).color), MIXED.map(([id]) => id));
same('dark words of code have their colour from VS Code with some white in it', MIXED.map(([id, name], i) => { const part = share(mixes[i], colour(name), colour('base.bright')); return [id, part > 25 && part < 95]; }), MIXED.map(([id]) => [id, true]));
same('the number behind a title is a little quieter than other numbers', share(await github.run(style, '#title-number', 'color'), colour('prose.number'), colour('base.muted')), 60);
same('comments and what is typed are slanted, code in the editor is not', await github.run(() => ['#pl-c', '#input', '#area', '#filter', '#search-done', '#search-hint', '#edited'].map(name => getComputedStyle(document.querySelector(name)).fontStyle)), ['italic', 'italic', 'italic', 'italic', 'italic', 'normal', 'normal']);
same('the hint in an empty field is upright and grey', await github.run(() => { const { fontStyle, color } = getComputedStyle(document.querySelector('#input'), '::placeholder'); return [fontStyle, color === getComputedStyle(document.querySelector('#input')).color]; }), ['normal', false]);
same('the first title of a text is slanted and underlined, no title has a line below', await github.run(() => [...document.querySelectorAll('.markdown-body :is(h1, h2)')].map(title => { const { fontStyle, textDecorationLine, borderBottomWidth } = getComputedStyle(title); return [fontStyle, textDecorationLine, borderBottomWidth]; })), [['italic', 'underline', '0px'], ['normal', 'none', '0px']]);
same('signs of lists and tasks', await github.run(() => [getComputedStyle(document.querySelector('#item')).listStyleType, ...['#task-open', '#task-done'].map(name => getComputedStyle(document.querySelector(name), '::before').content)]), ['"- "', '"○" / ""', '"✓" / ""']);

const veil = await github.run(style, '#added-chosen', GROUND, '::after');
same('a chosen line in a list of changes has a veil over its green, the same in both kinds of list', [veil !== colour('nothing'), await github.run(style, '#added-new-chosen', GROUND, '::after')], [true, veil]);
same('a link in a text has a line below, a picture that is one has none', [await github.run(style, '#text-link', 'textDecorationLine'), await github.run(style, '#badge', 'textDecorationLine')], ['underline', 'none']);
same('corners are square, only people are round', await github.run(() => ['open', 'label', 'counter', 'topic', 'button', 'face'].map(id => getComputedStyle(document.getElementById(id)).borderTopLeftRadius)), ['2px', '2px', '2px', '2px', '2px', '50%']);
const hasBlock = await github.run(() => CSS.supports('caret-shape', 'block'));   // not every browser knows it
same('the cursor is a block everywhere, and the hint of an empty field begins behind it', await github.run(() => [...['#input', '#edited', '#empty'].map(name => getComputedStyle(document.querySelector(name)).caretShape ?? null), getComputedStyle(document.querySelector('#empty'), '::placeholder').textIndent !== '0px']), [...Array(3).fill(hasBlock ? 'block' : null), hasBlock]);
same('the bar at the side and what the browser draws itself belong to a dark page', await github.run(() => { const page = getComputedStyle(document.documentElement); return [page.scrollbarColor.endsWith(' rgba(0, 0, 0, 0)'), page.colorScheme, ...['box', 'choice'].map(id => getComputedStyle(document.getElementById(id)).colorScheme)]; }), [true, 'dark', 'dark', 'dark']);

/* Every word can be read: at least 4.5 to 1 against what lies behind it. A thing that cannot be used is the exception. */
const contrasts = () => {
  const numbers = text => { const found = text.match(/[\d.]+(?:e-\d+)?/g).map(Number), whole = text.startsWith('color(') ? 255 : 1; return [...found.slice(0, 3).map(part => part * whole), found[3] ?? 1]; };
  const over = (top, below) => [0, 1, 2].map(i => top[i] * top[3] + below[i] * (1 - top[3]));
  const light = parts => { const [r, g, b] = parts.map(part => { const s = part / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const behind = element => { const own = numbers(getComputedStyle(element).backgroundColor); return own[3] === 1 ? own : over(own, element.parentElement ? behind(element.parentElement) : [255, 255, 255]); };
  const words = [...document.body.querySelectorAll('*:not(script)')].filter(element => getComputedStyle(element).display !== 'none' && [...element.childNodes].some(node => node.nodeType === 3 && node.data.trim()));
  const low = words.filter(element => { const ground = behind(element), a = light(over(numbers(getComputedStyle(element).color), ground)), b = light(ground); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) < 4.5; });
  const bright = [...document.querySelectorAll('body, body *')].filter(element => { const own = numbers(getComputedStyle(element).backgroundColor); return own[3] > .5 && light(own) > .2; });
  return [words.length > 60, low.map(element => element.id), bright.map(element => element.id)];
};
same('every word can be read, and only buttons, states, counters and busy days are bright', await github.run(contrasts), [true, ['button-off'], ['open', 'merged', 'closed', 'draft', 'day-3', 'day-4', 'added-square', 'removed-square', 'added-new-square', 'removed-new-square', 'button-main', 'button-new']]);

/* the type */
same('the type comes from the package, also under GitHub\'s policy', await github.run(async () => { await document.fonts.ready;
  return [...['#words', '#pl-k', '#button', '#input', '#lost'].map(name => getComputedStyle(document.querySelector(name)).fontFamily.split(',')[0].replaceAll('"', '')), [...new Set([...document.fonts].filter(face => face.status === 'loaded').map(face => face.family.replaceAll('"', '')))].sort()]; }),
  ['berkeDark Mono Interface', 'berkeDark Mono', 'berkeDark Mono Interface', 'berkeDark Mono Interface', 'berkeDark Mono Interface', ['berkeDark Mono', 'berkeDark Mono Interface']]);
same('words are set in nine tenths of the size of code', await github.run(() => { const [words, code] = ['Interface', ''].map(kind => { const line = Object.assign(document.createElement('span'), { textContent: 'a line of words' });
  line.style.cssText = `position: absolute; font: 100px "berkeDark Mono${kind && ' ' + kind}"`; document.body.append(line); const { width } = line.getBoundingClientRect(); line.remove(); return width; }); return Math.round(words / code * 100); }), 90);

/* Every theme that can be chosen: one for always, or one for the day and one for the night. */
const start = await look(github), plainLooks = new Set(), choose = (tab, mode, theme) => tab.run((mode, theme) => { Object.assign(document.documentElement.dataset, { colorMode: mode, lightTheme: theme, darkTheme: theme }); }, mode, theme);
for (const theme of THEMES) for (const [mode, system] of [[theme.split('_')[0], 'dark'], [theme.split('_')[0], 'light'], ['auto', 'light'], ['auto', 'dark']]) {
  await github.media(system); await choose(github, mode, theme);
  const now = await look(github), light = theme.startsWith('light'), blind = theme.includes('colorblind');   // GitHub's themes for people who see red and green as one colour, see below
  same(`the same look with the theme ${theme} (${mode}) on a ${system} system`, different(start, now).filter(name => !blind || !/#(?:added|removed)\b/.test(name)), light ? ['img#pair'] : []);
  if (light && mode === 'light' && system === 'dark') same(`in ${theme} a picture that the site chose for light pages lies on light paper`, await github.run(style, '#pair', GROUND), colour('base.text'));
  if (mode !== 'auto' && system === 'dark') { await choose(other, mode, theme); plainLooks.add(JSON.stringify(await look(other))); }
}
same('without berkeDark no two themes look alike', plainLooks.size, THEMES.length);
await github.media();
/* added and removed in the themes for people who see red and green as one colour: blue and orange, and every word still to be read */
const changed = tab => tab.run(() => [['#added'], ['#added-new'], ['#added-word'], ['#added-new-word'], ['#removed'], ['#removed-word'], ['#added-line', 'color', '::before'], ['#removed-line', 'color', '::before'],
  ...['count', 'new-count'].flatMap(name => [['#added-' + name, 'color'], ['#removed-' + name, 'color']]), ...['square', 'new-square'].flatMap(name => ['backgroundColor', 'borderTopColor'].flatMap(property => [['#added-' + name, property], ['#removed-' + name, property]]))]
  .map(([name, property = 'backgroundColor', part]) => getComputedStyle(document.querySelector(name), part)[property]));
const ordinary = await changed(github), PAIR = [colour('=sky'), colour('=orange')], ground = colour('bg:base.background');
for (const [mode, light, dark, apart] of [['dark', 'light', 'dark_colorblind', true], ['light', 'light_colorblind_high_contrast', 'dark', true], ['auto', 'light_colorblind', 'dark', true], ['auto', 'light', 'dark_colorblind', true], ['dark', 'light_colorblind', 'dark_tritanopia', false], ['light', 'light', 'dark_colorblind', false]]) {
  await github.run((mode, light, dark) => { Object.assign(document.documentElement.dataset, { colorMode: mode, lightTheme: light, darkTheme: dark }); }, mode, light, dark);
  const now = await changed(github), what = `${mode}, ${light} by day, ${dark} by night`;
  if (!apart) { same(`changes are green and red with the setting ${what}`, now, ordinary); continue; }
  same(`changes are blue and orange with the setting ${what}`, [now.slice(0, 4).map(mix => share(mix, colour('=blue'), ground)), now.slice(4, 6).map(mix => share(mix, colour('=tangerine'), ground)), now.slice(6)], [[22, 22, 44, 44], [15, 30], Array.from({ length: 14 }, (_, i) => PAIR[i % 2])]);
  same(`and every word can be read there (${mode})`, (await github.run(contrasts))[1], ['button-off']);
}
await choose(github, 'dark', 'dark'); await choose(other, 'dark', 'dark');
const LABEL = ['color', 'backgroundColor', 'borderTopColor'], label = (selector, properties) => properties.map(property => getComputedStyle(document.querySelector(selector))[property]);
await choose(github, 'light', 'light');
for (const name of ['#label', '#label-light', '#label-newer']) same(`a label (${name}) has in a light theme the form that GitHub gives it on dark pages`, await github.run(label, name, LABEL), await other.run(label, name, LABEL));
same('of two pictures the one for dark pages is shown, also in a light theme', [await github.run(style, '#for-dark', 'display'), await github.run(style, '#for-light', 'display')], ['inline', 'none']);
same('a diagram that was drawn for a light page is turned, one for a dark page is not', [await github.run(style, '#diagram-light', 'filter'), await github.run(style, '#diagram-dark', 'filter')], ['invert(1) hue-rotate(180deg)', 'none']);
await choose(github, 'dark', 'dark');

/* what is under the keys, what is chosen with the mouse */
await github.run(() => document.querySelector('#button').focus({ focusVisible: true }));
same('what has the keys has a blue ring', await github.run(style, '#button', 'outlineColor'), colour('=blue'));
await github.run(() => document.activeElement.blur());
same('chosen words lie on indigo', await github.run(style, '#words', GROUND, '::selection'), colour('bg:base.selection'));

/* who asks for more contrast */
await github.media('dark', '', 'none', 'more');
same('with more contrast quiet words are as bright as others, and a button that cannot be used is still quieter', await github.run(() => ['#words', '#muted', '#button', '#button-off'].map(name => getComputedStyle(document.querySelector(name)).color)), ['base.text', 'base.text', 'base.text', 'base.muted'].map(colour));
await github.media();

/* A long file has tens of thousands of elements: a small change must not make the browser look at all of them again. (The
   page hears of the end of the contrast setting with its next picture; only then the count begins.) */
await github.run(() => new Promise(done => requestAnimationFrame(() => setTimeout(done))));
for (const [what, work] of Object.entries({ 'a new element': () => { document.body.append(document.createElement('div')); }, 'a new field': () => { document.body.lastChild.append(document.createElement('input')); }, 'its end': () => { document.body.lastChild.remove(); } }))
{
  const looked = await github.looked(work);
  if (looked === null) console.log(`not tested: whether ${what} costs little (this browser does not tell)`); else same(`${what} costs little`, looked < 20, true);
}

/* where it has to keep out */
const plain = await look(other);
same('another website is not touched', [await other.run(style, 'body', GROUND) === colour('bg:base.background'), await other.run(() => [getComputedStyle(document.documentElement).getPropertyValue('--bd-ground'), document.fonts.size])], [false, ['', 0]]);
for (const [what, address] of [['another website of GitHub', 'https://docs.github.com/en'], ['a page of GitHub about itself', 'https://github.com/features']]) {
  const tab = await open(address);
  same(`${what} stays as it is`, different(plain, await look(tab)), []);
}
same('so does a page without GitHub\'s setting of the theme', different(await look(await open('https://other.example/plain')), await look(await open('https://github.com/plain'))), []);
const gist = await open('https://gist.github.com/somebody/1');
same('gist.github.com has the same look', different(start, await look(gist)), []);
await github.media('dark', 'print'); await other.media('dark', 'print');
same('printing stays as the site made it', different(await look(other), await look(github)), []);
await github.media('dark', '', 'active'); await other.media('dark', '', 'active');
same('the colours of a contrast theme stay as well', different(await look(other), await look(github)), []);
await github.media();
same('and afterwards the look is back', different(start, await look(github)), []);

/* every variable that GitHub's themes set */
const sheet = read(PACKAGE, 'github.css'), set = new Set([...sheet.matchAll(/(--[\w-]+)\s*:[^;]*!important/g)].map(([, name]) => name)), known = read(HERE, 'github_variables.txt').match(/--[\w-]+/g);
same('each variable that GitHub\'s themes set has a value here', [known.length > 700, known.filter(name => !set.has(name))], [true, []]);

/* the package */
const manifest = JSON.parse(read(PACKAGE, 'manifest.json'));
same('GitHub gets a stylesheet and no script', manifest.content_scripts.filter(entry => entry.matches.join().includes('github.com')), [{ matches: ['https://github.com/*', 'https://gist.github.com/*'], css: ['github.css'], run_at: 'document_start' }]);
const claude = await open('https://claude.ai/');
if (hasBlock) same('no script runs beside a page of GitHub, one runs beside claude.ai', [github.worlds, gist.worlds, claude.worlds], [[], [], ['berkeDark']]);   // only Chromium tells
const list = await open('chrome://extensions/');
same('the browser takes the package without a complaint', await list.run(() => new Promise(done => chrome.developerPrivate.getExtensionsInfo({ includeDisabled: true }, all => done(all.map(({ name, state, manifestErrors, runtimeErrors, permissions }) => [name, state, manifestErrors.length, runtimeErrors.length, permissions.runtimeHostPermissions.hosts.map(host => host.host).sort().join(' ')]))))),
  [['berkeDark', 'ENABLED', 0, 0, 'https://chat.deepseek.com/* https://chat.qwen.ai/* https://chatgpt.com/* https://claude.ai/* https://gemini.google.com/* https://gist.github.com/* https://github.com/* https://grok.com/* https://www.kimi.ai/* https://www.kimi.com/*']]);
same('no error on a page', [...await github.run('problems'), ...await gist.run('problems'), ...await other.run('problems')], []);
same('nothing else was asked for', [...asked].filter(address => !/^(?:(?:github\.com|other\.example)\/somebody\/project|gist\.github\.com\/somebody\/1|docs\.github\.com\/en|github\.com\/features|(?:github\.com|other\.example)\/plain|claude\.ai\/|[\w.]+\/favicon\.ico)$/.test(address)), []);

console.log(bad ? `${bad} of ${bad + good} tests failed` : `all ${good} tests passed`);
await end(bad ? 1 : 0);
