#!/usr/bin/env node
/*
 * Runs the tests in Firefox, once this file may run (chmod +x web/tests/firefox.mjs): FIREFOX=/path/to/firefox CHROMIUM=web/tests/firefox.mjs node web/tests/run_tests.mjs
 *
 * The tests talk to the debugging port of Chromium. This program takes the place of Chromium: it starts a separate Firefox
 * without a window and with an empty profile, loads the package as Firefox gets it (tools/package.py), and answers the few
 * commands that the tests use. It understands only what they need. Like Chromium in the tests, this Firefox reaches nothing
 * but the small server on this computer.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

if (process.argv.includes('--version')) { console.log('Firefox'); process.exit(0); }
const option = name => process.argv.find(word => word.startsWith(`--${name}=`)).slice(name.length + 3);
const ROOM = option('user-data-dir'), SOURCE = option('load-extension'), COPY = join(ROOM, 'package'), PROFILE = join(ROOM, 'firefox');
const [WIDTH, HEIGHT] = option('window-size').split(',');
const HOSTS = new Map([...option('host-resolver-rules').matchAll(/MAP (\S+) 127\.0\.0\.1:(\d+)/g)].map(([, host, port]) => [host, +port]));
const PACK = join(dirname(dirname(fileURLToPath(import.meta.url))), 'tools/package.py');
const sleep = milliseconds => new Promise(done => setTimeout(done, milliseconds));
const listen = server => new Promise(done => server.listen(0, '127.0.0.1', () => done(server.address().port)));
const pack = () => { rmSync(COPY, { recursive: true, force: true }); execFileSync('python3', ['-B', PACK, '--firefox', SOURCE, COPY]); };

/* ------------------------------------------------------------------ Firefox and its two doors */

/* Firefox asks this proxy for every address; the proxy knows only the hosts of the test. */
const proxy = createServer((request, reply) => reply.writeHead(502).end());
proxy.on('connect', (request, near) => {
  const port = HOSTS.get(request.url.split(':')[0]);
  near.on('error', () => {});
  if (!port) return near.end('HTTP/1.1 502 Bad Gateway\r\n\r\n');
  const far = connect(port, '127.0.0.1', () => { near.write('HTTP/1.1 200 OK\r\n\r\n'); far.pipe(near); near.pipe(far); });
  far.on('error', () => near.destroy());
  near.on('close', () => far.destroy());
});
const proxyPort = await listen(proxy), free = createServer(), door = await listen(free);
await new Promise(done => free.close(done));

const SETTINGS = {
  'marionette.port': door, 'network.proxy.type': 1, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': proxyPort, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': proxyPort,
  'extensions.autoDisableScopes': 0, 'focusmanager.testmode': true, 'browser.aboutwelcome.enabled': false, 'browser.shell.checkDefaultBrowser': false, 'browser.startup.homepage_override.mstone': 'ignore',
  'termsofuse.bypassNotification': true, 'datareporting.policy.dataSubmissionEnabled': false, 'network.captive-portal-service.enabled': false, 'network.connectivity-service.enabled': false,
  'app.update.auto': false, 'extensions.getAddons.cache.enabled': false, 'extensions.blocklist.enabled': false, 'browser.chrome.site_icons': false, 'browser.safebrowsing.malware.enabled': false, 'browser.safebrowsing.phishing.enabled': false,
};
mkdirSync(PROFILE, { recursive: true });
writeFileSync(join(PROFILE, 'user.js'), Object.entries(SETTINGS).map(([name, value]) => `user_pref(${JSON.stringify(name)}, ${JSON.stringify(value)});\n`).join(''));
pack();
const firefox = spawn(process.env.FIREFOX || 'firefox', ['--headless', '--no-remote', '--profile', PROFILE, '--marionette', '--remote-debugging-port=0', '--remote-allow-system-access', 'about:blank'],
  { stdio: 'ignore', detached: true, env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1', MOZ_CRASHREPORTER_DISABLE: '1' } });
const stop = () => { try { process.kill(-firefox.pid, 'SIGKILL'); } catch { /* it has ended already */ } process.exit(0); };
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
const fail = error => { writeFileSync(join(ROOM, 'firefox.txt'), String(error.stack)); if (process.env.FIREFOX_LOG) writeFileSync(process.env.FIREFOX_LOG, String(error.stack) + '\n', { flag: 'a' }); };
process.on('uncaughtException', fail);
process.on('unhandledRejection', fail);

/* the older door, Marionette: it reaches the browser itself, and pages with the rights of the browser. One command at a time. */
let socket;
while (!socket) { await sleep(150); socket = await new Promise(done => { const s = connect(door, '127.0.0.1', () => done(s)).on('error', () => done()); }); }
let rest = Buffer.alloc(0), count = 0, queue = Promise.resolve();
const waiting = new Map();
socket.on('error', () => {});
socket.on('data', data => {
  for (rest = Buffer.concat([rest, data]); ;) {
    const colon = rest.indexOf(':'), end = colon + 1 + Number(rest.subarray(0, Math.max(colon, 0)));
    if (colon < 0 || rest.length < end) return;
    const message = JSON.parse(rest.subarray(colon + 1, end));
    rest = rest.subarray(end);
    if (!Array.isArray(message)) continue;   // its greeting
    const [, id, error, result] = message, [done, no] = waiting.get(id);
    waiting.delete(id);
    if (error) no(new Error(error.message)); else done(result);
  }
});
const order = (name, values) => new Promise((done, no) => {
  const text = JSON.stringify([0, ++count, name, values]);
  waiting.set(count, [done, no]);
  socket.write(Buffer.byteLength(text) + ':' + text);
});
const inTurn = work => { const mine = queue.then(work); queue = mine.catch(() => {}); return mine; };
const script = (code, values, sandbox) => order('WebDriver:ExecuteAsyncScript', { script: `const done = arguments[arguments.length - 1]; (async () => { ${code} })().then(value => done([value ?? null]), error => done(String(error)));`, args: values, sandbox, newSandbox: true })
  .then(({ value }) => { if (typeof value === 'string') throw new Error(value); return value[0]; });
const BROWSER = `const { AddonManager } = ChromeUtils.importESModule('resource://gre/modules/AddonManager.sys.mjs'), { NavigableManager } = ChromeUtils.importESModule('chrome://remote/content/shared/NavigableManager.sys.mjs');\n`;
/* code that runs in the browser itself */
const inBrowser = (code, ...values) => inTurn(async () => { await order('Marionette:SetContext', { value: 'chrome' }); return script(BROWSER + code, values); });
/* code that runs in a page, but with the rights of the browser: it sees the signs that stylesheets add */
const inPage = (page, code, ...values) => inTurn(async () => { await order('Marionette:SetContext', { value: 'content' }); await order('WebDriver:SwitchToWindow', { handle: page, focus: false }); return script(code, values, 'system'); });

while (!existsSync(join(PROFILE, 'WebDriverBiDiServer.json'))) await sleep(50);   // the second door opens a little later
const { capabilities } = await order('WebDriver:NewSession', { acceptInsecureCerts: true, webSocketUrl: true });
await order('WebDriver:SetTimeouts', { script: 60000, pageLoad: 30000 });
await order('WebDriver:SetWindowRect', { x: 0, y: 0, width: +WIDTH, height: +HEIGHT });

/* the newer door, WebDriver BiDi: for the pages */
const bidi = new WebSocket(capabilities.webSocketUrl), open = new Map(), sockets = new Map();   // sockets: page -> those who listen to it
await new Promise((done, no) => { bidi.onopen = done; bidi.onerror = () => no(new Error('no second door')); });
let number = 0;
bidi.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) { const [done, no] = open.get(message.id); open.delete(message.id); if (message.type === 'error') no(new Error(`${message.error}: ${message.message}`)); else done(message.result); }
  else if (message.method === 'log.entryAdded' && message.params.type === 'javascript' && message.params.level === 'error') {
    for (const tell of sockets.get(message.params.source.context) || []) tell({ method: 'Runtime.exceptionThrown', params: { exceptionDetails: { text: message.params.text } } });
  }
};
const send = (method, params = {}) => new Promise((done, no) => { open.set(++number, [done, no]); bidi.send(JSON.stringify({ id: number, method, params })); });
await send('session.subscribe', { events: ['log.entryAdded'] });
await order('Addon:Install', { path: COPY, temporary: true });

/* ------------------------------------------------------------------ the commands of Chromium */

/* a value as Firefox describes it -> the value as Chromium sends it */
const plain = ({ type, value }) => type === 'array' ? value.map(plain) : type === 'object' ? Object.fromEntries(value.map(([name, part]) => [name, plain(part)]).filter(([, part]) => part !== undefined))
  : type === 'null' || type === 'number' && typeof value === 'string' && value !== '-0' ? null : type === 'number' ? Number(value) || 0 : value;
async function evaluate(context, expression) {
  const { type, result, exceptionDetails } = await send('script.evaluate', { expression, target: { context }, awaitPromise: true, userActivation: true, serializationOptions: { maxObjectDepth: null, maxDomDepth: 0 } });
  return type === 'exception' ? { exceptionDetails: { text: exceptionDetails.text } } : { result: { value: plain(result) } };
}
/* A page in front is drawn and has the keys. The newer door does not do this for the pages of an extension. */
const toFront = page => inBrowser(`
  const context = NavigableManager.getBrowsingContextById(arguments[0]), { gBrowser } = context.topChromeWindow, tab = gBrowser.getTabForBrowser(context.embedderElement);
  if (gBrowser.selectedTab === tab) return;
  const done = new Promise(done => gBrowser.addEventListener('TabSwitchDone', done, { once: true }));
  gBrowser.selectedTab = tab;
  await done;`, page);
const press = (context, id, actions, more) => send('input.performActions', { context, actions: [{ type: id, id, actions, ...more }] });
const COMMANDS = {
  /* an object is known here by the words that lead to it */
  'Runtime.evaluate': async ({ expression, returnByValue }, page) => {
    if (!returnByValue) return { result: { objectId: expression } };
    if (expression.includes('.focus(')) await toFront(page);
    return evaluate(page, expression);
  },
  'Page.navigate': ({ url }, page) => send('browsingContext.navigate', { context: page, url: url.replace(/^chrome-extension:/, 'moz-extension:'), wait: 'complete' }),
  'Page.bringToFront': (_, page) => toFront(page),
  'Page.captureScreenshot': async ({ clip }, page) => { await toFront(page); return send('browsingContext.captureScreenshot', { context: page, origin: 'viewport', ...(clip && { clip: { type: 'box', x: clip.x, y: clip.y, width: clip.width, height: clip.height } }) }); },
  'Emulation.setDeviceMetricsOverride': ({ width, height }, page) => send('browsingContext.setViewport', { context: page, viewport: { width: Math.round(width), height } }),
  'Emulation.clearDeviceMetricsOverride': (_, page) => send('browsingContext.setViewport', { context: page, viewport: null }),
  'Emulation.setEmulatedMedia': ({ media = '', features = [] }, page) => inBrowser(`
    const [page, medium, features] = arguments, context = NavigableManager.getBrowsingContextById(page);
    context.mediumOverride = medium;
    context.prefersColorSchemeOverride = features['prefers-color-scheme'] || 'none';
    context.forcedColorsOverride = features['forced-colors'] || 'none';
    context.prefersContrastOverride = features['prefers-contrast'] || 'none';`, page, media, Object.fromEntries(features.map(({ name, value }) => [name, value]))),
  'Input.dispatchKeyEvent': ({ type, key }, page) => press(page, 'key', [{ type: type === 'keyUp' ? 'keyUp' : 'keyDown', value: { Tab: '\ue004' }[key] }]),
  'Input.insertText': ({ text }, page) => press(page, 'key', [...text].flatMap(value => [{ type: 'keyDown', value }, { type: 'keyUp', value }])),
  'Input.dispatchMouseEvent': async ({ x, y }, page) => { await toFront(page); return press(page, 'pointer', [1, 0].map(more => ({ type: 'pointerMove', x: Math.round(x) + more, y: Math.round(y) + more })), { parameters: { pointerType: 'mouse' } }); },   // on another page it may have been at this place already
  /* the box of the sign that a stylesheet puts before an element, and the sign before an entry of a list */
  'DOM.describeNode': async ({ objectId }, page) => ({ node: { pseudoElements: [await inPage(page, `
    const sign = Cu.getGlobalForObject(Services).InspectorUtils.getChildrenForNode(${objectId}, true, false).find(node => node.nodeName === '_moz_generated_content_before');
    if (!sign) return null;
    const { left, top, right, bottom } = sign.getBoundingClientRect();
    return { pseudoType: 'before', backendNodeId: [left, top, right, top, right, bottom, left, bottom] };`)].filter(Boolean) } }),
  'DOM.getBoxModel': ({ backendNodeId }) => ({ model: { content: backendNodeId } }),
  'Accessibility.queryAXTree': async ({ objectId }, page) => ({ nodes: [await inPage(page, `
    return Cu.getGlobalForObject(Services).InspectorUtils.getChildrenForNode(${objectId}, true, false).find(node => node.nodeName === '_moz_generated_content_marker')?.textContent;`)].filter(Boolean).map(value => ({ name: { value } })) }),
};

/* the browser's page about its extensions, of which Firefox has another one */
const SHELF = 'chrome://extensions/', shelves = new Set(), ID = 'berkedark@berkegulmen';
const developerPrivate = {
  updateProfileConfiguration: async () => {},
  getExtensionsInfo: (_, done) => inBrowser(`
    const [id] = arguments, addon = await AddonManager.getAddonByID(id), policy = WebExtensionPolicy.getByID(id), own = 'moz-extension://' + policy.mozExtensionHostname;
    const messages = Services.console.getMessageArray().map(message => { try { return message.QueryInterface(Ci.nsIScriptError); } catch { return null; } });
    return [{
      id: policy.mozExtensionHostname, name: addon.name, version: addon.version, state: addon.isActive ? 'ENABLED' : 'DISABLED',
      manifestErrors: [...policy.extension.errors, ...policy.extension.warnings],
      runtimeErrors: messages.filter(message => message?.sourceName?.startsWith(own) && !(message.flags & Ci.nsIScriptError.warningFlag)).map(message => message.errorMessage),
      permissions: { simplePermissions: [...policy.permissions].filter(name => !/:|^storage$/.test(name)), runtimeHostPermissions: { hosts: policy.allowedOrigins.patterns.map(({ pattern }) => pattern).filter(host => !host.startsWith(own)).sort().map(host => ({ host })) } },
    }];`, ID).then(done),
  reload: async (_, ...more) => {
    pack();
    await inBrowser(`await (await AddonManager.getAddonByID(arguments[0])).reload();`, ID);
    if (typeof more.at(-1) === 'function') more.at(-1)();
  },
};
const onShelf = async ({ expression }) => {
  const world = { chrome: { developerPrivate }, document: { readyState: 'complete' } };
  try { return { result: { value: JSON.parse(JSON.stringify([await runInNewContext(expression, { ...world, self: world })]))[0] } }; } catch (error) { return { exceptionDetails: { text: String(error) } }; }
};

/* ------------------------------------------------------------------ the debugging port */

const server = createServer(async (request, reply) => {
  const { pathname, search, host } = new URL(request.url, `http://${request.headers.host}`);
  const target = (id, url) => ({ id, type: 'page', url: url.replace(/^moz-extension:/, 'chrome-extension:'), webSocketDebuggerUrl: `ws://${host}/page/${id}` });
  const answer = async () => {
    if (pathname === '/json') return (await send('browsingContext.getTree')).contexts.map(({ context, url }) => target(context, url));
    if (pathname.startsWith('/json/close/')) return send('browsingContext.close', { context: pathname.slice(12) });
    const url = decodeURIComponent(search.slice(1));
    const { context } = await send('browsingContext.create', { type: 'tab' });
    if (url === SHELF) shelves.add(context);
    return target(context, url);
  };
  try { reply.end(JSON.stringify(await answer())); } catch (error) { fail(error); reply.writeHead(500).end(); }
});
server.on('upgrade', (request, line) => {
  const page = request.url.split('/').at(-1), listeners = sockets.get(page) || new Set();
  sockets.set(page, listeners);
  line.on('error', () => {});
  line.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(request.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
  const tell = message => {
    const body = Buffer.from(JSON.stringify(message)), head = Buffer.alloc(body.length < 126 ? 2 : body.length < 65536 ? 4 : 10);
    head[0] = 0x81;
    if (head.length === 2) head[1] = body.length; else if (head.length === 4) { head[1] = 126; head.writeUInt16BE(body.length, 2); } else { head[1] = 127; head.writeBigUInt64BE(BigInt(body.length), 2); }
    line.write(Buffer.concat([head, body]));
  };
  listeners.add(tell);
  line.on('close', () => listeners.delete(tell));
  const obey = async ({ id, method, params }) => {
    try {
      if (method === 'Page.navigate' && params.url === SHELF) shelves.add(page);
      const result = shelves.has(page) ? method === 'Runtime.evaluate' ? await onShelf(params) : {} : await COMMANDS[method]?.(params, page) ?? {};
      if (method.startsWith('Tracing.')) throw new Error('only Chromium does this');
      tell({ id, result });
    } catch (error) { fail(new Error(`${method}: ${error.message}`)); tell({ id, error: { message: error.message }, result: { exceptionDetails: { text: error.message } } }); }
  };
  let got = Buffer.alloc(0), pieces = [];
  line.on('data', data => {
    for (got = Buffer.concat([got, data]); got.length >= 2;) {
      let size = got[1] & 127, at = 2;
      if (size === 126) { if (got.length < 4) return; size = got.readUInt16BE(2); at = 4; } else if (size === 127) { if (got.length < 10) return; size = Number(got.readBigUInt64BE(2)); at = 10; }
      if (got.length < at + 4 + size) return;
      const mask = got.subarray(at, at + 4), body = Buffer.from(got.subarray(at + 4, at + 4 + size)).map((byte, i) => byte ^ mask[i % 4]), kind = got[0] & 15, isLast = got[0] & 128;
      got = got.subarray(at + 4 + size);
      if (kind === 8) return line.end();
      if (kind > 2) continue;
      pieces.push(body);
      if (isLast) { const message = JSON.parse(Buffer.concat(pieces)); pieces = []; obey(message); }
    }
  });
});
writeFileSync(join(ROOM, 'DevToolsActivePort'), `${await listen(server)}\n/devtools/browser/firefox`);
