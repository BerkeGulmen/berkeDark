/*
 * Tests of berkeDark on claude.ai: node web/tests/run_tests.mjs
 *
 * They need Node 22 or later, openssl and Chromium (another program of that kind: CHROMIUM=name). A separate Chromium
 * without a window and with an empty profile loads a copy of the folder above. A small server on this computer plays claude.ai with
 * page.html, under a policy as strict as the site's. Every other address is cut off.
 */
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), PACKAGE = dirname(HERE);
const ROOM = mkdtempSync(join(tmpdir(), 'berkedark-web-')), COPY = join(ROOM, 'package');   // the browser loads a copy, so that a test can change its version
cpSync(PACKAGE, COPY, { recursive: true, filter: from => !/(?:^|[/\\])(?:tests|store|pictures|tools)$|\.zip$/.test(from) });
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

  /* Japanese, and one line in Chinese (下午) */
  ['光は水深90mで3.5%しか残らず、200メートルで消えます。', 'number 90 | number 3.5% | number 200'],
  ['2026年12月23日（水）16時5分、または12月24日の16:05です。', 'date 2026年12月23日 | date 16時5分 | date 12月24日 | date 16:05'],
  ['作業は3日間、毎回10時間、合計5回。第3章も参照。', 'number 3 | number 10 | number 5 | number 3'],
  ['2026年に発売、1990年代は別、12月が最も暗い。12か月、3年間', 'date 2026年 | date 1990年代 | date 12月 | number 12 | number 3'],
  ['午前9時30分に開始', 'date 午前9時30分'],
  ['<strong>期間：</strong>3日', 'label 期間： | number 3'],
  ['Python3とGPT-4、UTF-8、3Dモデル、4Kは単語です。', ''],
  ['１２３個、３．５％', 'number １２３ | number ３．５％'],
  ['「90」や（200）、『7』', 'number 90 | number 200 | number 7'],
  ['1〜3個、10～20%、5-8人', 'number 1〜3 | number 10～20% | number 5-8'],
  ['約1,000円、¥5,000、24時間365日', 'number 1,000 | number 5,000 | number 24 | number 365'],
  ['3.5GBのメモリ、100msの遅延、5kmの道', 'number 3.5 | number 100 | number 5'],
  ['2026年12月23日下午，水深90米，剩余3.5%。', 'date 2026年12月23日 | number 90 | number 3.5%'],
  ['1〜3月、12月24〜26日、令和8年、18:00〜20:00、１６：０５、2026/12/23', 'date 1〜3月 | date 12月24〜26日 | date 令和8年 | date 18:00 | date 20:00 | date １６：０５ | date 2026/12/23'],
  ['2000年前、約1500年、1000年以上、2〜3年、16時間', 'number 2000 | number 1500 | number 1000 | number 2〜3 | number 16'],
  ['第3月曜日の3時限目、100年ぶり、1000年ぶり', 'number 3 | number 3 | number 100 | number 1000'],
  ['水深 90m (30階)、25%(50人)、期間:3日、¥1,000/月、90m→5m', 'number 90 | number 30 | number 25% | number 50 | number 3 | number 1,000 | number 90 | number 5'],
  ['1.概要を書く', ''],
  ['O(1)の計算量、x=3のとき、1/3、電話は03-1234-5678', ''],
  ['The word 水深 means depth; this pipe is 90m long.', ''],
  ['手順3：10分待つ。問1：20点。営業は10：00〜18：00', 'number 3 | number 10 | number 1 | number 20 | date 10：00 | date 18：00'],
  ['时间是16:05，90米处。得分为90，85，78。１，０００円', 'date 16:05 | number 90 | number 90 | number 85 | number 78 | number １，０００'],
  ['<strong>GPT-4：</strong>86.4%の正答率', 'label GPT-4： | number 86.4%'],
  ['<strong>日時</strong>：1月15日、<strong>3つ</strong>', 'label 日時 | label ： | date 1月15日 | number 3'],
  ['10:00-18:00、9:05–12:40、9:00—17:00に営業', 'date 10:00 | date 18:00 | date 9:05 | date 12:40 | date 9:00 | date 17:00'],
  ['気温−7℃、前年比▲1.5%、+12行、1ドル=150円、★3つ、🎉5周年', 'number 7 | number 1.5% | number 12 | number 1 | number 150 | number 3 | number 5'],
  ['UTF-8とC++20、x=-1のとき、2^10、<code>n</code>-1のまま', ''],
  ['23日（水）、24日午後3時、12/29(火)、12/30 18:00、3日（計72時間）、比は1/3', 'date 23日 | date 24日 | date 午後3時 | date 12/29 | date 12/30 | date 18:00 | number 3 | number 72'],
  ['令和元年5月1日、25年10〜12月、2020—2025年、12月23号、予約12月25日', 'date 令和元年5月1日 | date 25年 | date 10〜12月 | date 2020—2025年 | date 12月23号 | date 12月25日'],
  ['1000年後、1300年の歴史、1000年に1度、1500年続く。2000年後半、2020年の歴史的な雨', 'number 1000 | number 1300 | number 1000 | number 1 | number 1500 | date 2000年 | date 2020年'],
  ['1000年もの間、1200年にわたり、2000年あまり。2020年ものづくり白書', 'number 1000 | number 1200 | number 2000 | date 2020年'],
  ['水200cc、4bit量子化、16GiB、2ℓ、100haの森', 'number 200 | number 4 | number 16 | number 2 | number 100'],
  ['<strong>CPU：</strong> 90 W', 'number 90'],   // no Japanese letter: as before

  /* Russian */
  ['5-й этап, 90-х годов, 2026-го и 3-я глава', 'number 5 | number 90 | number 2026 | number 3'],
  ['23 декабря 2026 г. в 16:05 осталось 3,5% света на глубине 90 м.', 'number 23 | number 2026 | date 16:05 | number 3,5% | number 90'],
  ['«90», „200“, №7 и № 8', 'number 90 | number 200 | number 7 | number 8'],
  ['Осталось 3,5 % света, от 10 до 15\u00a0% потерь, 100 %-й раствор, −5 %, 5 процентов', 'number 3,5 % | number 10 | number 15\u00a0% | number 100 % | number 5 % | number 5'],
  ['10-летний, 3D-модель, 4K, 5-а класс', ''],
  ['<strong>Срок:</strong> 3 дня', 'label Срок: | number 3'],
  ['с 2-мя детьми, 9:05–12:40, −5 °C, $12 500, ~9 000 ₽, (+3,2%)', 'number 2 | date 9:05 | date 12:40 | number 5 | number 12 | number 500 | number 9 | number 000 | number 3,2%'],
  ['с 23.12.2026 по 5.1.2027, версия 3.12.1, 45.67.8901, Т-34', 'date 23.12.2026 | date 5.1.2027 | number 3.12.1 | number 45.67.8901'],
];
/* The sample on the question page shows what the script finds in such a text, in every language. */
const texts = Object.fromEntries(['en', 'tr', 'ja', 'ru'].map(code => [code, JSON.parse(readFileSync(join(PACKAGE, '_locales', code, 'messages.json'), 'utf8'))]));
for (const { welcomeSample: { message } } of Object.values(texts)) {
  WORDS.push([message.replace(/\[path ([^\]]+)\]/g, '<code>$1</code>').replace(/\[\w+ ([^\]]+)\]/g, '$1'), [...message.matchAll(/\[(\w+ [^\]]+)\]/g)].map(part => part[1]).join(' | ')]);
}
/* a row of a tool -> the marks in it */
const ROWS = [
  ['13件のコマンドを実行、a.pyを読み取り', 'count 13 | path a.py'],
  ['src/light/を検索、3件', 'path src/light/ | count 3'],
  ['Read 資料/報告.pdf and 2 files', 'path 資料/報告.pdf | count 2'],
  ['Выполнено 13 команд, прочитан a.py', 'count 13 | path a.py'],
  ['売上2026.xlsxを編集しました', 'path 売上2026.xlsx'],
  ['docs/はじめに.mdを作成、/home/user/資料を検索', 'path docs/はじめに.md | path /home/user/資料'],
  ['src/lib/light.pyで3件、a.pyとb.jsの12行目', 'path src/lib/light.py | count 3 | path a.py | path b.js | count 12'],
  ['src/components/で12件、「売上」でsrc/を検索', 'path src/components/ | count 12 | path src/'],
  ['「Web/モバイル 比較」を検索中', ''],
  ['海'.repeat(1000) + ' 13 a.pyを編集', 'count 13'],   // so long a row is read as in version 2.0
];
/* a table, its rows parted by ";" and its cells by "|" -> the marks in it. The first row tells the language of a cell without letters. */
const TABLES = [
  ['プラン|料金|容量;無料|¥980|5GB;基本|1,480円|1920×1080、30fps;変化|▲1.5%|9:05–10:40', 'number 980 | number 5 | number 1,480 | number 1920 | number 1080 | number 30 | number 1.5% | date 9:05 | date 10:40'],
  ['Тариф|Цена|Часы;Базовый|$12 500|9:05–10:40;Полный|−5 %|23.12.2026', 'number 12 | number 500 | date 9:05 | date 10:40 | number 5 % | date 23.12.2026'],
  ['Plan|Price|Open;Free|¥980|9:05–10:40;Pro|$12 500|5GB;Team|1,480|23.12.2026', 'number 500 | number 1,480 | number 23.12.2026'],
];
/* Without a Japanese or Cyrillic letter a text has the marks that version 2.0 gave it. This was its rule. */
const RULE_2_0 = /^[(["'“‘«„]?(%?(?:(\d{4}-\d\d-\d\d|\d{1,2}:\d\d(?::\d\d)?)(?!\d)|\d+(?:[.,]\d+)*(?:[-–]\d+(?:[.,]\d+)*)?%?))(?:['’]\p{L}+)?[,.;:)\]?!…"'“”’»]*$/u;
const marks_2_0 = text => [...text.matchAll(/\S+/g)].map(({ 0: word, index }) => (index || !/^\d+\.$/.test(word)) && RULE_2_0.exec(word))
  .filter(Boolean).map(number => (number[2] ? 'date ' : 'number ') + number[1]).join(' | ');
/* every sign before every number before every ending, and some other languages */
const OTHERS = ['', '(', '“', '$', '¥', '№', '#', '~', 'v', '/', '-', '3:'].flatMap(before => ['90', '1,000', '3.5%', '%5', '2026-12-23', '16:05', '5-8', '2026/12/23', '10~20', '16:05-18:00', '1.'].map(number =>
  ['', ',', '.)', 'm', 'px', 'GB', '°C', ' m', '’de', '-th', '-x', '-e', '-m', '(50)', '→5', '×30', '/3', '?!'].map(after => before + number + after).join(' ')));
OTHERS.push('10〜20 m, 0～200, 「90」, （200）, １２３, 16：05, 10・20, 90℃', '깊이 90m에서 3.5%만 남습니다. 2026년 12월 23일 16:05, 200 미터', 'Στα 90 μ. μένει το 3,5%, στις 16:05', 'في عمق 90 م يبقى 3.5% عند 16:05', 'Bei 90 m bleiben 3,5 %, im 5. Stock ab 16:05', '90 metrede ışığın %3,5’i kalır, 17’de');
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
  '--remote-debugging-port=0', `--user-data-dir=${ROOM}/profile`, '--disable-features=DisableLoadExtensionCommandLineSwitch', `--disable-extensions-except=${COPY}`, `--load-extension=${COPY}`,
  `--host-resolver-rules=MAP claude.ai 127.0.0.1:${server.address().port}, MAP other.example 127.0.0.1:${server.address().port}, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`,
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
/* the same, as soon as they are as wanted: a computer that is busy needs a moment longer for them */
const marksOf = async (tab, selector, wanted) => {
  for (let i = 0; ; i++) { const found = await tab.run(marksIn, selector); if (found === wanted || i === 60) return found; await sleep(50); }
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
same('the type comes from the package', await dark.run(async () => { await document.fonts.ready; return [getComputedStyle(document.querySelector('#first')).fontFamily.split(',')[0].replaceAll('"', ''), [...document.fonts].filter(face => face.family.includes('berkeDark') && face.status === 'loaded').length > 0]; }), ['berkeDark Mono', true]);
const box = `(name => { const { left, right, top } = document.getElementById(name).getBoundingClientRect(); return { left, right, top }; })`;
const input = () => dark.run(`(() => { const plus = ${box}('plus'), voice = ${box}('voice'), field = document.getElementById('field');
  const end = field.getBoundingClientRect().right - parseFloat(getComputedStyle(field).paddingRight);
  return [plus.right <= voice.left && voice.left - plus.right < 20, plus.top === voice.top, end <= plus.left]; })()`);
same('the plus sign stands before the other buttons, and words end before it', await input(), [true, true, true]);
await dark.run(() => { document.getElementById('body').dataset.stacked = ''; });
same('with several lines the site\'s own order stays', await dark.run(`${box}('plus').left < 400`), true);
await dark.run(() => { delete document.getElementById('body').dataset.stacked; });
/* What not every browser knows: the cursor as a block, and lines that end between Japanese words. */
const [hasBlock, hasPhrases] = await dark.run(() => [CSS.supports('caret-shape', 'block'), CSS.supports('word-break', 'auto-phrase')]);
same('in an empty input the hint begins behind the block of the cursor', [await dark.run(style, '#empty', 'textIndent', '::before'), await dark.run(style, '#hint', 'textIndent'), await dark.run(style, '#note', 'textIndent', '::placeholder'), await dark.run(style, '#note', 'textIndent')].map(indent => parseFloat(indent) > 5), [hasBlock, hasBlock, hasBlock, false]);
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

/* The package has no Japanese letters. On Japanese pages they come from fonts named for them, and they stay upright. */
const isNamed = (tab, language, selector) => tab.run((language, selector) => {
  const root = document.documentElement, before = root.lang;
  root.lang = language;
  const { fontFamily } = getComputedStyle(document.querySelector(selector));
  root.lang = before;
  return /^berkeDark Mono,.* BIZ UDGothic,.* monospace$/.test(fontFamily.replaceAll('"', ''));
}, language, selector);
same('Japanese pages name Japanese fonts, others do not', [await isNamed(dark, 'ja-JP', '#first'), await isNamed(dark, 'zh-CN', '#first'), await isNamed(dark, 'en', '#first')], [true, false, false]);
same('so does the page with the question', [await isNamed(question, 'ja', 'h2'), await isNamed(question, 'ru', 'h2')], [true, false]);
/* Pointing at an answer shows in the sample what it gives. */
const pointed = async id => {
  const [x, y] = id ? await question.run(id => { const { left, right, top, bottom } = document.getElementById(id).getBoundingClientRect(); return [(left + right) / 2, (top + bottom) / 2]; }, id) : [1, 1];
  await question.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  return question.run(() => { const { color } = getComputedStyle(document.querySelector('.sample .number')); document.getAnimations().forEach(change => change.finish()); return color && getComputedStyle(document.querySelector('.sample .number')).color; });
};
same('pointing at an answer shows in the sample what it gives', [await pointed('yes'), await pointed('no'), await pointed()], ['rgb(255, 0, 255)', 'rgb(255, 232, 194)', 'rgb(255, 232, 194)']);
/* Nobody shall have to look for one of the two answers: in the toolbar's popup and in the tab of a small laptop both are seen at once. */
const answers = [], sample = await question.run(() => document.querySelector('.sample').innerHTML);
const popup = await question.run(() => parseFloat(getComputedStyle(document.body).minWidth)) + 15;   // with its scroll bar
for (const code of ['ja', 'ru', 'tr', 'en']) for (const [width, height] of [[popup, 600], [1366, 633]]) {
  await question.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  answers.push(await question.run((code, texts) => {
    document.documentElement.lang = code;
    for (const element of document.querySelectorAll('[data-text]')) element.textContent = texts[element.dataset.text].message;
    document.querySelector('.sample').textContent = texts.welcomeSample.message.replace(/\[\w+ ([^\]]+)\]/g, '$1');
    return [code, getComputedStyle(document.querySelector('p')).wordBreak, ...['yes', 'no'].map(id => document.getElementById(id).getBoundingClientRect().bottom <= innerHeight)].join(' ');
  }, code, texts[code]));
}
await question.send('Emulation.clearDeviceMetricsOverride');
await question.run(html => { document.querySelector('.sample').innerHTML = html; }, sample);
same('both answers are seen without scrolling, and Japanese lines end between words', answers, [...['ja', 'ja'].map(code => `${code} ${hasPhrases ? 'auto-phrase' : 'normal'} true true`), ...['ru', 'ru', 'tr', 'tr', 'en', 'en'].map(code => code + ' normal true true')]);
const synthesis = (language, font = {}) => dark.run((language, font) => {
  const root = document.documentElement, before = root.lang;
  root.lang = language; Object.assign(root.dataset, font);
  const { fontSynthesisStyle } = getComputedStyle(document.getElementById('sent'));
  root.lang = before; for (const name in font) delete root.dataset[name];
  return fontSynthesisStyle;
}, language, font);
same('signs without an italic, as stars, are tilted by the browser as before, but not on Japanese, Chinese and Korean pages', await Promise.all(['en', 'tr', 'ru', 'ja-JP', 'zh-CN', 'ko'].map(language => synthesis(language))), ['auto', 'auto', 'auto', 'none', 'none', 'none']);
same('nor is anything changed for who has chosen a reading font of the site', await synthesis('ja', { dyslexicFont: '' }), 'auto');
await dark.run(() => { document.getElementById('sent').insertAdjacentHTML('afterend', '<p id="sent-ja">水深の光</p><p id="sent-ru">Light, свет</p>'); });
const picture = async (id, look, language = 'ja') => {
  const clip = await dark.run((id, look, language) => {
    document.documentElement.lang = language;
    const element = document.getElementById(id);
    element.style = look;
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height, scale: 1 };
  }, id, look, language);
  return (await dark.send('Page.captureScreenshot', { format: 'png', clip })).result.data;
};
const UPRIGHT = 'font-style: normal', TILTED = 'font-synthesis-style: auto';
const isDrawn = await dark.run(() => { const text = document.createRange(); text.selectNodeContents(document.getElementById('sent-ja')); return text.getBoundingClientRect().width > 3.5 * parseFloat(getComputedStyle(document.getElementById('sent-ja')).fontSize); });
if (!isDrawn) console.log('not tested: whether Japanese letters stay upright (this computer has no font for them)');
else same('in your message on a Japanese page its letters stand upright (the browser alone would tilt them)', [await picture('sent-ja', '') === await picture('sent-ja', UPRIGHT), await picture('sent-ja', TILTED) === await picture('sent-ja', UPRIGHT)], [true, false]);
for (const language of ['en', 'ja']) {
  same(`Latin and Cyrillic letters are slanted there (${language})`, await picture('sent-ru', '', language) === await picture('sent-ru', UPRIGHT, language), false);
  same(`and by the italic of the package, not by the browser (${language})`, await picture('sent-ru', '', language) === await picture('sent-ru', TILTED, language), true);
}
await dark.run(() => { document.documentElement.lang = 'en'; for (const id of ['sent-ja', 'sent-ru']) document.getElementById(id).remove(); });
const plain = await open('https://claude.ai/plain');
same('a page that is not the app stays as it is', [await plain.run(style, 'body', 'backgroundColor'), await plain.run(style, 'h1', 'color'), await plain.run(style, 'html', 'colorScheme'), await plain.run(style, 'body', 'content', '::after')], ['rgba(0, 0, 0, 0)', 'rgb(0, 0, 0)', 'normal', 'none']);
await dark.show();
same('nothing is marked before the answer', await dark.run('CSS.highlights.size'), 0);

await question.show();
await question.run(() => document.getElementById('yes').click());
await sleep(300);
same('the answer is kept', await question.run(() => chrome.storage.local.get()), { chats: true, words: true });
await dark.show();
await sleep(500);
same('numbers in a reply', await marksOf(dark, '#reply', 'number 200 | number 1000'), 'number 200 | number 1000');
same('a row of a tool', await marksOf(dark, '#row', 'count 13 | path light.py'), 'count 13 | path light.py');
same('your message is not read', await dark.run(marksIn, '#sent'), '');
same('the input is not read', await dark.run(marksIn, '#input'), '');
same('the page stays as it was', await dark.run('document.documentElement.outerHTML') === html, true);

await dark.run(rows => {
  for (const [i, words] of rows.entries()) {
    const row = document.createElement('div');
    row.setAttribute('data-cds', 'TurnStatus');
    row.innerHTML = `<div data-cds-row><span class="cds-row-label" id="row${i}"></span></div>`;
    row.querySelector('span').textContent = words;
    document.querySelector('main').prepend(row);
  }
}, ROWS.map(entry => entry[0]));
await sleep(300);
for (const [i, [words, wanted]] of ROWS.entries()) same('a row of a tool: ' + words, await marksOf(dark, '#row' + i, wanted), wanted);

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
const comeTo = async id => { await dark.run(id => document.getElementById(id).scrollIntoView(), id); await sleep(600); };
for (const [i, [words, wanted]] of WORDS.entries()) {
  if (i % 15 === 14) await comeTo('words' + i);   // only what is near the screen has marks
  same('words: ' + words, await marksOf(dark, '#words' + i, wanted), wanted);
}
await comeTo('command0');
for (const [i, [command, wanted]] of COMMANDS.entries()) same('command: ' + command, await marksOf(dark, '#command' + i, wanted), wanted);
await comeTo('lines0');
for (const [i, [line, wanted]] of CODES.entries()) for (const place of ['lines', 'code']) same(`code (${place}): ${line}`, await marksOf(dark, `#${place}${i}`, wanted), wanted);

/* Colours by a variable tell nothing about a word; lines without a box of their own; cells beside the screen. */
await dark.run(() => {
  const add = (id, inner) => document.querySelector('#reply').append(Object.assign(document.createElement('div'), { id, innerHTML: inner }));
  const words = ['import', '"text"', '42'].map(word => `<span style="color: rgb(from var(--ink) r g b)">${word}</span>`).join(' ');
  add('by-variable', `<div role="group" aria-label="python code"><pre><span data-code-line-group>${words}</span></pre></div>`);
  add('no-box', '<div role="group" aria-label="python code"><pre><span data-code-line-group style="display: contents"><span style="color: #cc7bf4">import</span> sea</span></pre></div>');
  add('wide', `<div style="width: 400px; overflow-x: auto"><table><tr>${'<td><div style="width: 180px">7</div></td>'.repeat(12)}</tr></table></div>`);
});
await comeTo('by-variable');
same('a colour that is a variable: the word itself decides', await marksOf(dark, '#by-variable', 'keyword import | string "text" | number 42'), 'keyword import | string "text" | number 42');
same('a line of code without a box of its own', await marksOf(dark, '#no-box', 'keyword import'), 'keyword import');
const cells = (await dark.run(marksIn, '#wide')).split(' | ').length;
same('cells close beside the screen are marked, those far away are not', cells > 3 && cells < 9, true);
await comeTo('reply');

await dark.run(tables => {
  for (const [i, table] of tables.entries()) {
    const rows = table.split(';').map((row, i) => `<tr>${row.split('|').map(cell => i ? `<td>${cell}</td>` : `<th>${cell}</th>`).join('')}</tr>`);
    document.querySelector('#reply').prepend(Object.assign(document.createElement('table'), { id: 'table' + i, innerHTML: `<thead>${rows[0]}</thead><tbody>${rows.slice(1).join('')}</tbody>` }));
  }
}, TABLES.map(entry => entry[0]));
await sleep(300);
for (const [i, [table, wanted]] of TABLES.entries()) same('a table: ' + table, await marksOf(dark, '#table' + i, wanted), wanted);

await dark.run(texts => {
  const others = Object.assign(document.createElement('div'), { id: 'others' });
  for (const text of texts) others.append(Object.assign(document.createElement('p'), { textContent: text, style: 'position: absolute; margin: 0' }));
  document.querySelector('#reply').prepend(others);
}, OTHERS);
await sleep(700);
const others = [];
for (const [i, text] of OTHERS.entries()) others.push(await marksOf(dark, `#others > :nth-child(${i + 1})`, marks_2_0(text)));
same('texts without a Japanese or Cyrillic letter have the marks of version 2.0', OTHERS.map((text, i) => [text, others[i], marks_2_0(text)]).filter(([, is, wanted]) => is !== wanted), []);
same('and those are many', others.filter(Boolean).join(' | ').split(' | ').length > 150, true);

/* No rule may run away on a long row: once far too long for a Japanese text to be read, once just short enough. */
const [longest, isLastRead] = await dark.run(async () => {
  let longest = 0;
  const observer = new PerformanceObserver(list => { for (const { duration } of list.getEntries()) longest = Math.max(longest, duration); });
  observer.observe({ type: 'longtask' });
  const rows = document.getElementById('others');
  rows.replaceChildren(...['1', '1,', '1-', '1〜', '１', 'あ', '1年', '90m', '90mの', 'a', '-1', '1(', '12月'].flatMap(unit => [20000, 4900].map(signs => Object.assign(document.createElement('p'),
    { textContent: '海' + unit.repeat(signs / unit.length) + 'x', style: 'position: absolute; margin: 0; width: 900px; height: 20px; overflow: hidden; white-space: nowrap; visibility: hidden' }))));
  const isRead = () => [...CSS.highlights.get('bd-prose-date')].filter(({ startContainer }) => rows.lastChild.contains(startContainer)).length > 1000;
  for (let i = 0; i < 50 && !isRead(); i++) await new Promise(done => setTimeout(done, 100));
  const last = isRead();
  rows.remove();
  return [longest, last];
});
same('a very long row of digits or letters holds nothing up', [longest < 1000 || longest, isLastRead], [true, true]);

await dark.run(() => { document.querySelector('#first').firstChild.data = 'Most of the light is gone by 250 metres, at 12:30.'; });
await sleep(300);
same('changed words are marked again', await marksOf(dark, '#first', 'number 250 | date 12:30'), 'number 250 | date 12:30');

await dark.run(() => CSS.highlights.clear());
await dark.run(() => { document.querySelector('#first').firstChild.data = 'Most of the light is gone by 260 metres.'; });
await sleep(300);
same('marks that the page has cleared come back', [await marksOf(dark, '#first', 'number 260'), await marksOf(dark, '#cell', 'number 1000')], ['number 260', 'number 1000']);
await dark.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
await sleep(200);
same('no marks under the colours of a contrast theme', await dark.run('CSS.highlights.size'), 0);
await dark.send('Emulation.setEmulatedMedia', { features: [] });
await sleep(200);
same('and with the usual colours they are there again', await marksOf(dark, '#first', 'number 260'), 'number 260');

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
same('its end is marked when it comes close, its beginning no more', [await marksOf(dark, '#long p:last-child', 'number 5'), await dark.run(marksIn, '#long p:first-child')], ['number 5', '']);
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
same('a page opened after the answer', await marksOf(light, '#reply', 'number 200 | number 1000'), 'number 200 | number 1000');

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
same('and a yes brings them back', await marksOf(dark, '#first', 'number 300'), 'number 300');

await dark.send('Emulation.setEmulatedMedia', { media: 'print' });
same('printing stays as the site made it', [await dark.run(style, 'body', 'backgroundColor'), await dark.run(style, '#first', 'color')], ['rgb(38, 38, 36)', 'rgb(236, 236, 236)']);
await dark.send('Emulation.setEmulatedMedia', { media: '' });
const other = await open('https://other.example/');
same('another website is not touched', [await other.run(style, 'body', 'backgroundColor'), await other.run(marksIn, 'body')], ['rgb(38, 38, 36)', '']);

same('both languages have the same texts', Object.keys(texts.tr), Object.keys(texts.en));
same('Japanese and Russian have them too, each under its own name', ['ja', 'ru'].map(code => [texts[code].language.message, Object.keys(texts[code])]), ['ja', 'ru'].map(code => [code, Object.keys(texts.en)]));
same('the question page shows its texts', await question.run(() => [...document.querySelectorAll('[data-text]')].filter(element => !element.textContent).length), 0);

/* A mark is of use only when the browser paints it: also on elements inside of others, and in the closed boxes in which claude.ai shows some code. */
const canvas = await open('https://claude.ai/chat/4');
await canvas.run(() => {
  const box = Object.assign(document.createElement('diffs-container'), { id: 'closed' });
  box.attachShadow({ mode: 'open' }).innerHTML = '<style>[data-line] { display: block; font: 15px monospace; }</style><pre><code><span data-line><span style="color: #cc7bf4">import</span> sea</span></code></pre>';
  document.querySelector('#reply').append(box);
  for (const message of document.querySelectorAll('[data-cds="UserMessage"]')) message.style.display = 'none';   // it covers the row
});
await sleep(700);
for (const [where, selector, kind, colour] of [['a number', '#cell', 'bd-prose-number', 'rgb(255, 0, 255)'], ['a row of a tool', '#row', 'bd-count', 'color(srgb 0.728627 0.745882 0.776471)'], ['code in a closed box', '#closed', 'bd-code-keyword', BLUE]]) {
  const { is, clip } = await canvas.run((selector, kind) => {
    const [mark] = [...CSS.highlights.get(kind) ?? []].filter(({ startContainer }) => (startContainer.getRootNode().host ?? startContainer.parentElement).closest(selector));
    if (!mark) return { is: 'no mark' };
    const words = document.createRange();
    words.setStart(mark.startContainer, mark.startOffset); words.setEnd(mark.endContainer, mark.endOffset);
    const { x, y, width, height } = words.getBoundingClientRect();
    return { is: getComputedStyle(mark.startContainer.parentElement, `::highlight(${kind})`).color, clip: { x, y, width, height, scale: 1 } };
  }, selector, kind);
  const shot = async () => (await canvas.send('Page.captureScreenshot', { format: 'png', clip })).result.data, marked = await shot();
  await canvas.run(kind => { CSS.highlights.delete(kind); }, kind);
  same(`the browser paints the marks: ${where}`, [is, await shot() !== marked], [colour, true]);
}

const list = await open('chrome://extensions/');
const own = await list.run(() => new Promise(done => chrome.developerPrivate.getExtensionsInfo({ includeDisabled: true }, all => done(all.map(({ name, state, manifestErrors, runtimeErrors, permissions }) => [name, state, manifestErrors.length, runtimeErrors.length, permissions.simplePermissions.length, permissions.runtimeHostPermissions.hosts.map(host => host.host).join()])))));
const SITES = ['chat.deepseek.com', 'chat.qwen.ai', 'chatgpt.com', 'claude.ai', 'gemini.google.com', 'gist.github.com', 'github.com', 'grok.com', 'www.kimi.ai', 'www.kimi.com'];
same('the browser takes the package without a complaint', own, [['berkeDark', 'ENABLED', 0, 0, 0, SITES.map(site => `https://${site}/*`).join()]]);
same('no error on a page', [...dark.errors, ...light.errors, ...question.errors, ...await dark.run('problems'), ...await light.run('problems')], []);
same('nothing else was asked for', [...asked].filter(address => !/^(?:claude\.ai\/(?:chat\/\d|plain|favicon\.ico)|other\.example\/(?:favicon\.ico)?)$/.test(address)), []);

/* An update: the copy takes the number of version 2.0 and what that version had saved, and then its own number again. */
const manifest = join(COPY, 'manifest.json'), itself = readFileSync(manifest, 'utf8'), id = await question.run('location.host');
await question.run(async () => { await chrome.storage.local.clear(); await chrome.storage.local.set({ words: true }); });
await list.run(() => chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true }));   // without it the browser switches a folder's extension off when it is loaded again
const becomes = async text => {
  writeFileSync(manifest, text);
  await list.run(id => chrome.developerPrivate.reload(id), id);
  await sleep(800);
  return (await targets()).filter(target => target.url === `chrome-extension://${id}/welcome.html`);
};
same('after any other change of version no page opens', (await becomes(itself.replace(/"version": "[^"]+"/, '"version": "2.0"'))).length, 0);
const again = await becomes(itself);
same('after the update from 2.0 the question comes once more', again.length, 1);
const asks = await attach(again[0]);
same('it says what holds until the answer', await asks.run(() => [document.getElementById('state').textContent, ...[...document.querySelectorAll('button')].map(button => button.getAttribute('aria-pressed'))]), [texts.en.welcomeIsOnlyClaude.message, 'false', 'false']);
same('and until then the earlier yes keeps claude.ai coloured', await marksOf(await open('https://claude.ai/chat/3'), '#reply', 'number 200 | number 1000'), 'number 200 | number 1000');
await asks.show();
await asks.run(() => document.getElementById('no').click());
await sleep(300);
same('the new answer holds for all', await asks.run(() => chrome.storage.local.get()), { chats: false, words: false });

console.log(bad ? `${bad} of ${bad + good} tests failed` : `all ${good} tests passed`);
await end(bad ? 1 : 0);
