/*
 * Tests of berkeDark on ChatGPT, Gemini, Grok, Qwen, DeepSeek and Kimi: node web/tests/chats_tests.mjs [chatgpt-in|chatgpt-out|gemini-in|…|update]
 *
 * They need what run_tests.mjs needs: Node 22 or later, openssl and Chromium (another program of that kind: CHROMIUM=name),
 * and git and tar for version 2.0, from which one of the tests updates. A separate Chromium without a window and with an
 * empty profile loads the folder above. A small server on this computer plays the six sites with the pages in chats/, under
 * a policy as strict as theirs, and claude.ai with page.html. Every other address is cut off. With names of pages only these
 * are tested; "update" stands for the update.
 */
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), PACKAGE = dirname(HERE), PROJECT = dirname(PACKAGE);
const ROOM = mkdtempSync(join(tmpdir(), 'berkedark-chats-'));
const sleep = milliseconds => new Promise(done => setTimeout(done, milliseconds));
const read = (...path) => readFileSync(join(...path), 'utf8');

/* ------------------------------------------------------------------ what has to be seen */

/* the faces of the sites: with an account ("in"), without one ("out"), or the only one known */
const SITES = { 'chatgpt-in': 'chatgpt.com', 'chatgpt-out': 'chatgpt.com', 'gemini-in': 'gemini.google.com', 'gemini-out': 'gemini.google.com', grok: 'grok.com', qwen: 'chat.qwen.ai', deepseek: 'chat.deepseek.com', kimi: 'www.kimi.com' };
const some = process.argv.slice(2), FACES = Object.keys(SITES).filter(face => !some.length || some.includes(face));

/* A colour is named as in berkeDark's pool, never by its number: prose.date is what a date has, "bg:" is a ground, "=" a
   colour of the palette. Some tones lie between two of them. */
const pool = JSON.parse(read(PROJECT, 'pool/pool.json'));
const hex = name => pool.palette[name[0] === '=' ? name.slice(1) : name.startsWith('bg:') ? pool.roles[name.slice(3)].bg : pool.roles[name].fg].hex;
const parts = colour => [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16));
const mix = (one, share, other) => parts(hex(one)).map((part, i) => Math.round(part * share / 100 + parts(hex(other))[i] * (1 - share / 100)));
const TONES = {
  line: ['base.border.focus', 35, 'bg:base.background'], edge: ['base.border.focus', 50, 'bg:base.background'], quiet: ['chat.tool.summary', 85, 'base.bright'],
  comment: ['code.comment', 90, 'base.bright'], slide: ['ui.scrollbar', 45, 'bg:base.background'], 'ink-2': ['base.text', 60, 'base.muted'],
};
const colour = name => name === 'nothing' ? 'nothing' : (TONES[name] ? mix(...TONES[name]) : parts(hex(name))).join(' ');

/* element -> its colour, or the colour of another property, or of a part of it as "::before" */
const GROUND = 'backgroundColor', EDGE = 'borderInlineStartColor', TOP = 'borderTopColor', BEFORE = ['color', '::before'], MARKER = ['color', '::marker'];
const LOOK = {
  'the page': [['body', 'bg:base.background', GROUND], ['body', 'base.text'], ['body', '=blue', TOP, '::after'], ['#title', 'chat.brand'], ['#nav-here', 'chat.suggestion'], ['#nav-here', 'chat.suggestion', 'color', '::after'], ['#nav-other', 'base.text'], ['html', 'slide', 'scrollbarColor'], ['#reply', 'slide', 'scrollbarColor']],
  'your message': [['#mine', 'bg:chat.user.message', GROUND], ['#mine', 'chat.user.message.border', TOP], ['#mine-words', 'chat.user.message.text'], ['#mine', 'chat.user.message.mark', ...BEFORE]],
  'the words of an answer': [['#text', 'prose.text'], ['#reply', 'chat.assistant.mark', ...BEFORE], ['#strong', 'prose.strong'], ['#em', 'prose.emphasis'], ['#both', 'prose.strong-emphasis'], ['#del', 'prose.strike'],
    ['#code-word', 'prose.code.inline'], ['#code-word', 'nothing', GROUND], ['#link', 'prose.link.text']],
  'headings': [['#h1', 'prose.heading.1'], ['#h2', 'prose.heading.2'], ['#h3', 'prose.heading.3'], ['#h4', 'prose.heading.4'], ['#h5', 'prose.heading.5'], ['#h6', 'prose.heading.6']],
  'the signs of lists and tasks': [['#bullet', 'prose.list.bullet', ...MARKER], ['#number', 'prose.list.number', ...MARKER], ['#nested-item', 'prose.list.number', ...MARKER], ['#nested-bullet', 'prose.list.bullet', ...MARKER], ['#task', 'prose.list.bullet', ...MARKER],
    ['#task-open', 'prose.task.open', ...BEFORE], ['#task-done', 'prose.task.done', ...BEFORE]],
  'tables, quotes and rules': [['#head', 'prose.table.header'], ['#cell', 'prose.text'], ['#cell', 'prose.table.border', EDGE], ['#cell', 'nothing', GROUND], ['#head', 'nothing', GROUND], ['#quote-words', 'prose.quote.text'], ['#quote', 'prose.quote.bar', EDGE], ['#rule', 'prose.rule', TOP]],
  'blocks of code': [['#code', 'prose.code.block.border', TOP], ['#code', 'prose.code.block.border', EDGE], ['#code-words', 'code.text'], ['#shell-words', 'code.text'], ['#language', 'quiet'], ['#code-head', 'bg:base.background', GROUND]],   // the code moves on below its head
  'the input': [['#composer', 'bg:base.background', GROUND], ['#composer', 'base.border.focus', TOP], ['#input-room', 'chat.user.input.mark', ...BEFORE], ['#input', 'chat.user.input.text'], ['#input', 'base.cursor', 'caretColor'],
    ['#input', 'quiet', 'color', '::placeholder'], ['#input', 'bg:base.selection', GROUND, '::selection'], ['#input', 'base.bright', 'color', '::selection']],
  'buttons': [['#send', 'bg:ui.button', GROUND], ['#send', 'ui.button'], ['#button', 'base.text'], ['#plus', 'base.text'], ['#locked', 'base.disabled']],
  'menus and dialogs': [['#menu', 'bg:base.background', GROUND], ['#menu-item', 'base.text'], ['#menu-chosen', 'chat.dialog.option.selected'], ['#dialog', 'bg:base.background', GROUND], ['#dialog-title', 'chat.dialog.title'], ['#dialog-button', 'base.text'], ['#note', 'chat.user.input.text']],
};
/* What one of the sites does another way: [element, property] -> where it is to be found there, and its colour if that is
   another one, or nothing. */
const HINT = '#input color ::placeholder';
const ELSEWHERE = {
  'chatgpt-in': { '#composer borderTopColor': ['#composer', 'boxShadow'], '#input-room color ::before': ['#input', ...BEFORE], [HINT]: ['#input p', ...BEFORE] },   // its borders cannot be had, so the lines are a shadow
  'chatgpt-out': { 'html scrollbarColor': process.env.FIREFOX ? ['html', 'scrollbarColor', null, 'slide'] : ['html', GROUND, '::-webkit-scrollbar-thumb'], '#send backgroundColor': ['#send', GROUND, '::before'], '#menu backgroundColor': ['#menu > nav', GROUND], '#menu-chosen color': null, '#dialog backgroundColor': ['#dialog-box', GROUND] },
  'gemini-in': { [HINT]: ['#input', ...BEFORE] },
  'gemini-out': { [HINT]: ['#hint', 'color'] },
  grok: { '#rule borderTopColor': ['#rule-line', GROUND], [HINT]: ['#input p', ...BEFORE] },
  qwen: { '#rule borderTopColor': ['#rule', GROUND], '#reply scrollbarColor': ['.qwen-markdown-code-body', 'scrollbarColor'], '#send color': ['#send-sign', 'color', null, 'bg:base.background'], '#dialog backgroundColor': ['#dialog-box', GROUND] },   // the box of a dialog is a part of it
  deepseek: Object.fromEntries(['#button', '#plus', '#dialog-button'].map(button => [button + ' color', [button, 'color', null, 'base.muted']])),   // the site has quieter words there
  kimi: { 'html scrollbarColor': ['html', 'scrollbarColor', null, 'nothing'], '#reply scrollbarColor': ['#reply', 'scrollbarColor', null, 'nothing'], [HINT]: ['#hint', 'color'] },   // its scrollbars come under the pointer
};
/* the kinds of words in code that a site tells apart by names of its own */
const CODE = { 'chatgpt-in': 'keyword number comment', 'gemini-in': 'keyword comment', 'gemini-out': 'keyword comment', grok: 'keyword number comment', deepseek: 'keyword number comment', kimi: 'keyword number comment' };

/* every ground that is not the page's */
const GROUNDS = {
  'chatgpt-in': 'mine bg:chat.user.message | send bg:ui.button | menu-item bg:base.selection',
  'chatgpt-out': 'main-button bg:ui.button | mine bg:chat.user.message | send::before bg:ui.button | dialog-main bg:ui.button',
  'gemini-in': 'slider bg:base.selection | mine bg:chat.user.message | send bg:ui.button',
  'gemini-out': 'mine bg:chat.user.message | card-state line | long bg:chat.user.message | slider bg:base.selection | scroll-thumb slide | send bg:ui.button',
  grok: 'paper span quiet | paper span quiet | mine bg:chat.user.message | next bg:chat.user.message | send bg:ui.button | menu-item bg:base.selection',
  qwen: 'mine bg:chat.user.message | long bg:chat.user.message | send bg:ui.button',
  deepseek: 'mine bg:chat.user.message | long bg:chat.user.message | send bg:ui.button',
  kimi: 'mine bg:chat.user.message | next bg:chat.user.message | send bg:ui.button',
};
/* what has a line instead of the ground or the line of the site */
const LINED = {
  'chatgpt-out': 'foot edge | menu-locked | arrow edge | dialog-word | dialog-locked line',
  'gemini-out': 'app edge | plan line | plan-confirm line | card line | data prose.code.block.border | slider line',
  grok: 'locked line | arrow edge',
  kimi: 'locked line | button line | chip line | arrow edge | note-box line | dialog-button line',
};
/* parts of a page that the rules for answers and for your words leave alone: there these values are the site's */
const ALONE = {
  'chatgpt-in': ['#document-title', '#document-words'].flatMap(part => ['fontStyle', 'fontWeight', 'fontSize', 'lineHeight'].map(property => [part, property])),
  'gemini-out': [['#pictures', 'display'], ['#pictures', 'paddingInlineStart'], ['#picture', 'display'], ['#days', 'borderCollapse'], ['#day', 'minWidth'], ['#day', 'paddingTop'], ['#day', 'borderTopWidth'], ['#data-key', 'fontSize'], ['#data-label', 'fontSize']],
};
const LINES = ['=blue', 'base.border.focus', 'chat.user.message.border', 'prose.table.border', 'prose.code.block.border', 'prose.quote.bar', 'prose.rule', 'line', 'edge', 'bg:ui.button', 'bg:base.background'];   // the last one is not seen

/* slanted or upright, weight, size in hundredths of the text's, a line under or through it */
const TYPE = {
  'mine-words': 'italic 400 100', h1: 'italic 700 100 underline', h2: 'normal 700 100', h3: 'normal 700 100', h4: 'normal 700 100', h5: 'normal 400 100', h6: 'normal 700 100', text: 'normal 400 100', strong: 'normal 700 100', em: 'italic 400 100', both: 'italic 700 100',
  del: 'normal 400 100 line-through', label: 'normal 400 100', link: 'normal 400 100 underline', 'code-word': 'normal 400 100', head: 'normal 700 100', cell: 'normal 400 100', 'quote-words': 'italic 400 100', language: 'italic 400 85', 'code-words': 'normal 400 100', input: 'italic 400 100',
};
/* The grid: marks stand in the first two columns, words begin in the third. How many letters the words of an element stand in
   from the edge, and how many rows it is high. */
const COLUMNS = { 'mine-words': 2, h1: 2, text: 2, h2: 2, bullet: 4, 'nested-item': 7, number: 5, 'nested-bullet': 7, task: 7, head: 3, cell: 3, 'quote-words': 4, 'bold-line': 2, language: 3, 'code-words': 3, 'shell-words': 3, last: 2 };
const ROWS = { h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, bullet: 1, holder: 3, 'nested-item': 1, number: 1, numbers: 3, 'nested-bullet': 1, tasks: 2, quote: 1, 'bold-line': 1, last: 1 };

/* parts of a conversation, from one element to another, that give the same picture on all sites */
const ALIKE = [['mine', 'mine'], ['h1', 'h4'], ['table', 'table'], ['h6', 'quote'], ['bold-line', 'bold-line'], ['last', 'last']];

/* what the script has to find in every answer, and where it has to find nothing */
const MARKS = {
  text: 'number 200 | date 2024-05-17 | date 16:05 | number 3.5% | number 90 | number 1,000',
  label: 'label Red: | number 10 | path src/light.py:12 | link-bare https://example.org/sea',
  bullets: 'label Red: | number 10 | number 5 | number 0.1%', numbers: 'number 5 | number 30', tasks: 'number 2',
  table: 'number 45% | number 3.5%', 'bold-line': 'heading-line In short, over 24 hours',
  'shell-words': 'name python3 | path src/light.py | option --depth | number 90 | operator | | name tee | string "light today.txt"',
};
/* the kinds of marks that these need */
const KINDS = ['code-text', 'command-name', 'command-number', 'command-operator', 'command-option', 'command-path', 'command-string', 'prose-date', 'prose-heading-line', 'prose-label', 'prose-link-bare', 'prose-number', 'prose-path'];
const NO_MARKS = ['mine', 'title', 'h1', 'h6', 'table-head', 'chip', 'quote', 'formula-line', 'code', 'composer', 'menu', 'dialog', 'nav-here'];

/* ------------------------------------------------------------------ the server */

/* The sites write no line breaks between their elements; in a site's box of code they would be seen. */
const written = text => text.replace(/(<pre[\s>][^]*?<\/pre|<p data-user-message-copy[^]*?<\/p)|>\s*\n\s*(?=<)/g, (all, kept) => kept ?? '>');
const pages = Object.fromEntries(Object.keys(SITES).map(face => [face, written(read(HERE, 'chats', face + '.html'))]));
pages.claude = read(HERE, 'page.html').replace('__MODE__', 'dark');
/* a page that asks whether somebody is human, as DeepSeek shows it at times: a white card with black words */
pages.human = '<!doctype html><html lang="en"><title>Human</title><body><div id="captcha-container"><div style="background: #fff; color: #000"><h1 id="human-title">Let us see that you are human</h1><p id="human-words">Press the button.</p></div></div></body></html>';
execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=chatgpt.com',
  '-keyout', join(ROOM, 'key.pem'), '-out', join(ROOM, 'cert.pem')], { stdio: 'ignore' });
const asked = new Set();
const server = createServer({ key: read(ROOM, 'key.pem'), cert: read(ROOM, 'cert.pem') }, (request, reply) => {
  const { pathname } = new URL(request.url, 'https://chatgpt.com');
  asked.add(request.headers.host + pathname);
  reply.writeHead(200, { 'content-type': 'text/html; charset=utf-8',
    'content-security-policy': "default-src 'none'; font-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'unsafe-inline'" });
  reply.end(pages[pathname.slice(pathname.lastIndexOf('/') + 1)] || '<!doctype html><title>Nothing</title>');
});
await new Promise(done => server.listen(0, '127.0.0.1', done));

/* ------------------------------------------------------------------ the browser */

const program = process.env.CHROMIUM || ['chromium', 'chromium-browser'].find(name => { try { execFileSync(name, ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } });
if (!program) { console.log('Chromium was not found. Name it: CHROMIUM=/path/to/chromium node web/tests/chats_tests.mjs'); process.exit(2); }
const browsers = [];
async function end(code) {
  for (const browser of browsers) browser.kill();
  server.close();
  await sleep(500);
  rmSync(ROOM, { recursive: true, force: true });
  process.exit(code);
}
const SECONDS = process.env.FIREFOX ? 240 : 90;
setTimeout(() => { console.log(`FAILED  the tests did not end within ${SECONDS} seconds`); end(1); }, SECONDS * 1000).unref();
for (const event of ['uncaughtException', 'unhandledRejection']) process.on(event, error => { console.log('FAILED  ' + error.stack); end(1); });

/* What the tests ask a page. All of it runs inside of the page. */
const questions = () => {
  const byId = name => document.getElementById(name), style = (element, part) => getComputedStyle(element, part), size = () => parseFloat(style(byId('text')).fontSize), row = () => parseFloat(style(byId('text')).lineHeight);
  const shown = () => [...document.querySelectorAll('body, body *:not(script, style, option)')].filter(element => element.checkVisibility({ visibilityProperty: true }) && element.getClientRects().length);
  const nameOf = element => element.id || `${element.parentElement.closest('[id]')?.id || ''} ${element.localName}`;
  const paint = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  /* the first colour in a text, as "7 15 31", with its share if one can look through it */
  function colourOf(text) {
    const [found] = text.match(/[a-z]+\([^()]*\)|#\w+/) || [text], numbers = found.match(/[\d.]+(?:e-?\d+)?/g)?.map(Number);
    let own = numbers;
    if (found.startsWith('color(srgb')) own = [...numbers.slice(0, 3).map(part => Math.round(part * 255)), numbers[3]];
    else if (!found.startsWith('rgb')) { paint.clearRect(0, 0, 1, 1); paint.fillStyle = found; paint.fillRect(0, 0, 1, 1); own = [...paint.getImageData(0, 0, 1, 1).data]; own[3] /= 255; }
    const [red, green, blue, share = 1] = own;
    return share === 0 ? 'nothing' : [red, green, blue].join(' ') + (share < 1 ? ' / ' + +share.toFixed(2) : '');
  }
  const PARTS = [null, '::before', '::after'], isPart = (style, part) => !part || !['none', 'normal'].includes(style.content) && style.opacity !== '0';
  const each = function* () { for (const element of shown()) for (const part of PARTS) { const own = style(element, part); if (isPart(own, part)) yield [nameOf(element) + (part || ''), own, element, part]; } };
  /* the lines that are drawn around something: borders, shadows without a blur, an outline */
  const linesOf = own => [...['Top', 'Right', 'Bottom', 'Left'].filter(side => parseFloat(own[`border${side}Width`]) && own[`border${side}Style`] !== 'none').map(side => own[`border${side}Color`]),
    ...[...own.boxShadow.matchAll(/([a-z]+\([^()]*\)) 0px 0px 0px (?:0\.5|1)px/g)].map(([, colour]) => colour), ...(own.outlineStyle !== 'none' && parseFloat(own.outlineWidth) ? [own.outlineColor] : [])].map(colourOf).filter(line => line !== 'nothing');

  const isWord = element => [...element.childNodes].some(node => node.nodeType === 3 && node.data.trim());
  const wordsOf = root => { const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let node; while ((node = walker.nextNode()) && !(node.data.trim() && node.parentElement.getClientRects().length)); return node; };
  /* The first word of an element: where it stands, and how wide a letter of it is against six tenths of its size. The words
     in a field of a form cannot be had, but where they begin. */
  function firstWord(root) {
    if (root.localName === 'textarea') {
      const { left, right, top } = root.getBoundingClientRect(), own = style(root), at = (side, edge) => parseFloat(own[`padding${side}`]) + parseFloat(own[`border${side}Width`]);
      return { box: { left: left + at('Left'), right: right - at('Right'), top: top + at('Top'), bottom: top + at('Top') + parseFloat(own.lineHeight) } };
    }
    const node = wordsOf(root), from = node.data.search(/\S/), range = document.createRange();
    let to = from + node.data.slice(from).match(/^\S{1,12}/)[0].length;
    range.setStart(node, from);
    do range.setEnd(node, to); while (range.getClientRects().length > 1 && --to > from + 1);   // an address may go on in the next line
    return { box: range.getClientRects()[0], letter: range.getBoundingClientRect().width / (to - from) - parseFloat(style(node.parentElement).fontSize) * .6 };
  }
  /* how many letters away from the edge that the band of your message begins at; on an Arabic page that is the right one */
  function columnOf(box) {
    if (!box) return 'not there';
    const edge = byId('mine').getBoundingClientRect(), at = (style(byId('mine')).direction === 'rtl' ? edge.right - box.right : box.left - edge.left) / (size() * .6);
    return Math.abs(at - Math.round(at)) < .12 ? Math.round(at) : +at.toFixed(2);
  }

  const numbersOf = colour => { const [red, green, blue, , share = '1'] = colour === 'nothing' ? ['0', '0', '0', '/', '0'] : colour.split(' '); return [red, green, blue, share].map(Number); };
  const over = (top, below) => [0, 1, 2].map(i => top[i] * top[3] + below[i] * (1 - top[3]));
  const light = colour => { const [r, g, b] = colour.slice(0, 3).map(part => { const s = part / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  /* what lies behind the words of an element; a site may paint a button with a part before it */
  function behind(element) {
    const own = ['::before', null].map(part => [style(element, part), part]).filter(([own, part]) => isPart(own, part) && (!part || own.position === 'absolute' && parseFloat(own.width) > 20)).map(([own]) => numbersOf(colourOf(own.backgroundColor)));
    return own.find(ground => ground[3] === 1) || own.reduceRight((below, ground) => over(ground, below), element.parentElement ? behind(element.parentElement) : [255, 255, 255]);
  }

  const isOurs = element => style(element).fontFamily.replaceAll('"', '').startsWith('berkeDark Mono');   // not every browser writes the quotes

  window.ask = {
    values: places => places.map(([selector, property, part]) => style(document.querySelector(selector), part)[property]),
    /* how many letters the first line moves in */
    indents: places => places.map(([selector, part]) => +(parseFloat(style(document.querySelector(selector), part).textIndent) / (size() * .6)).toFixed(1)),
    /* a part before or after an element has its colours also when it is not there */
    colours: places => places.map(([selector, property, part]) => { const own = style(document.querySelector(selector), part); return /before|after/.test(part) && !isPart(own, part) ? 'not there' : colourOf(own[property]); }),
    /* every ground other than the page's; lines are no grounds */
    grounds: page => [...each()].filter(([, own, element, part]) => { const { width, height } = part ? { width: parseFloat(own.width), height: parseFloat(own.height) } : element.getBoundingClientRect(); return !(width <= 3 || height <= 3); })
      .map(([name, own]) => [name, colourOf(own.backgroundColor)]).filter(([, ground]) => ![page, 'nothing'].includes(ground)),
    gradients: page => [...each()].flatMap(([name, own]) => (own.backgroundImage.match(/(?:rgba?|color|oklab|lab)\([^()]*\)/g) || []).map(part => [name, colourOf(part)]).filter(([, ground]) => ![page, 'nothing'].includes(ground))),
    lines: allowed => [...each()].flatMap(([name, own]) => linesOf(own).filter(line => !allowed.includes(line)).map(line => [name, line])),
    lined: selector => [...new Set(linesOf(style(document.querySelector(selector))))],
    framed: selector => [...each()].filter(([, own, element]) => element.closest(selector) && !element.closest('button') && linesOf(own).length).map(([name]) => name),
    inks: allowed => [...each()].filter(([, , element]) => isWord(element)).map(([name, own]) => [name, colourOf(own.color)]).filter(([, ink]) => !allowed.includes(ink)),
    corners: () => [...each()].filter(([, own]) => ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].some(corner => parseFloat(own[`border${corner}Radius`]) > 2) && (colourOf(own.backgroundColor) !== 'nothing' || own.boxShadow !== 'none' || linesOf(own).length)).map(([name]) => name),
    dim: () => shown().filter(element => { if (!isWord(element) || element.closest(':disabled, [aria-disabled="true"]')) return false; const ground = behind(element), a = light(over(numbersOf(colourOf(style(element).color)), ground)), b = light(ground); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) < 4.5; }).map(nameOf),
    /* The buttons and links that look the same when the keyboard has reached them. */
    lostKeys: () => {
      const seen = element => JSON.stringify(PARTS.map(part => { const own = style(element, part); return [linesOf(own), own.outlineWidth, own.boxShadow, own.backgroundColor, own.color]; }));
      return shown().filter(element => {
        if (!element.matches('a, button, [role="button"]')) return false;
        const before = seen(element);
        element.focus({ focusVisible: true, preventScroll: true });
        const isLost = document.activeElement === element && seen(element) === before;
        element.blur();
        return isLost;
      }).map(nameOf);
    },
    /* the colours of the lines around what the keyboard has reached */
    keys: () => [...new Set(shown().filter(element => element.matches('a, button, [role="button"]')).flatMap(element => {
      element.focus({ focusVisible: true, preventScroll: true });
      const own = style(element), line = document.activeElement === element && element.matches(':focus-visible') ? [colourOf(own.outlineColor)] : [];
      element.blur();
      return line;
    }))],
    /* The colours of the page. Of the other properties the browser tells what was written, though it paints the contrast theme's. */
    all: () => [...each()].filter(([, , element]) => !element.closest('svg')).flatMap(([name, own]) => ['color', 'backgroundColor', 'outlineColor'].map(property => [`${name} ${property}`, colourOf(own[property])])),

    system: name => { const probe = document.body.appendChild(document.createElement('i')); probe.style.color = name; const ink = colourOf(style(probe).color); probe.remove(); return ink; },

    type: names => names.map(name => { const { fontStyle, fontWeight, fontSize, textDecorationLine } = style(byId(name)); return [name, `${fontStyle} ${fontWeight} ${Math.round(parseFloat(fontSize) / size() * 100)} ${textDecorationLine}`.replace(' none', '')]; }),
    /* words that are set in another type, and words whose letters are not six tenths of their size wide */
    others: () => [...new Set(shown().filter(element => isWord(element) && !isOurs(element)).map(element => element.closest('[id]').id))],
    drawn: () => shown().filter(element => isWord(element) && element.localName !== 'textarea' && isOurs(element)).map(element => [nameOf(element), +firstWord(element).letter.toFixed(3)]).filter(([, letter]) => Math.abs(letter) > .03),
    cuts: () => [...document.fonts].filter(font => font.status === 'loaded').map(font => [font.family.replaceAll('"', ''), font.weight, font.style].join(' ')).sort(),
    size, row,
    /* how many letters wide an element is */
    letters: name => +(byId(name).getBoundingClientRect().width / (size() * .6)).toFixed(1),

    columns: names => names.map(name => [name, columnOf(firstWord(byId(name)).box)]),
    columnOf, middleOf: name => { const { top, bottom } = firstWord(byId(name)).box; return (top + bottom) / 2; },
    rows: names => names.map(name => [name, +(byId(name).getBoundingClientRect().height / row()).toFixed(2)]),
    /* between the blocks of an answer, where it is not one empty line */
    gaps: selector => { const blocks = [...document.querySelector(selector).children].filter(block => block.checkVisibility()).map(block => [block.id || block.querySelector('[id]').id, block.getBoundingClientRect()]); return blocks.slice(1).map(([name, box], i) => [name, +((box.top - blocks[i][1].bottom) / row()).toFixed(2)]).filter(([, rows]) => Math.abs(rows - 1) > .05); },
    /* how many rows lie between two elements */
    between: (above, below) => +((byId(below).getBoundingClientRect().top - byId(above).getBoundingClientRect().bottom) / row()).toFixed(2),
    box: selector => { const { left, top, right, bottom } = document.querySelector(selector).getBoundingClientRect(); return { left, top, right, bottom }; },
    level: name => { const own = document.body.style; own.position = own.top = ''; if (name) { const { top } = byId(name).getBoundingClientRect(); own.position = 'relative'; own.top = Math.round(top) - top + 'px'; } },
    /* words that something else lies on */
    covered: names => names.filter(name => { const element = byId(name); element.scrollIntoView({ block: 'center' }); const { left, right, top, bottom } = firstWord(element).box; return ![left + 2, right - 2].every(x => element.contains(document.elementFromPoint(x, (top + bottom) / 2))); }),
    /* words inside an element that need a second line or stand out of it */
    broken: selector => { const room = document.querySelector(selector), { left, right } = room.getBoundingClientRect(); return [...room.querySelectorAll('*')].filter(isWord).filter(element => { const words = document.createRange(); words.selectNodeContents(element); const box = words.getBoundingClientRect(); return box.height > row() * 1.5 || box.left < left || box.right > right; }).map(nameOf); },
    /* buttons that lie on the words of the input */
    pressed: names => { const words = firstWord(byId('input')).box, field = byId('input').getBoundingClientRect(); return names.filter(name => { const box = byId(name)?.getBoundingClientRect(); return box && box.left < Math.max(words.right, field.right - parseFloat(style(byId('input')).paddingRight)) && box.right > words.left && box.top < words.bottom && box.bottom > words.top; }); },
    /* What can be moved sideways, though it holds neither code nor a table, and what stands out of the window, though nothing cuts
       it off there. Grok's button beside your message may do so. */
    sideways: () => [...(innerHeight > document.documentElement.clientHeight ? ['a scrollbar of the page'] : []), ...(document.scrollingElement.scrollWidth > innerWidth && style(document.documentElement).overflowX !== 'hidden' ? ['the page'] : []),
      ...shown().filter(element => element.scrollWidth > element.clientWidth + 1 && /auto|scroll/.test(style(element).overflowX) && !element.closest('#code, #shell, #table') && !element.querySelector('#table, #code, #shell')).map(nameOf)],
    outside: () => shown().filter(element => { const { left, right, width } = element.getBoundingClientRect(); let holder = element.parentElement; while (holder && style(holder).overflowX === 'visible') holder = holder.parentElement; return width && (right > innerWidth + 1 || left < -1) && !holder && !element.closest('#mine-actions'); }).map(nameOf),
    /* colour and type of what has been typed */
    typed: () => { const field = byId('input'), own = style(field.localName === 'textarea' ? field : wordsOf(field).parentElement); return [colourOf(own.color), own.fontStyle, own.fontWeight, parseFloat(own.fontSize) / size(), isOurs(field)]; },

    /* the marks inside an element, as "number 200 | date 16:05"; the kinds without their domain */
    marks: selector => {
      const root = document.querySelector(selector), found = [];
      for (const [name, highlight] of CSS.highlights) for (const { startContainer, startOffset, endContainer, endOffset } of highlight) {
        if (!root.contains(startContainer) || name === 'bd-code-text') continue;
        const before = document.createRange(), own = document.createRange();
        before.setStart(root, 0); before.setEnd(startContainer, startOffset);
        own.setStart(startContainer, startOffset); own.setEnd(endContainer, endOffset);
        found.push([before.toString().length, name.replace(/^bd-(?:prose-|command-|code-)?/, '') + ' ' + own.toString().replaceAll('\xa0', ' ')]);
      }
      return found.sort((a, b) => a[0] - b[0]).map(entry => entry[1]).join(' | ');
    },
    /* the colours that the kinds of marks have; how many marks there are; and how many on words that are no longer on the page */
    kinds: () => [...CSS.highlights.keys()].sort().map(name => [name, colourOf(style(byId('text'), `::highlight(${name})`).color)]),
    count: () => [...CSS.highlights.values()].reduce((sum, highlight) => sum + highlight.size, 0),
    lost: () => [...CSS.highlights.values()].flatMap(highlight => [...highlight]).filter(({ startContainer }) => !startContainer.isConnected).length,

    /* the greatest difference between two pictures, in one colour of one point; `slack`: one of them may stand so many points higher */
    apart: async (first, second, slack = 0) => {
      const [one, other] = await Promise.all([first, second].map(async picture => {
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(picture), sign => sign.charCodeAt(0))])), sheet = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
        sheet.drawImage(bitmap, 0, 0);
        return sheet.getImageData(0, 0, bitmap.width, bitmap.height);
      }));
      if (one.width !== other.width || one.height !== other.height) return Infinity;
      const line = one.width * 4, far = (above, below) => above.reduce((most, part, i) => Math.max(most, Math.abs(part - below[i])), 0);
      return Math.min(...[0, slack, -slack].map(down => far(one.data.subarray(Math.max(0, down) * line, one.data.length + Math.min(0, down) * line), other.data.subarray(Math.max(0, -down) * line, other.data.length - Math.max(0, down) * line))));
    },
    /* everything that can be seen of every element, one text for each: its colours, lines, shadows, type, place */
    look: () => Object.fromEntries([document.documentElement, ...document.body.querySelectorAll('*:not(script, style)')].flatMap((element, at) => [null, '::before', '::after', '::marker', '::placeholder'].map(part => {
      const own = style(element, part), name = `${element.id || at + ' ' + element.localName}${part || ''}`;
      if (['::before', '::after'].includes(part) && !isPart(own, part)) return [name, ''];
      const { left, top, width, height } = part ? {} : element.getBoundingClientRect();
      return [name, [left, top, width, height, ...['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'borderTopWidth', 'borderTopLeftRadius', 'outlineColor', 'outlineStyle', 'boxShadow', 'fill', 'caretColor', 'accentColor', 'colorScheme', 'scrollbarColor',
        'textDecorationLine', 'textDecorationColor', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'display', 'opacity', 'filter', 'content', 'paddingLeft'].map(property => own[property])].join(' | ')];
    }))),
  };
};

/* presses a button of the page with the question, and waits until that page has the answer */
const press = (page, answer) => page.run(async answer => { const button = document.getElementById(answer); button.click(); while (button.getAttribute('aria-pressed') !== 'true') await new Promise(done => setTimeout(done, 20)); }, answer);

async function start(name, folder) {
  const profile = join(ROOM, name), hosts = [...new Set(Object.values(SITES)), 'www.kimi.ai', 'claude.ai', 'other.example'];
  const browser = spawn(program, ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-quic', '--ignore-certificate-errors', '--window-size=1600,900', '--lang=en',
    '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',   // a computer with a mouse
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--disable-features=DisableLoadExtensionCommandLineSwitch', `--disable-extensions-except=${folder}`, `--load-extension=${folder}`,
    `--host-resolver-rules=${hosts.map(host => `MAP ${host} 127.0.0.1:${server.address().port}`).join(', ')}, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`,
    'about:blank'], { stdio: 'ignore', env: { ...process.env, LANGUAGE: 'en' } });
  browsers.push(browser);
  const portFile = join(profile, 'DevToolsActivePort');
  while (!existsSync(portFile) || !readFileSync(portFile, 'utf8')) await sleep(100);
  const base = 'http://127.0.0.1:' + readFileSync(portFile, 'utf8').split('\n')[0];
  const targets = async () => (await fetch(base + '/json')).json();

  async function attach(target) {
    const socket = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(), errors = [];
    let id = 0;
    await new Promise(done => { socket.onopen = done; });
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) { waiting.get(message.id)(message); waiting.delete(message.id); }
      if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    };
    const send = (method, params = {}) => new Promise((done, fail) => {
      waiting.set(++id, answer => answer.error ? fail(new Error(`${method}: ${answer.error.message}`)) : done(answer.result));
      socket.send(JSON.stringify({ id, method, params }));
    });
    async function run(work, ...values) {
      const expression = typeof work === 'string' ? work : `(${work})(...${JSON.stringify(values)})`;
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(`${target.url} ${exceptionDetails.exception?.description || exceptionDetails.text}`);
      return result.value;
    }
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });   // a tab behind another one has the keys too
    const media = (system = 'dark', medium = '', forced = 'none') => send('Emulation.setEmulatedMedia', { media: medium, features: [{ name: 'prefers-color-scheme', value: system }, { name: 'forced-colors', value: forced }] });
    const width = (width = 1600, height = 900) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const picture = async ({ left: x, top: y, right, bottom } = {}) => (await send('Page.captureScreenshot', { format: 'png', ...(right && { clip: { x, y, width: right - x, height: bottom - y, scale: 1 } }) })).data;
    /* where the sign is that a stylesheet puts before an element, if there is one */
    async function sign(selector) {
      const { result: { objectId } } = await send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` }), { node } = await send('DOM.describeNode', { objectId });
      const part = node.pseudoElements?.find(part => part.pseudoType === 'before');
      if (!part) return null;
      const { model: { content: [left, top, right, , , bottom] } } = await send('DOM.getBoxModel', { backendNodeId: part.backendNodeId });
      return { left, top, right, bottom };
    }
    /* The sign that the browser writes before an entry of a list, as a screen reader gets it. Where a stylesheet wrote it with a
       counter, there is only the rule. */
    async function marker(name) {
      const { result: { objectId } } = await send('Runtime.evaluate', { expression: `document.getElementById(${JSON.stringify(name)})` }), { nodes } = await send('Accessibility.queryAXTree', { objectId, role: 'ListMarker' });
      return nodes[0]?.name.value || run(name => getComputedStyle(document.getElementById(name), '::marker').content, name);
    }
    const point = ({ left, right, top, bottom }) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: (left + right) / 2, y: (top + bottom) / 2 });
    return { send, run, errors, media, width, picture, sign, marker, point, ask: (what, ...values) => run(`(ask.${what})(...${JSON.stringify(values)})`), show: () => send('Page.bringToFront'), close: () => fetch(base + '/json/close/' + target.id) };
  }
  async function open(address) {
    const tab = await attach(await (await fetch(base + '/json/new?about:blank', { method: 'PUT' })).json());
    await tab.media();
    await tab.send('Page.navigate', { url: address });
    for (let i = 0; i < 100 && await tab.run('document.readyState') !== 'complete'; i++) await sleep(50);
    await tab.show();
    await tab.run(questions);
    await tab.run('document.fonts.ready.then(() => {})');
    return tab;
  }
  /* the pages with the question that are open, as the installation or the update opens them */
  const asking = async () => (await targets()).filter(target => target.url.endsWith('/welcome.html'));
  async function question() {
    for (let i = 0; i < 50; i++) { const [found] = await asking(); if (found) return attach(found); await sleep(100); }
    throw new Error('the page with the question did not open');
  }
  /* The browser's own page about its extensions: it tells what it thinks of berkeDark, and can load the folder anew, which
     is an update when there is another version in it. */
  async function shelf() {
    const tab = await attach(await (await fetch(base + '/json/new?chrome://extensions/', { method: 'PUT' })).json());
    while (!await tab.run('!!self.chrome?.developerPrivate?.getExtensionsInfo && document.readyState === "complete"')) await sleep(50);
    await tab.run(() => chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true }));   // otherwise a folder that is loaded anew stays switched off
    const own = () => tab.run(() => new Promise(done => chrome.developerPrivate.getExtensionsInfo({ includeDisabled: true }, all => done(all.map(({ id, version, state, manifestErrors, runtimeErrors }) => ({ id, version, state, errors: manifestErrors.length + runtimeErrors.length })))))).then(([berkeDark]) => berkeDark);
    async function anew() {
      await tab.show();
      await tab.run(id => new Promise(done => chrome.developerPrivate.reload(id, { failQuietly: true }, done)), (await own()).id);
      for (let i = 0; i < 100 && (await own()).state !== 'ENABLED'; i++) await sleep(50);
      await sleep(600);   // the page with the question comes a moment later
    }
    return { own, anew };
  }
  return { open, asking, question, shelf };
}

/* ------------------------------------------------------------------ the look */

let bad = 0, good = 0;
function same(what, is, wanted) {
  if (JSON.stringify(is) === JSON.stringify(wanted)) { good++; return; }
  bad++;
  console.log(`FAILED  ${what}\n        is      ${JSON.stringify(is)}\n        wanted  ${JSON.stringify(wanted)}`);
}
/* Two pictures of the same thing: when a page is painted anew, a point may come out one shade apart. */
const alike = async (tab, one, other, slack) => one === other || await tab.ask('apart', one, other, slack) < 3;
const different = (one, other) => Object.keys({ ...one, ...other }).filter(name => one[name] !== other[name]);
const PAGE = colour('bg:base.background'), INKS = [...Object.values(pool.palette).map(({ hex }) => parts(hex).join(' ')), ...Object.keys(TONES).map(colour)];
const texts = JSON.parse(read(PACKAGE, '_locales/en/messages.json'));

const updating = !some.length || some.includes('update') ? update() : null;   // in a browser of its own, at the same time
const { open, asking, question, shelf } = await start('profile', PACKAGE), welcome = await question();
const tabs = {};
let elsewhere;   // pictures of the first face
for (const face of FACES) {
  const tab = tabs[face] = await open(`https://${SITES[face]}/${face}`);
  const test = (what, is, wanted) => same(`${face}: ${what}`, is, wanted);

  /* colours */
  for (const [what, entries] of Object.entries(LOOK)) {
    const own = entries.map(([selector, name, property = 'color', part = null]) => {
      const place = ELSEWHERE[face]?.[[selector, property, part].filter(Boolean).join(' ')];
      return place === null ? null : place ? [place.slice(0, 3), place[3] || name] : [[selector, property, part], name];
    }).filter(Boolean);
    const found = await tab.ask('colours', own.map(([place]) => place));
    test(what, own.map(([place], i) => [place.filter(Boolean).join(' '), found[i]]), own.map(([place, name]) => [place.filter(Boolean).join(' '), colour(name)]));
  }
  const code = (CODE[face] || '').split(' ').filter(Boolean);
  test('words of code', await tab.ask('colours', code.map(kind => ['#code-' + kind, 'color'])), code.map(kind => colour(TONES[kind] ? kind : 'code.' + kind)));
  const grounds = await tab.ask('grounds', PAGE), names = Object.fromEntries(['bg:chat.user.message', 'bg:base.selection', 'bg:ui.button', 'quiet', 'line', 'slide'].map(name => [colour(name), name]));
  test('no ground of the site is left', [grounds.map(([name, ground]) => `${name} ${names[ground] || ground}`).join(' | '), await tab.ask('gradients', PAGE)], [GROUNDS[face], face === 'qwen' ? [['fade', colour('bg:chat.user.message') + ' / 0.6']] : []]);   // there a long message of yours fades into its own ground
  test('no line of the site is left', await tab.ask('lines', LINES.map(colour)), []);
  const lined = (LINED[face] || '').split(' | ').filter(Boolean).map(entry => entry.split(' '));
  test('thin lines instead of other grounds', await Promise.all(lined.map(async ([name]) => [name, ...await tab.ask('lined', '#' + name)])), lined.map(([name, ...line]) => [name, ...line.map(colour)]));
  test('no word has a colour of the site', await tab.ask('inks', INKS), []);
  test('every word can be read', await tab.ask('dim'), []);
  test('corners are square', await tab.ask('corners'), []);
  test('a block of code has one line around it', await tab.ask('framed', '#code'), face === 'deepseek' ? ['code', 'code div::before'] : ['code']);   // there a strip that stays in sight hides the upper line, and has it instead
  await tab.run(() => document.getElementById('code').scrollIntoView({ block: 'center' }));
  const { left, top, bottom } = await tab.ask('box', '#code');
  test('and its upper line looks like the lower one', await alike(tab, await tab.picture({ left: left + 20, top, right: left + 60, bottom: top + 1 }), await tab.picture({ left: left + 20, top: bottom - 1, right: left + 60, bottom })), true);

  /* type and places */
  test('all words are set in the type of the package, but no formula, no drawing and no sign', await tab.ask('others'), { 'gemini-in': ['lumi', 'formula', 'icon'], 'gemini-out': ['icon'], qwen: ['codicon', 'formula'], deepseek: ['formula', 'drawing'] }[face] || ['formula']);
  test('lists have hyphens and numbers', (await Promise.all(['bullet', 'nested-item', 'number', 'nested-bullet', 'task'].map(tab.marker))).map(sign => sign?.replace('counter(list-item) ". "', '1. ')), ['- ', '1. ', '1. ', '- ', '- ']);   // Chromium names a sign that is set by "content" as it is written
  const [hint, , hintPart] = ELSEWHERE[face]?.[HINT] || ['#input', 'color', '::placeholder'];
  test('the hint in the input is upright', await tab.ask('values', [[hint, 'fontStyle', hintPart]]), ['normal']);
  test('it begins behind the block of the cursor, and what you write begins under it', await tab.ask('indents', [[hint, hintPart], ['#input']]), [await tab.run(() => CSS.supports('caret-shape', 'block')) ? 1 : 0, 0]);
  test('its four cuts are there', await tab.ask('cuts'), ['400 italic', '400 normal', '700 italic', '700 normal'].map(cut => 'berkeDark Mono ' + cut));
  test('slanted, bold and underlined words', await tab.ask('type', Object.keys(TYPE)), Object.entries(TYPE));
  test('what you write in other fields is upright and as large as the site shows it', await tab.ask('values', [['#note', 'fontStyle'], ['#note', 'fontSize']]), ['normal', '14px']);
  await tab.run(() => { scrollTo(0, 0); document.getElementById('input').focus(); });
  await tab.send('Input.insertText', { text: 'light 40 m' });
  test('typed words are green and slanted', await tab.ask('typed'), [colour('chat.user.input.text'), 'italic', '400', 1, true]);
  test('no button lies on them', await tab.ask('pressed', ['plus', 'chooser', 'dictate', 'send']), []);
  const [field, room] = [await tab.ask('box', '#input'), await tab.ask('box', '#composer')];
  test('and the input has room for them', field.left >= room.left && field.right <= room.right + 1 && field.right - field.left > 500, true);
  const signs = async () => {
    const found = [];
    for (const [before, words] of [['#mine', 'mine-words'], ['#reply', 'h1'], [face === 'chatgpt-in' ? '#input' : '#input-room', 'input']]) {
      const sign = await tab.sign(before);
      found.push([words, await tab.ask('columnOf', sign), !!sign && Math.abs((sign.top + sign.bottom) / 2 - await tab.ask('middleOf', words)) <= 2]);
    }
    return found;
  };
  const SIGNS = [['mine-words', 0, true], ['h1', 0, true], ['input', 0, true]];
  for (const [width, size] of [[1600, 18], [1200, 16], [800, 15]]) {
    await tab.width(width);
    test(`the letters are ${size} pixels high in a window of ${width}`, [await tab.ask('size'), await tab.ask('drawn')], [size, []]);
    const widths = await Promise.all(['mine', 'reply', 'composer'].map(name => tab.ask('letters', name)));
    test(`the column is 96 letters wide, or as wide as the room (${width})`, widths, Array(3).fill(width === 1600 ? 96 : Math.min(96, widths[0])));
    const columns = { ...COLUMNS, input: 2, ...(face === 'chatgpt-in' && { 'mine-item': 4 }) };   // there a list in your message is one
    test(`columns (${width})`, await tab.ask('columns', Object.keys(columns)), Object.entries(columns));
    test(`signs in the first column, level with the words (${width})`, await signs(), SIGNS);
    test(`rows (${width})`, await tab.ask('rows', Object.keys(ROWS)), Object.entries(ROWS));
    const folded = { 'gemini-out': 4, deepseek: Math.floor(192 / await tab.ask('row')) }[face];
    if (folded) test(`the site folds a long message of yours: after a whole line (${width})`, await tab.ask('rows', ['long-content']), [['long-content', folded]]);
  }
  for (const width of [390, 1600]) {
    await tab.width(width);
    const space = await tab.ask('between', 'mine', 'h1');
    test(`one or two lines between your message and the answer (${width})`, space >= .9 && space <= (width === 390 ? 2.5 : 2.1) || space, true);
  }
  test('one empty line between all parts of an answer', await tab.ask('gaps', await tab.run('document.querySelector("#blocks") ? "#blocks" : "#reply"')), face === 'chatgpt-out' ? [['copy-table', 0]] : []);   // there the space above a table lies inside of its box
  if (['chatgpt-out', 'grok', 'qwen'].includes(face)) test('the button of a table stands above it', (await tab.ask('box', '#copy-table')).bottom <= (await tab.ask('box', '#table')).top + 2, true);
  test('a menu has a thin line around it', await tab.ask('lined', face === 'chatgpt-out' ? '#menu > nav' : '#menu'), [colour(['chatgpt-out', 'gemini-in', 'gemini-out', 'kimi'].includes(face) ? 'edge' : 'line')]);
  test('and is wide enough for its words', await tab.ask('broken', '#menu'), []);
  test('a dialog has the blue line of the window', (await tab.ask('lined', ['chatgpt-out', 'qwen'].includes(face) ? '#dialog-box' : '#dialog')).at(-1), colour('=blue'));   // there the box of a dialog is a part of it
  test('what a button says under the pointer has the ground of the page and a thin line around it', [await tab.ask('colours', [['#tip', GROUND], ['#tip', 'color']]), (await tab.ask('lined', '#tip')).at(-1)], [['bg:base.background', 'base.text'].map(colour), colour('edge')]);
  if (face === 'gemini-in') test('the boxes around a menu do not cut its corners off, and what is chosen is lavender down to its words', [await tab.ask('values', [['#menu', 'borderTopLeftRadius'], ['.popover-menu', 'borderTopLeftRadius'], ['.cdk-overlay-pane > .container', 'borderTopLeftRadius']]), await tab.ask('colours', [['#menu-chosen-words', 'color'], ['#menu-item .label', 'color']])], [['2px', '2px', '2px'], ['chat.dialog.option.selected', 'base.text'].map(colour)]);
  test('nothing lies on the words of code, tables and texts', await tab.ask('covered', ['mine-words', 'text', 'head', 'cell', 'language', 'code-words', 'shell-words', 'last']), []);
  await tab.run(() => scrollTo(0, 0));
  await tab.point(await tab.ask('box', '#menu-item'));
  await sleep(250);   // the sites let such a colour come slowly
  test('what lies under the pointer in a menu has a ground of our colours, with square corners', [await tab.ask('colours', [[face === 'gemini-in' ? '#menu-item-words' : '#menu-item', GROUND, face === 'chatgpt-out' ? '::before' : null], ['#menu-item', GROUND, '::after']]), await tab.ask('corners')], [[colour('bg:base.selection'), 'not there'], []]);
  if (face === 'qwen') {   // it has several variables for that, which are grounds of other things too
    await tab.point(await tab.ask('box', '#button'));
    test('so has a button', await tab.ask('colours', [['#button', GROUND]]), [colour('bg:base.selection')]);
  }
  if (face === 'grok') {   // the button for the rest of a long message of yours is grey
    await tab.run(() => document.getElementById('more').scrollIntoView({ block: 'center' }));
    await tab.point(await tab.ask('box', '#more'));
    test('so has a grey button, whose words can be read there', [await tab.ask('colours', [['#more', GROUND]]), await tab.ask('dim')], [[colour('bg:base.selection')], []]);
  }
  await tab.point({ left: 0, top: 0, right: 0, bottom: 0 });
  test('one sees which button the keyboard has reached', await tab.ask('lostKeys'), []);
  test('and the line around it is blue', await tab.ask('keys'), [colour('=blue')]);

  /* another language: letters that the package does not have come from a good font of the computer, and what has no slanted
     letters gets none */
  const languages = await tab.run(() => ['en', 'ja', 'zh-CN', 'zh-TW', 'ko', 'ru'].map(lang => { document.documentElement.lang = lang; const { fontFamily, fontSynthesisStyle } = getComputedStyle(document.getElementById('text')); return [lang, fontFamily.split(', ')[4].replaceAll('"', ''), fontSynthesisStyle]; }));
  test('Japanese, Chinese and Korean', languages, [['en', 'monospace', 'auto'], ['ja', 'BIZ UDGothic', 'none'], ['zh-CN', 'PingFang SC', 'none'], ['zh-TW', 'PingFang TC', 'none'], ['ko', 'Apple SD Gothic Neo', 'none'], ['ru', 'monospace', 'auto']]);
  await tab.run(() => { document.documentElement.lang = 'en'; });

  /* the same page without berkeDark beside it: another theme, narrow windows, paper, a contrast theme */
  const plain = await open(`https://other.example/${face}`), both = async work => { for (const page of [tab, plain]) await work(page); };
  await plain.point({ left: 0, top: 0, right: 0, bottom: 0 });
  await plain.ask('lostKeys');   // the browser measures a link otherwise once the keyboard has been there
  await plain.run(() => document.getElementById('input').focus());
  await plain.send('Input.insertText', { text: 'light 40 m' });
  await both(page => page.run(() => document.activeElement.blur()));   // a cursor that comes and goes makes two pictures different
  if (ALONE[face]) test('what is no text of the answer stays as the site made it', await tab.ask('values', ALONE[face]), await plain.ask('values', ALONE[face]));
  await tab.show();
  if (face === 'qwen') {
    const box = await tab.ask('box', '#composer'), written = await tab.picture(box);
    const layer = on => tab.run(on => { const layer = document.getElementById('input-layer'), field = document.getElementById('input'); field.classList.toggle('message-input-textarea-highlighted', on); layer.classList.toggle('message-input-highlight-inactive', !on); layer.textContent = on ? field.value : ''; }, on);
    await layer(true);   // the site does so when a word stands for a file or a tool
    test('words of the input that a layer draws look like those of the field', await alike(tab, await tab.picture(box), written), true);
    await layer(false);
    test('its scrollbars stay narrow', await tab.ask('values', [['html', 'scrollbarWidth'], ['#code', 'scrollbarWidth']]), ['thin', 'thin']);
  }
  /* letters that begin half a point further along are drawn a little otherwise: there the window is one point wider, and what
     begins inside of a point is moved to a whole one. Firefox may still set the letters of a line one point higher. */
  const begins = async width => { await tab.width(width, 3000); return (await tab.ask('box', '#mine')).left; }, pictures = [];
  let edge = await begins(1600);
  if (elsewhere && Math.abs(edge % 1 - elsewhere.edge % 1) > .1) edge = await begins(1601);
  for (const [from, to] of ALIKE) { await tab.ask('level', from); const [above, below] = [await tab.ask('box', '#' + from), await tab.ask('box', '#' + to)]; pictures.push(await tab.picture({ left: Math.floor(edge), top: above.top, right: Math.floor(edge) + 700, bottom: below.bottom })); }
  elsewhere ??= Object.assign(pictures, { edge });
  await tab.ask('level');
  test(`these parts look as on ${FACES[0]}`, (await Promise.all(ALIKE.map(async (part, i) => (face === 'kimi' && part[0] === 'table') || await alike(tab, pictures[i], elsewhere[i], process.env.FIREFOX ? 1 : 0) ? '' : part.join(' … ')))).filter(Boolean), []);
  await both(page => page.width(1600));
  for (const system of ['light', 'dark']) { await tab.media(system); await tab.picture(); }   // the first picture of a page is not quite like those after it
  const [night, there] = [await tab.ask('look'), await plain.ask('look')], picture = await tab.picture();
  await both(async page => { await page.media('light'); await page.run("self.choose?.('light')"); });
  test('the same when the site is set to its light theme', [different(night, await tab.ask('look')), await alike(tab, await tab.picture(), picture)], [face === 'qwen' ? ['sign'] : [], true]);   // there a black picture, which is turned white
  test('without berkeDark its two themes differ', different(there, await plain.ask('look')).length > 100, true);
  await both(async page => { await page.media('dark', 'print'); await page.run("self.choose?.('dark')"); });
  /* Styles that are worked out from the beginning: Firefox does not look again at a menu that is open while the medium changes.
     And each page is in front, or there would be no picture, and has the pointer in its corner. */
  const anew = async page => {
    await page.show();
    await page.run(() => { const own = document.documentElement.style; own.display = 'none'; document.body.offsetHeight; own.display = ''; });
    await page.point({ left: 0, top: 0, right: 0, bottom: 0 });
    await page.picture();
  };
  const paper = {};
  await both(async page => { await anew(page); paper[page === tab] = await page.ask('look'); });   // the pointer is only on the page in front
  /* on Kimi the columns of a table keep the widths that the site has measured on the screen */
  const table = face === 'kimi' ? await tab.run(() => { const all = [...document.body.querySelectorAll('*:not(script, style)')]; return all.filter(element => element.closest('#table table')).map(element => element.id || `${all.indexOf(element) + 1} ${element.localName}`); }) : [];
  test('printing stays as the site made it', different(paper.false, paper.true).filter(name => !table.includes(name)), []);
  await both(page => page.media('dark', '', 'active'));
  await both(anew);
  const theirs = [...(await plain.ask('all')).map(([, ink]) => ink), await plain.ask('system', 'LinkText')];
  await tab.show();
  test('under a contrast theme there are only its colours', (await tab.ask('all')).filter(([, ink]) => !theirs.includes(ink)), []);
  await both(page => page.media());
  for (const width of [1100, 800, 480, 360]) {
    await both(page => page.width(width));
    const [ours, own] = [tab, plain].map(page => Promise.all([page.ask('sideways'), page.ask('outside')])), [menu, mine, composer, send] = await Promise.all(['#menu', '#mine', '#composer', '#send'].map(name => tab.ask('box', name)));
    const before = (await own).flat();
    test(`nothing is too wide for a window of ${width}`, [(await ours).flat().filter(name => !before.includes(name)), menu.left >= 0 && menu.right <= width, Math.abs(mine.left - composer.left) < 1, send.right <= composer.right], [[], true, true, true]);
  }
  await both(page => page.width());
  if (face === 'deepseek') test('the marks for jumping stay at their place', await tab.ask('box', '#jump-mark'), await plain.ask('box', '#jump-mark'));
  await plain.close();
}
if (tabs['chatgpt-out']) {
  const tab = tabs['chatgpt-out'];
  same('chatgpt-out: two lines above a table, where its button stands', await tab.ask('between', 'h5', 'table'), 2);
  await tab.run(() => document.getElementById('mine').removeAttribute('data-user-message-bubble'));
  same('chatgpt-out: your words can be read even if the site gives them another name', await tab.ask('dim'), []);
  await tab.run(() => document.getElementById('mine').setAttribute('data-user-message-bubble', ''));
  await tab.width(1600, 3000);
  same('chatgpt-out: no place is kept free for a scrollbar that is not there', await tab.run(() => document.body.getBoundingClientRect().width), 1600);
  await tab.width();
  /* moved aside, the page folds the list there: that is the site's, and so is the scrollbar for it, which nobody sees */
  same('chatgpt-out: the page can be moved aside, without a scrollbar for that', await tab.run(() => [getComputedStyle(document.documentElement).overflowX, innerHeight - document.documentElement.clientHeight]), ['auto', 0]);
}
if (tabs['gemini-out']) {
  const tab = tabs['gemini-out'];
  same('gemini-out: a report has its lines like an answer, but no dot', [await tab.ask('gaps', '#report'), await tab.ask('gaps', '#report-blocks'), await tab.run(() => getComputedStyle(document.getElementById('report'), '::before').content)], [[], [], 'none']);
}
if (tabs.grok) {
  const tab = tabs.grok;
  same('grok: one line between an answer, with its small signs, and your next message', await tab.ask('between', 'signs', 'next'), 1);
  same('grok: the name of a file is whole', await tab.run(() => { const name = document.getElementById('file-name'); return name.scrollWidth <= name.clientWidth; }), true);
  const [no, yes] = await Promise.all(['#cookies-no', '#cookies-yes'].map(button => tab.ask('values', ['color', 'backgroundColor', 'borderTopColor', 'boxShadow'].map(property => [button, property]))));
  same('grok: no button of the notice about cookies is more inviting than the other', no, yes);
}
if (tabs.qwen) {
  const tab = tabs.qwen, columns = (await tab.ask('columns', ['long-words', 'share-title', 'share-words'])).map(([, column]) => column);
  same('qwen: the title of a shared page begins where the words of the conversation begin', columns, Array(3).fill(columns[0]));
  same('qwen: what the site did before an answer is grey', await tab.ask('colours', [['#tool', 'color'], ['#tool-sign', 'color']]), [colour('quiet'), colour('quiet')]);
}

if (tabs.kimi) {
  const tab = tabs.kimi;
  await tab.show();
  await tab.point(await tab.ask('box', '#scroller'));
  same('kimi: its scrollbars come under the pointer, in green', await tab.ask('colours', [['#scroller', 'scrollbarColor']]), [colour('slide')]);
  await tab.point({ left: 0, top: 0, right: 0, bottom: 0 });
  same('kimi: two lines between an answer, with its small signs, and your next message', await tab.ask('between', 'signs', 'next'), 2);
  same('kimi: what it thought before an answer stays small and quiet, has no dot, and begins where the words begin', [await tab.ask('values', [['#thoughts', 'content', '::before'], ['#thoughts-words', 'fontSize'], ['#thoughts-words', 'fontStyle'], ['#thoughts-entry', 'fontSize', '::marker']]), await tab.ask('colours', [['#thoughts-words', 'color'], ['#tool-words', 'color']]), await tab.ask('columns', ['tool-words', 'thoughts-words', 'second-words'])], [['none', '14px', 'normal', '14px'], ['base.muted', 'quiet'].map(colour), [['tool-words', 2], ['thoughts-words', 2], ['second-words', 2]]]);
  /* the site measures the words of a table, and gives the heads and the rows, which are two tables, the same columns */
  const places = await tab.run(() => [...document.querySelectorAll('#table table')].map(table => [...table.rows[0].cells].flatMap(cell => { const { left, right } = cell.getBoundingClientRect(); return [Math.round(left), Math.round(right)]; })));
  same('kimi: the heads of a table stand over their columns, and none is broken', [places[0], await tab.run(() => [...document.querySelectorAll('#table span')].map(words => words.getClientRects().length))], [places[1], Array(6).fill(1)]);
  /* its second address; and the pages that tell about the site, which have a look of their own */
  const grounds = [];
  for (const address of ['www.kimi.ai/kimi', 'www.kimi.com/features/kimi', 'www.kimi.ai/en/help/kimi', 'www.kimi.com/code/docs/kimi']) { const page = await open('https://' + address); grounds.push(...await page.ask('colours', [['body', GROUND]])); await page.close(); }
  same('kimi: it has its colours at both addresses, but not on the pages about it', grounds, [colour('bg:base.background'), '24 24 23', '24 24 23', '24 24 23']);
}

/* ------------------------------------------------------------------ what the script finds */

const claude = tabs['claude.ai'] = await open('https://claude.ai/claude'), names = Object.keys(tabs);
for (const name of names) await tabs[name].width(1600, 3000);
const kept = () => welcome.run(() => chrome.storage.local.get()), state = () => welcome.run(() => document.getElementById('state').textContent);
/* The pages that have marks. A page behind another one does not draw, and marks come when it does; so each is shown for a moment. */
async function marked() {
  const found = [];
  for (const name of names) { await tabs[name].show(); await sleep(150); if (await tabs[name].ask('count')) found.push(name); }
  return found;
}
/* the marks inside some elements, as soon as they are the wanted ones; after two seconds as they are */
async function marksIn(tab, wanted) {
  await tab.show();
  for (let i = 0; ; i++) {
    const found = await tab.run(names => names.map(name => [name, ask.marks('#' + name)]), wanted.map(([name]) => name));
    if (i === 40 || JSON.stringify(found) === JSON.stringify(wanted)) return found;
    await sleep(50);
  }
}
const view = async tab => [await tab.run(() => document.documentElement.outerHTML), await tab.picture(await tab.ask('box', '#text'))];
const WANTED = [...Object.entries(MARKS), ...NO_MARKS.map(name => [name, ''])];
/* Qwen puts an editor in the place of its code. That sets the lines at their places in any order: here the second one comes first. */
const EDITOR = WANTED.map(([name, marks]) => [name, name === 'shell-words' ? 'option --depth | number 90 | operator | | name tee | string "light today.txt" | name python3 | path src/light.py' : marks]);

same('the installation opens the page with the question, once', (await asking()).length, 1);
same('before any answer nothing is marked', [await marked(), await kept(), await state()], [[], {}, '']);
const before = {};
for (const face of FACES) { await tabs[face].show(); before[face] = await view(tabs[face]); }

/* version 2.0 asked for claude.ai alone, and kept the answer as "words" */
await welcome.run(() => chrome.storage.local.set({ words: true }));
const CLAUDE = [['reply', 'number 200 | number 1000']];
same('a yes for claude.ai alone marks only claude.ai', [await marksIn(claude, CLAUDE), await marked()], [CLAUDE, ['claude.ai']]);
same('and the page says so', await state(), texts.welcomeIsOnlyClaude.message);

await press(welcome, 'yes');
same('a yes is kept for all seven sites', [await kept(), await state()], [{ chats: true, words: true }, texts.welcomeIsOn.message]);
const NEW = [['Now 12 lamps', 'number 12'], ['Now 125 lamps at 16:05', 'number 125 | date 16:05'], ['2026年12月23日、水深90mで3.5%', 'date 2026年12月23日 | number 90 | number 3.5%'], ['В 16:05 на глубине 90 м было −5 °C', 'date 16:05 | number 90 | number 5']];
/* another line at the end of the answer */
const add = tab => tab.run(() => { const last = document.getElementById('last'), copy = last.cloneNode(true); copy.id = 'new'; last.after(copy); });
const write = (tab, words) => tab.run(words => { document.createTreeWalker(document.getElementById('new'), NodeFilter.SHOW_TEXT).nextNode().data = words; }, words);
for (const face of FACES) {
  const tab = tabs[face], test = (what, is, wanted) => same(`${face}: ${what}`, is, wanted);
  test('what is marked, and what is not', await marksIn(tab, WANTED), WANTED);
  test('marks have the colours of the pool', await tab.ask('kinds'), KINDS.map(kind => ['bd-' + kind, colour(kind.replaceAll('-', '.'))]));
  const [html, picture] = await view(tab);
  test('they can be seen, and nothing else of the page has changed', [!await alike(tab, picture, before[face][1]), html === before[face][0]], [true, true]);

  const painted = () => tab.run(() => new Promise(done => requestAnimationFrame(() => setTimeout(done))));   // a page hears of another theme with its next picture
  await tab.media('dark', '', 'active');
  await painted();
  const forced = await tab.ask('kinds');
  await tab.media();
  await painted();
  test('under a contrast theme they are away, and then come back', [forced, (await tab.ask('kinds')).length], [[], KINDS.length]);

  const count = await tab.ask('count');
  await add(tab);
  for (const [words, marks] of NEW) { await write(tab, words); test(`new text: ${words}`, await marksIn(tab, [['new', marks]]), [['new', marks]]); }
  await tab.run(() => {
    const reply = document.getElementById('reply'), again = reply.cloneNode(true);
    again.id = 'again';
    reply.after(again);
    for (const name of ['mine-words', 'input']) {   // as if you quoted an answer
      const quoted = reply.cloneNode();
      quoted.id = '';
      quoted.append(document.getElementById('text').cloneNode(true));
      document.getElementById(name).append(quoted);
    }
  });
  const again = [['again', await tab.ask('marks', '#reply')]];
  test('a new answer is marked like the one before', await marksIn(tab, again), again);
  await sleep(100);
  test('but none in your own words', await tab.run(() => ['#mine', '#input'].map(ask.marks)), ['', '']);
  await tab.run(() => { for (const name of ['mine-words', 'input']) document.getElementById(name).lastChild.remove(); for (const name of ['again', 'new']) document.getElementById(name).remove(); });
  await tab.run(() => {   // one field within a line, one between the lines
    const [text, bullets, last] = ['text', 'bullets', 'last'].map(name => document.getElementById(name)), line = last.cloneNode();
    const [word, field] = ['span', 'div'].map(kind => Object.assign(document.createElement(kind), { id: kind, contentEditable: 'true' }));
    word.append('77 lamps');
    field.append(text.cloneNode(true), bullets.cloneNode(true));
    line.id = 'new';
    line.append('Now 12 of ', word);
    last.after(line, field);
  });
  const written = [['new', 'number 12'], ['div', '']];
  test('what you write in a field inside of an answer is not read', await marksIn(tab, written), written);
  await tab.run(() => {
    const reply = document.getElementById('reply'), brief = reply.cloneNode(true);
    document.getElementById('div').remove();
    document.getElementById('new').replaceChildren('Now 125 lamps');
    reply.after(brief);
    brief.remove();
  });
  const beside = [['new', 'number 125']];
  test('an answer that comes and goes at once disturbs nothing', await marksIn(tab, beside), beside);
  await tab.run(() => document.getElementById('new').remove());
  await sleep(100);
  test('marks go with their words', [await tab.ask('lost'), await tab.ask('count')], [0, count]);
}
if (tabs.deepseek) {
  const human = await open('https://chat.deepseek.com/human');
  same('deepseek: the page that asks whether you are human keeps its black words on white', await human.run(() => ['human-title', 'human-words'].map(name => getComputedStyle(document.getElementById(name)).color)), ['rgb(0, 0, 0)', 'rgb(0, 0, 0)']);
}
if (tabs['gemini-out']) {
  const wanted = [['report-words', 'number 10 | number 3'], ['report-item', 'number 9'], ['plan', '']];
  same('gemini-out: a report is marked too, a plan is not', await marksIn(tabs['gemini-out'], wanted), wanted);
}
if (tabs.qwen) {
  const tab = tabs.qwen, words = (kind, text) => `<span class="${kind}">${text.replaceAll(' ', '&nbsp;')}</span>`;
  await tab.run((command, code) => { edit(document.getElementById('shell-words'), command); edit(document.getElementById('code-words'), code); }, [words('mtk1', 'python3 src/light.py \\'), words('mtk1', '  --depth 90 | tee "light today.txt"')],
    [words('mtk14', 'def') + words('mtk1', ' light(depth):'), words('mtk1', '    ') + words('mtk14', 'return') + words('mtk1', ' ') + words('mtk8', '0.97') + words('mtk1', ' ** depth  ') + words('mtk10', '# 3% less each metre')]);
  same('qwen: the lines of its editor are marked like the code before them', await marksIn(tab, EDITOR), EDITOR);
  same('qwen: words of code in it', await tab.ask('colours', ['14', '8', '10', '1'].map(kind => ['#code-words .mtk' + kind, 'color'])), ['code.keyword', 'code.number', 'comment', 'code.text'].map(colour));
  await tab.run(numbers => {   // its light setting has other numbers for the same kinds of words
    for (const word of document.querySelectorAll('#code-words span span')) word.className = numbers[word.className] || word.className;
    document.getElementById('code-words').closest('.monaco-editor').className = 'monaco-editor vs';
  }, { mtk14: 'mtk6', mtk8: 'mtk7', mtk10: 'mtk9' });
  same('qwen: and with the numbers of its light setting', await tab.ask('colours', ['6', '7', '9', '1'].map(kind => ['#code-words .mtk' + kind, 'color'])), ['code.keyword', 'code.number', 'comment', 'code.text'].map(colour));
  same('qwen: nothing of the site is left in it', [await tab.ask('grounds', PAGE), await tab.ask('lines', LINES.map(colour)), await tab.ask('inks', INKS), await tab.ask('corners'), (await tab.ask('dim')).filter(name => !/ div$/.test(name))], [[['mine', colour('bg:chat.user.message')], ['code div', colour('slide')], ['shell div', colour('slide')], ['long', colour('bg:chat.user.message')], ['send', colour('bg:ui.button')]], [], [], [], []]);   // the numbers of its lines are quiet on purpose
}

await press(welcome, 'no');
same('a no is kept', [await kept(), await state()], [{ chats: false, words: false }, texts.welcomeIsOff.message]);
for (const face of FACES) { await add(tabs[face]); await write(tabs[face], 'Now 12 lamps'); }
same('a no takes all marks away, and new text gets none', await marked(), []);
for (const face of FACES) { await tabs[face].show(); same(`${face}: the page looks as before the yes`, await alike(tabs[face], (await view(tabs[face]))[1], before[face][1]), true); }
await press(welcome, 'yes');
for (const face of FACES) { const wanted = face === 'qwen' ? EDITOR : WANTED; same(`${face}: a yes brings them back`, await marksIn(tabs[face], wanted), wanted); }

for (const face of FACES) same(`${face}: no error, and nothing refused by the policy of the page`, [await tabs[face].run('problems'), tabs[face].errors], [[], []]);
same('no page has asked for anything else', [...asked].filter(address => !/\/favicon\.ico$|^claude\.ai\/claude$|^chat\.deepseek\.com\/human$|^www\.kimi\.(?:ai|com)\/(?:.+\/)?kimi$/.test(address) && !Object.keys(SITES).some(face => [`${SITES[face]}/${face}`, `other.example/${face}`].includes(address))), []);

/* ------------------------------------------------------------------ an Arabic page */

/* It is written from the right: so are the marks and the columns, and letters that belong together stay together. */
for (const face of FACES) {
  const tab = tabs[face], columns = Object.entries({ ...COLUMNS, input: 2 }).filter(([name]) => !/^(?:language|code-words|shell-words)$/.test(name));   // code is written from the left
  await tab.show();
  await tab.run(() => {
    Object.assign(document.documentElement, { lang: 'ar', dir: 'rtl' });
    for (const element of document.querySelectorAll('[dir]')) if (!element.closest('#code, #shell')) element.dir = 'rtl';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) if (!node.parentElement.closest('#code, #shell, script, style')) node.data = node.data.replace(/\p{Script=Latin}+/gu, 'ضوء');
    const field = document.getElementById('input');
    if (field.localName === 'textarea') field.value = 'ضوء';
  });
  same(`${face}: columns of an Arabic page`, await tab.ask('columns', columns.map(([name]) => name)), columns);
  same(`${face}: its signs`, [await tab.ask('columnOf', await tab.sign('#mine')), await tab.ask('columnOf', await tab.sign('#reply')), ...await tab.ask('values', [['#mine', 'content', '::before'], ['#quote', 'borderRightWidth'], ['#quote', 'borderLeftWidth']])], [0, 0, '"◀\ufe0e" / ""', '3px', '0px']);
  same(`${face}: its letters`, await tab.ask('values', ['nav-other', 'mine-words', 'h2', 'text', 'language', 'input', 'menu-item'].map(name => ['#' + name, 'fontVariantLigatures'])), Array(7).fill('no-contextual'));   // "none" would part them
}

/* ------------------------------------------------------------------ the end */

/* A rule may look into an element with ":has()" only for that element itself: for what stands below it, the browser would go
   through the whole page again at every new line of an answer. */
same('no rule looks into an element for the sake of others below it', await welcome.run(sheets => {
  const found = [];
  function isDeep(selector) {
    let depth = 0, looks = false;
    for (let i = 0; i < selector.length; i++) {
      if ('(['.includes(selector[i])) depth++;
      if (')]'.includes(selector[i])) depth--;
      if (selector.startsWith(':has(', i)) looks = true;
      if (!depth && selector[i] === ',') looks = false;
      if (!depth && looks && ' >+~'.includes(selector[i])) return true;
    }
    return false;
  }
  function walk(rules, above) {
    for (const rule of rules) {
      const own = rule.selectorText?.replaceAll('&', `:is(${above})`);
      if (own && isDeep(own)) found.push(rule.selectorText);
      walk(rule.cssRules || [], own || above);
    }
  }
  for (const text of sheets) { const sheet = new CSSStyleSheet(); sheet.replaceSync(text); walk(sheet.cssRules); }
  return found;
}, ['chats', 'chatgpt', 'gemini', 'grok', 'qwen', 'deepseek', 'kimi'].map(name => read(PACKAGE, name + '.css'))), []);

const list = await shelf();
same('at the end all pages have their marks', await marked(), names);
await list.anew();
for (const name of names) await tabs[name].run(() => document.getElementById('reply').append(' 12'));
if (process.env.FIREFOX) {   // it starts the new script in the pages that are open, and closes those of the extension
  same('after an update the new script goes on in the pages that are open', await marked(), names);
  const again = await open(`chrome-extension://${(await list.own()).id}/welcome.html`);
  await press(again, 'no');
  same('and hears a no', await marked(), []);
  await again.close();
} else same('the old script in a page that is open during an update stops: it would not hear a no any more', await marked(), []);
const { version, state: condition, errors } = await list.own();
same('the browser has nothing to say against the package', [version, condition, errors], [JSON.parse(read(PACKAGE, 'manifest.json')).version, 'ENABLED', 0]);
same('the same version loaded anew does not ask again', (await asking()).length, 0);
await updating;
console.log(bad ? `${bad} of ${bad + good} tests failed` : `all ${good} tests passed`);
await end(bad ? 1 : 0);

/* ------------------------------------------------------------------ the update from version 2.0 */

/* Version 2.0 comes from the project's history. Both versions lie one after the other in the same folder, because the browser
   knows an extension by its folder; to load that anew is an update then. */
async function update() {
  if (process.env.FIREFOX) return console.log('not tested: the update, because Firefox never had version 2.0');
  const folder = join(ROOM, 'package'), old = join(ROOM, 'old', 'web');
  mkdirSync(dirname(old));
  try { execFileSync('tar', ['-x', '-C', dirname(old)], { input: execFileSync('git', ['-C', PROJECT, 'archive', '58fa6e0', 'web'], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }) }); } catch { return console.log('not tested: the update, because version 2.0 is not in the history here'); }
  const put = from => { rmSync(folder, { recursive: true, force: true }); cpSync(from, folder, { recursive: true, filter: path => !/\/web\/(?:tests|tools|store|[^/]*\.zip)$/.test(path) }); };
  put(old);
  const browser = await start('updated', folder), list = await browser.shelf(), PAGES = ['claude.ai/claude', 'chatgpt.com/chatgpt-in', 'gemini.google.com/gemini-in', 'grok.com/grok', 'chat.qwen.ai/qwen', 'chat.deepseek.com/deepseek', 'www.kimi.com/kimi'];
  const answers = async page => [(await browser.asking()).length, await page.run(() => document.getElementById('state').textContent), await page.run(() => chrome.storage.local.get())];
  /* The pages that have marks. Each is opened anew, as the script of the version before does not live on in the old ones. */
  async function marked() {
    const found = [];
    for (const page of PAGES) {
      const tab = await browser.open('https://' + page);
      for (let i = 0; i < 5 && !await tab.ask('count'); i++) await sleep(50);
      if (await tab.ask('count')) found.push(page);
      await tab.close();
    }
    return found;
  }

  let page = await browser.question();
  same('version 2.0 asked after its installation', [(await list.own()).version, ...await answers(page)], ['2.0', 1, '', {}]);
  await page.close();
  put(PACKAGE);
  await list.anew();
  page = await browser.question();
  same('update: who gave no answer to 2.0 is asked again, once', await answers(page), [1, '', {}]);
  same('update: until then nothing is marked', await marked(), []);
  await page.close();

  put(old);   // back to 2.0, and yes to its question about claude.ai
  await list.anew();
  same('version 2.0 asked only once', (await browser.asking()).length, 0);
  page = await browser.open(`chrome-extension://${(await list.own()).id}/welcome.html`);
  await press(page, 'yes');
  same('version 2.0 kept its answer', (await answers(page))[2], { words: true });
  await page.close();
  put(PACKAGE);
  await list.anew();
  page = await browser.question();
  same('update: the page with the question opens once, and says that claude.ai alone has its colours', await answers(page), [1, texts.welcomeIsOnlyClaude.message, { words: true }]);
  same('update: so it is', await marked(), ['claude.ai/claude']);
  await press(page, 'yes');
  same('update: the new yes is for all seven sites', [await answers(page), await marked()], [[1, texts.welcomeIsOn.message, { chats: true, words: true }], PAGES]);
  const { version, state, errors } = await list.own();
  same('update: the browser has nothing to say against it', [version, state, errors], [JSON.parse(read(PACKAGE, 'manifest.json')).version, 'ENABLED', 0]);
}
