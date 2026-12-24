/*
 * berkeDark 2.1.0: where the numbers, dates, paths and commands are
 *
 * A stylesheet cannot tell a number from a word. This script finds such places in the replies on claude.ai and in the
 * rows of its tools, and in the replies on ChatGPT, Gemini, Grok, Qwen, DeepSeek and Kimi, by the rules of berkeDark's
 * terminal version and some more for Japanese and Russian, and names them to the browser (CSS Custom Highlight API). It
 * knows no colours of its own: they are in section 12 of berkedark.css and in section 9 of chats.css, under the same names.
 *
 * It starts only after you have said yes on the page that opens when berkeDark is installed (welcome.html), and it
 * stops at once when you take that back there. It reads those places only. The page's elements, texts and events stay as
 * they are; the input and your own messages are not read; nothing of what it reads is kept or sent anywhere.
 */
(() => {
  'use strict';
  if (!globalThis.Highlight || !CSS.highlights) return;

  /* ---------------------------------------------------------------- where it looks */

  /* What each site calls its replies and the code in them. On claude.ai the script reads all code and the rows of the tools
     too. The other sites tell the words of code apart themselves, and berkeDark's stylesheets colour them; there only
     commands are read, and "box" is what holds the code together with the name of its language. */
  const SITES = {
    'claude.ai': {
      reply: '[data-cds="AssistantMessage"] :is([data-cds="Prose"], .standard-markdown, .progressive-markdown)',
      row: '[data-cds="TurnStatus"] :is(.cds-row-label, [data-cds-row-subject])',
      code: '[data-cds="AssistantMessage"] :is(diffs-container, pre)',
      never: '[data-cds="UserMessage"], [data-cds="ChatComposer"]',
      answer: 'words',
    },
    'chatgpt.com': {
      reply: '[data-markdown-text-style="assistant-message"], [data-assistant-markdown-root]',
      code: '[data-code-block-source], [data-assistant-markdown-root] pre', box: '[data-code-block], [data-assistant-markdown-root] div:has(> pre)',
      never: '[data-user-message-bubble]',
    },
    'gemini.google.com': {
      reply: '.markdown-main-panel, [data-model-response-turn-id], [data-testid="side-panel-deep-research-content"]',
      code: ':is(.code-block, [data-testid="code-block"]) pre', box: '.code-block, [data-testid="code-block"]',
      never: '.user-query-bubble-with-background, [data-testid="user-prompt-bubble"]',
    },
    'grok.com': { reply: '[data-response-markdown]', code: '[data-code-card] pre', box: '[data-code-card]', never: '[data-testid="user-message"]' },
    'chat.qwen.ai': { reply: '.qwen-markdown', code: '.qwen-markdown-code :is(code, .view-lines)', box: '.qwen-markdown-code', never: '.chat-user-message' },
    'chat.deepseek.com': { reply: '.ds-markdown', code: '.md-code-block pre', box: '.md-code-block', never: '.ds-collapsible-text' },
    'www.kimi.com': {   // the last one named here holds its thoughts and what its tools found
      reply: '.segment-assistant .markdown-container > .markdown', code: '.segment-assistant .segment-code pre', box: '.segment-code',
      never: '.user-content, .toolcall-container',
    },
  };
  SITES['www.kimi.ai'] = SITES['www.kimi.com'];   // one service, two addresses
  const SITE = SITES[location.hostname];
  if (!SITE) return;

  const { reply: REPLY, row: ROW = ':not(*)', code: CODE, answer: ANSWER = 'chats' } = SITE;   // :not(*) is nothing
  const PLACE = `${REPLY}, ${ROW}, ${CODE}`;
  const NEVER = `${SITE.never}, [contenteditable]`;
  const BLOCK = 'p, li, td, dt, dd, .qwen-markdown-paragraph, .paragraph';   // the last two: Qwen, Kimi
  const INLINE_CODE = 'code, [data-markdown-copy="inline-code"]';
  /* the last four: the sources that Gemini, Qwen, DeepSeek and Kimi name in the text, often by a number */
  const APART = `${INLINE_CODE}, a, em, i, del, s, button, svg, .katex, [data-hide-from-message-actions], .qwen-markdown-citation, .ds-markdown-cite, .pua-ref-cite-tag`;
  const LINE = '[data-line], [data-code-line-group], .view-line';

  /* ---------------------------------------------------------------- the rules: words */

  /* a number, range, percentage, date or time, with at most a bracket or a quote before it and a suffix or punctuation
     after it. In Russian the ending of its case may stand there: 5-й, 90-х, 2026-го. */
  const NUMBER = /^[(["'“‘«„]?(%?(?:(\d{4}-\d\d-\d\d|\d{1,2}:\d\d(?::\d\d)?)(?!\d)|\d+(?:[.,]\d+)*(?:[-–]\d+(?:[.,]\d+)*)?%?))(?:['’]\p{L}+|[-\u2011][аеёиоуы]?(?:[йяеюмх]|го|му|ми|ти|мя))?[,.;:)\]?!…"'“”’»]*$/u;
  const LIST_NUMBER = /^\d+\.$/;
  const CYRILLIC = /[а-яё]/i, RUSSIAN_DATE = /^[0-3]?\d\.[01]?\d\.\d{4}(?![\d.])/;
  /* what steps aside for a number, but only in Russian and Japanese texts: a symbol before it, as in −5 °C, $12 500 and №7
     (not the one that stands for code in readBlock), and the sign between two times, as in 10:00–18:00 */
  const ASIDE = /(?<![^\s(["'“‘«„])(?!\ufffc)[\p{S}–-]+(?=\d)|(?<=:\d\d)[–—-](?=\d{1,2}:\d\d)/gu;
  const ADDRESS = /^(?:https?:\/\/|www\.)\S+$/;
  const PATH_SIGNS = /^[\p{L}\d/._~+@%,=-]+$/u;
  const FILE = new RegExp('[^/]\\.(?:' + ('c h cc cpp hpp py pyi js mjs cjs ts tsx jsx json jsonl md txt sh zsh bash toml yaml yml ini conf cfg lock log ' +
    'csv tsv xml html htm css svg png jpg jpeg gif webp pdf tex bib rs go java kt rb lua sql diff patch gz zip tar bak vsix bin so o a d in out mk cmake ' +
    'nix el vim ipynb docx xlsx pptx odt exe dll bat ps1 php pl swift cs r m jl hs tmp env service desktop ttf otf mp4 mp3 wav ico bmp db sqlite pem crt')
    .replaceAll(' ', '|') + ')$', 'i');

  const NO_PATH = /^(?:(?:console|logger|math|np)\.log|(?:process|import\.meta)\.env|system\.(?:in|out)|(?:self|this)\.[a-z]|[dmyhs]+(?:\/[dmyhs]+)+)$/i;

  /* It starts as a path does, or names a known kind of file, or has two folders. "m/s", "ve/veya", "console.log" and
     "MM/DD/YYYY" are no paths. */
  function isPath(word) {
    if (word.length > 300 || NO_PATH.test(word)) return false;
    const path = word.replace(/:\d[\d:-]*$/, '');
    if (path.length < 2 || !PATH_SIGNS.test(path) || !/\p{L}/u.test(path)) return false;
    return /^(?:~?\/|\.\.?\/)/.test(path) || FILE.test(path) || /\/.*\/|.\/$/.test(path);
  }

  /* ---------------------------------------------------------------- the rules: Japanese */

  /* Japanese and Chinese have no spaces, so a number stands between letters there. Such a text is opened before the rules
     above read it: what parts a number from its neighbours becomes a space, sign for sign, and every place stays where it
     is. A word like GPT-4 or 3D stays in one piece. */
  const JAPANESE = /[\u3041-\u3096\u30a1-\u30fa\u3400-\u4dbf\u4e00-\u9fff]/;   // a letter: hiragana, katakana, kanji
  const PARTING = /[\u3000-\u30ff\u3200-\u9fff\uff01-\uffef℃№※→×]+/g;       // letters and the signs that stand among them

  /* Full-width signs become the usual ones. "，" and "：" do so only within a number or time (１，０００, 10：00). Elsewhere they are
     the comma and the colon of the text, as in 手順3：10分, where a counter follows. */
  const WIDE = /[０-９Ａ-Ｚａ-ｚ％．－／]|(?<=[０-９])，(?=[０-９]{3}(?![０-９]))|(?<=[\d０-９])：(?=[0-5０-５][\d０-９](?![\w０-９.．%％ァ-ヺ分秒時日月年週個个件人名点回次本枚台歳話章倍度種种円元万億千百割位問题題]|か月))/g;

  /* Dates carry their own signs: 2026年12月23日, 1990年代, 12月24〜26日, 午前9時30分. A day alone is one if its weekday or a time
     follows: 23日（水）, 12/29 18:00. How long something takes is a number: 3日, 3年間, 1000年後, 1300年の歴史, 16時間, and with
     "about" before it 約1500年 (in 予約12月25日 the same sign belongs to another word). */
  const YEAR = /(?:(?:令和|平成|昭和|大正|明治)(?:\d{1,2}|元)|[12]\d{3}|\d{1,2}(?=年[\d〜～~–—-]{1,5}月))年(?!間|ぶり|以上|ほど|余|あまり|近く|続[くい]|もの[間長歴]|にわた|に[1一]度|の歴史(?!的)|[前後](?![半後期]))/.source;
  const MONTH = /\d{1,2}月(?!曜)(?:(?:\d{1,2}日?[〜～~–—-])?\d{1,2}[日号])?/.source;
  const HOUR = /(?:午前|午後)?\d{1,2}時(?![間限])(?:\d{1,2}分(?:\d{1,2}秒)?|半)?/.source;
  const DAY = /(?<![\d/])\d{1,2}(?:日|\/\d{1,2})(?= ?(?:[（(][月火水木金土日][）)・、曜祝]|午[前後]|\d{1,2}(?::\d\d|時(?!間))))/.source;
  const DATE = new RegExp(`(?<!\\d|(?<![予契解条])約)(?:\\d{1,4}[〜～~–—-])?(?:${YEAR}(?:[代度]|${MONTH})?|\\d\\d年代|${MONTH}|${HOUR})|${DAY}|(?<![\\w/.])\\d{4}/\\d{1,2}/\\d{1,2}(?![\\w/])`, 'g');

  /* the units that stand directly behind a number there: 90m, 3.5GB */
  const UNIT = new RegExp('(?<![\\w.,%])(\\d[\\d.,]{0,20})(?:' + ('m km cm mm nm μm µm g kg mg t ha L mL ml dL dl ℓ cc s ms μs µs ns h min bit KB kB MB GB TB KiB MiB GiB ' +
    'bps kbps Mbps Gbps Hz kHz MHz GHz rpm V mA mAh W kW MW GW Wh kWh kJ kcal hPa MPa mmHg ppm dB lm lx px pt em rem fps dpi ° °C').replaceAll(' ', '|') + ')(?!\\w)', 'g');

  /* what stands between two words: Japanese signs, with a slash before and punctuation behind them; and the bracket in 25%(50人) */
  const BETWEEN = new RegExp('/?' + PARTING.source + '(?:[:;,.!?)\\]/…—”’]+(?=\\d))?|(?<=[\\d%])\\(', 'g');
  const blank = signs => ' '.repeat(signs.length);

  /* A date or unit that has been dealt with becomes "、", a sign that parts words like any other here. */
  function withSpaces(text, foundDate) {
    const isCell = !JAPANESE.test(text);   // of a Japanese table
    return text
      .replace(WIDE, sign => String.fromCharCode(sign.charCodeAt() - 0xfee0))
      .replace(DATE, (date, at) => { foundDate(at, at + date.length); return '、'.repeat(date.length); })
      /* in an English sentence with a Japanese word in it "90m" stays a word */
      .replace(UNIT, (all, number, at, whole) => isCell || whole.slice(Math.max(0, at - 4), at + all.length + 4).search(PARTING) >= 0 ? number.padEnd(all.length, '、') : all)
      .replace(/(?<=\d)[〜～~—](?=\d)/g, '–')   // a range
      .replace(BETWEEN, blank);
  }

  /* The same for a tool's row. A path in it may hold Japanese letters: it ends where grammar begins, as in 売上2026.xlsxを編集
     and src/で3件. A slash between two words, as in Web/モバイル, is no folder. */
  const GRAMMAR = /^[ぁ-ん](?=[\w./~])|(?<=\.\w+)[ぁ-ん]|(?<=[\w/])[ぁ-ん](?!.*\.\w+$)/, IN_ROW = new RegExp('(?:/(?=[\\u30a1-\\u9fff]))?' + PARTING.source, 'g');
  function withSpacesInRow(text) {
    return text.replace(/(?![\p{L}\p{N}])[\u3000-\u30ff（）]/gu, ' ').replace(/[^\s,()]+/g, word => {
      const [path] = word.split('を', 1)[0].split(GRAMMAR, 1), rest = isPath(path) ? path.length : 0;
      return word.slice(0, rest) + word.slice(rest).replace(IN_ROW, blank);
    });
  }

  /* ---------------------------------------------------------------- the rules: shell commands */

  const SHELL = /\b(?:bash|sh|zsh|fish|shell|console|shellsession)\b/i;
  const DOCUMENT = /<<-?[ \t]*(?:(["'])([^\n]+?)\1|\\?([a-z_][\w.-]*))/i;
  const COMMAND = /\\?\n|("(?:\\[^]|[^"\\])*"?|(?<=\$)'(?:\\[^]|[^'\\])*'?|'[^']*'?)|(?<!\S)(#.*)|<<-|[|&;<>()]+|(?:\\[^\n]|[^\s|&;<>()"'\\])+/g;
  /* A session has "$" or "❯" before its commands. What stands before the sign, as in "(venv) me@computer:~$", is left out. */
  const NAME = /^(?:\([\w.-]+\) )?(?:(?:\w[\w.-]*@[\w.-]+:\S*|\[\w[\w.-]*@[\w.-]+ \S+\])[$#]|\$)(?= )/gm;
  const SESSION = /^(?:[ \t]*(?:#.*)?\n)*[ \t]*[$❯] /, OTHER_LINES = /^(?![ \t]*[$❯] ).+/gm;
  const NAME_FOLLOWS = /^(?:if|then|elif|else|while|until|do|time|exec|sudo|env|nohup|xargs|[!{])$/;

  /* The parts of a command, as [from, to, kind]. The first word is the command's name, and so is the first word of the
     next line or after a sign that joins commands. A document in it (<<END ... END) has no parts. */
  function* commandParts(text) {
    const parts = new RegExp(COMMAND);
    let isName = true, end;
    for (let part; (part = parts.exec(text));) {
      const [word, quote, comment] = part, from = part.index, to = parts.lastIndex;
      if (word === '\\\n') continue;
      if (word === '\n') {
        isName = true;
        const last = end && new RegExp(`^[ \\t]*${end}$`, 'm').exec(text.slice(to));
        if (end) parts.lastIndex = last ? to + last.index + last[0].length : text.length;
        end = '';
      } else if (quote) { isName &&= text[from - 1] === '='; yield [from, to, 'string']; }
      else if (comment) yield [from, to, 'comment'];
      else if (/^[|&;<>()]/.test(word)) {
        if (/^<<(?!<)/.test(word) && !/\(\([^)\n]*$/.test(text.slice(Math.max(0, from - 200), from))) {   // but not $((1 << 4))
          const document = DOCUMENT.exec(text.slice(from, from + 100));
          end = document?.index === 0 && (document[2] || document[3]).replace(/\W/g, '\\$&');
        }
        isName = /(?:[|;(]|(?<![<>])&)$/.test(word);
        yield [from, to, 'operator'];
      } else if (/^[$❯]$/.test(word)) yield [from, to, 'operator'];
      else if (/^-./.test(word)) yield [from, to, 'option'];
      else if (word[0] === '$' || (isName && /^\w+=/.test(word))) { isName &&= word[0] !== '$'; yield [from, to, 'variable']; }
      else if (isName) { isName = NAME_FOLLOWS.test(word); yield [from, to, 'name']; }
      else if (/^\d[\d.,]*$/.test(word)) yield [from, to, 'number'];
      else if (word[0] === '~' || word.includes('/') || isPath(word)) yield [from, to, 'path'];
    }
  }

  /* ---------------------------------------------------------------- the rules: other code */

  /* The site gives every word of code a colour. In its own dark and light theme that colour tells what the word is, and
     the text around it tells the rest. Under another theme the word's text alone must do. */
  const THEME = {
    plain: '#eaecf0 #14181f #d3d7de #2b303b', keyword: '#cc7bf4 #8100c2', function: '#70b8ff #0051c2', string: '#9be963 #008000',
    constant: '#5eeded #008080', parameter: '#f7ab5f #b84f05', type: '#fbad60 #b34a00', comment: '#818898', key: '#f47b85 #b80a18',
  };
  const CONSTANT = /^(?:true|false|none|null|nil|undefined|nan)$/i;
  const KEYWORD = new RegExp('^(?:' + ('and as async await break case catch class const continue def do elif else enum except export extends finally fn for from ' +
    'func function if import in interface is let match new not or pass private public return static struct switch throw try type use var void while with yield')
    .replaceAll(' ', '|') + ')$');

  function meaningOf(token, text) {
    let colour = token?.style.getPropertyValue('--diffs-token-dark') || token?.style.color || '';
    const parts = colour.match(/\d+/g) || [];
    if (colour.includes('rgb') && parts.length > 2) colour = '#' + parts.slice(-3).map(part => (+part).toString(16).padStart(2, '0')).join('');
    return Object.keys(THEME).find(meaning => THEME[meaning].includes(colour.trim().toLowerCase()))
      || (/^["'`]/.test(text) ? 'string' : /^(?:#|\/\/|\/\*|<!--)/.test(text) ? 'comment' : KEYWORD.test(text) ? 'keyword'
        : CONSTANT.test(text) || /^[-+]?\.?\d[\w.]*%?$/.test(text) ? 'constant' : 'plain');
  }
  function codeKind(meaning, text, before) {
    switch (meaning) {
      case 'keyword': return CONSTANT.test(text) ? 'constant-language' : /\w/.test(text) ? 'keyword' : 'text';
      case 'constant': return /^[-+.]*\d/.test(text) ? 'number' : text[0] === '\\' ? 'string-escape' : 'constant-language';
      case 'function':
        if (text[0] === '@' || before.endsWith('@')) return 'decorator';
        if (/\b(?:def|function\*?|func|fn|fun|sub)$/.test(before)) return 'function-definition';
        if (/^\p{Lu}/u.test(text) || /\b(?:class|struct|enum|interface|trait|new)$/.test(before)) return 'class';
        return before.endsWith('.') ? 'text' : 'function-call';
      case 'type': return text[0] === '$' ? 'variable' : 'type';
      case 'key': return /<\/?$/.test(before) ? 'tag' : 'property-key';
      case 'plain': return 'text';
      default: return meaning;
    }
  }

  /* ---------------------------------------------------------------- the marks */

  const highlights = new Map();   // kind -> Highlight
  const marks = new Map();        // piece (a paragraph, a row, a line of code) -> [[kind, range], ...]
  const MOST = 3000;              // marks in one piece; more would hold up every later picture of the page

  /* With the colours of a contrast theme (Windows) the browser would paint every mark like selected text; there they stay
     out of sight. A page that clears the browser's list of highlights gets them back with the next piece. */
  const forced = matchMedia('(forced-colors: active)');
  function show() {
    for (const [kind, highlight] of highlights) {
      if (forced.matches) CSS.highlights.delete('bd-' + kind);
      else if (CSS.highlights.get('bd-' + kind) !== highlight) CSS.highlights.set('bd-' + kind, highlight);
    }
  }
  forced.addEventListener('change', show);

  /* Marks from..to of a text that lies in one or more text nodes. */
  function mark(piece, kind, nodes, from, to) {
    if (marks.get(piece).length > MOST) return;
    if (!highlights.has(kind)) {
      highlights.set(kind, new Highlight());
      highlights.get(kind).priority = kind === 'code-text' ? -1 : 0;   // the rest of a line; what is found in it lies above
      show();
    }
    let first = 0;
    for (let last = nodes.length; first < last;) {
      const middle = (first + last) >> 1;
      if (nodes[middle].start + nodes[middle].node.length <= from) first = middle + 1; else last = middle;
    }
    for (; nodes[first]?.start < to; first++) {
      const { node, start } = nodes[first];
      const range = new StaticRange({ startContainer: node, startOffset: Math.max(0, from - start), endContainer: node, endOffset: Math.min(node.length, to - start) });
      highlights.get(kind).add(range);
      marks.get(piece).push([kind, range]);
    }
  }
  function unmark(piece) {
    for (const [kind, range] of marks.get(piece) || []) highlights.get(kind).delete(range);
    marks.delete(piece);
  }

  /* ---------------------------------------------------------------- reading a piece */

  function textNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], hasClones = root.querySelector('[data-cds-shimmer-clone]');
    let text = '';
    for (let node; (node = walker.nextNode());) {
      if (hasClones && node.parentElement.closest('[data-cds-shimmer-clone]')) continue;
      nodes.push({ node, start: text.length });
      text += node.data;
    }
    return [nodes, text];
  }

  /* A paragraph, list item or table cell: its own text, without the blocks inside it. Code, links and slanted words have
     their colour from the stylesheet; here each counts as one unknown sign. */
  function readBlock(block) {
    const nodes = [], codes = [], links = [];
    let text = '', bold = '', isStart = true, isAllBold = true;
    (function walk(parent, isBold) {
      for (let node = parent.firstChild; node; node = node.nextSibling) {
        if (node.nodeType === 3) {
          nodes.push({ node, start: text.length });
          text += node.data;
          if (!node.data.trim()) continue;
          if (!isBold) isStart = isAllBold = false;
          else if (isStart) bold = text;
        } else if (node.nodeType === 1) {
          if (node.matches('br, ul, ol, table, pre, blockquote, [contenteditable], ' + BLOCK)) text += '\n';
          else if (node.matches(APART)) {
            if (node.localName === 'a') links.push(node);
            codes.push(...(node.matches(INLINE_CODE) ? [node] : node.querySelectorAll(INLINE_CODE)));
            text += '\ufffc';
            isStart = isAllBold = false;
          } else walk(node, isBold || node.matches('strong, b'));
        }
      }
    })(block, false);

    for (const [elements, kind, test] of [[codes, 'prose-path', isPath], [links, 'prose-link-bare', words => ADDRESS.test(words)]]) {
      for (const element of elements) {
        const [own, words] = textNodes(element);
        if (test(words)) mark(block, kind, own, 0, words.length);
      }
    }

    /* a cell may hold no letter, as "¥980" or "9:05–10:40": the first row of its table tells the language (on Kimi the heads
       are a table of their own, and both together are a box with that role) */
    const around = text + ((block.closest('[role="table"]') ?? block.closest('table'))?.querySelector('tr')?.textContent ?? '');
    const isJapanese = JAPANESE.test(around), isRussian = CYRILLIC.test(around);

    /* bold words with a colon at the start are a label; a line that is bold from end to end is a heading */
    if (bold && isJapanese && /[:：]/.test(text[bold.length])) bold += text[bold.length];   // **期間**：3日, because Markdown does not close **期間：**3日
    const isItem = block.matches('li, li > *'), sign = bold.trimEnd().at(-1);
    let from = 0;
    if ((sign === ':' || (sign === '：' && isJapanese)) && (isItem || !isAllBold)) mark(block, 'prose-label', nodes, 0, from = bold.length);
    else if (bold && isAllBold && !isItem && block.matches('p, .qwen-markdown-paragraph, .paragraph')) return mark(block, 'prose-heading-line', nodes, 0, text.length);

    if (!/[\d０-９]/.test(text)) return;   // most paragraphs hold no digit at all
    /* Japanese letters come from another font. A very long text with a mark at every change of the font would be slow to paint. */
    if (isJapanese && text.length < 5000) text = withSpaces(' '.repeat(from) + text.slice(from), (at, end) => mark(block, 'prose-date', nodes, at, end));
    if (isJapanese || isRussian) text = text.replace(ASIDE, blank);
    for (const { 0: word, index } of text.matchAll(/[^\s\u00a0\ufffc]+/g)) {
      const number = index >= from && word.length <= 48 && NUMBER.exec(word);
      if (!number || (index === 0 && LIST_NUMBER.test(word))) continue;
      const start = index + word.indexOf(number[1]);
      let end = start + number[1].length;
      if (isRussian && /^\s%/.test(text.slice(end, end + 2))) end += 2;   // 3,5 %: a space belongs there
      mark(block, number[2] || (isRussian && RUSSIAN_DATE.test(number[1])) ? 'prose-date' : 'prose-number', nodes, start, end);
    }
  }

  /* A tool's row: "Ran 13 commands, read a.py". Its numbers stand out, a file is a path. */
  function readRow(row) {
    const [nodes, text] = textNodes(row);
    if (row.matches('[data-cds-row-subject]')) { if (isPath(text.trim())) mark(row, 'prose-path', nodes, 0, text.length); return; }
    for (const { 0: word, index } of (text.length < 1000 && JAPANESE.test(text) ? withSpacesInRow(text) : text).matchAll(/[^\s,()]+/g)) {
      if (/^\d+$/.test(word)) mark(row, 'count', nodes, index, index + word.length);
      else if (isPath(word)) mark(row, 'prose-path', nodes, index, index + word.length);
    }
  }

  /* A command, or code without lines of its own, is one piece. Of a very high one only the text close to the screen is
     marked, and anew when the page has moved. This finds where that text begins and ends. */
  const high = new Map();         // such pieces -> where their top was when they were read, and the height of the window
  function nearPart(piece, nodes, length) {
    high.delete(piece);
    if (length < 3000) return [0, length];
    const { top, height } = piece.getBoundingClientRect();
    if (height < 3000) return [0, length];
    high.set(piece, [top, innerHeight]);
    const sign = new Range();
    const topOf = (node, at) => {
      sign.setStart(node, at);
      sign.setEnd(node, Math.min(node.length, at + 1));
      const box = sign.getBoundingClientRect();
      return box.height ? box.top : null;   // the end of a line has no height
    };
    const find = y => {
      let first = 0, last = nodes.length - 1;
      while (first < last) {
        const middle = (first + last + 1) >> 1;
        let at = middle, top;
        while ((top = topOf(nodes[at].node, 0)) === null && at > first) at--;
        if ((top ?? -Infinity) < y) first = middle; else last = at === middle ? middle - 1 : Math.max(first, at - 1);
      }
      const { node, start } = nodes[first];
      let from = 0, to = node.length;
      while (to - from > 80) {
        const middle = (from + to) >> 1;
        if ((topOf(node, middle) ?? -Infinity) < y) from = middle; else to = middle;
      }
      return start + from;
    };
    return [find(-600), find(innerHeight + 600) + 80];
  }
  function moved() {
    plan([...high].filter(([piece, [top, height]]) => innerHeight - height > 300 || Math.abs(piece.getBoundingClientRect().top - top) > 300).map(([piece]) => piece));
  }

  /* The editor that shows code on Qwen puts its lines at their places by "top", in any order. */
  const linesOf = view => [...(view.shadowRoot || view).querySelectorAll(LINE)].sort((a, b) => (parseFloat(a.style.top) || 0) - (parseFloat(b.style.top) || 0));

  /* A view of code holds a command if the site puts "$" before it or names a shell as its language. A document that is
     handed to the command stands in a view of its own. */
  function isShell(view) {
    if (SITE.box) {   // the first words in the box, if they stand before the code
      const texts = document.createTreeWalker(view.closest(SITE.box) ?? view, NodeFilter.SHOW_TEXT);
      let name;
      do name = texts.nextNode(); while (name && !name.data.trim());
      return !!name && !view.contains(name) && SHELL.test(name.data);
    }
    const card = view.closest('.epitaxy-code-card');
    if (!card) return SHELL.test(view.closest('[role="group"][aria-label]')?.getAttribute('aria-label'));
    if (card.querySelector('.select-none')?.textContent.trim() !== '$') return false;
    const views = [...card.querySelectorAll('diffs-container')], before = views[views.indexOf(view) - 1];
    return !before || !DOCUMENT.test(linesOf(before).at(-1)?.textContent);
  }

  function readCommand(view) {
    const lines = linesOf(view), nodes = [];
    let text = '';
    for (const line of lines.length ? lines : [view]) {
      const [own, words] = textNodes(line);
      for (const { node, start } of own) nodes.push({ node, start: text.length + start });
      text += words.endsWith('\n') ? words : words + '\n';
    }
    const [begin, end] = nearPart(view, nodes, text.length);
    mark(view, 'code-text', nodes, begin, end);
    text = text.replace(NAME, name => ' '.repeat(name.length - 1) + '$');
    /* in a session the other lines are what the commands printed, unless the line before them ends with "\" */
    if (SESSION.test(text)) text = text.replace(OTHER_LINES, (line, at) => text[at - 2] === '\\' ? line : ' '.repeat(line.length));
    for (const [from, to, kind] of commandParts(text)) {
      if (from > end) break;
      if (to > begin) mark(view, 'command-' + kind, nodes, from, to);
    }
  }

  function readCodeLine(line) {
    const [nodes, text] = textNodes(line), words = line.querySelector('code') || line;
    /* the coloured word that a text belongs to; a coloured element around all of the code is none */
    const tokenOf = node => { const token = node.parentElement.closest('span[style]'); return token !== words && words.contains(token) ? token : null; };
    const [begin, end] = nearPart(line, nodes, text.length);
    for (let i = Math.max(0, nodes.findIndex(({ node, start }) => start + node.length > begin)); i < nodes.length && nodes[i].start < end;) {
      const token = tokenOf(nodes[i].node), from = nodes[i].start;
      do i++; while (i < nodes.length && token?.contains(nodes[i].node));
      const to = nodes[i]?.start ?? text.length, part = text.slice(from, to), word = part.trim();
      if (!word) continue;
      const kind = codeKind(meaningOf(token, word), word, text.slice(Math.max(0, from - 20), from).trimEnd());
      mark(line, 'code-' + kind, nodes, from, to);
      if (kind !== 'text' || (nodes.length === 1 && /\p{L}/u.test(part))) continue;   // a line of words only is plain text
      for (const { 0: signs, index } of part.matchAll(/[()[\]{},.;:]+/g)) mark(line, 'code-punctuation', nodes, from + index, from + index + signs.length);
    }
  }

  function read(piece) {
    unmark(piece);
    if (!piece.isConnected || piece.closest(NEVER)) return;   // some replies hold a field in which you can write
    marks.set(piece, []);
    if (piece.matches(LINE)) readCodeLine(piece);
    else if (piece.matches(CODE)) { if (isShell(piece)) readCommand(piece); else if (!SITE.box && !linesOf(piece).length) readCodeLine(piece); }
    else if (piece.matches(ROW)) readRow(piece);
    else if (!piece.closest('blockquote, pre, th')) readBlock(piece);
  }

  /* ---------------------------------------------------------------- when it looks */

  let known = new WeakSet();
  const near = new Set();         // places on the screen or close to it
  const waiting = new Set();      // their pieces with new text
  let watched = new WeakSet(), close = new WeakSet();   // their pieces, and those of them that are close to the screen
  const MARGIN = { rootMargin: '600px', scrollMargin: '600px' };
  const WHAT = { childList: true, characterData: true, subtree: true };
  let isPlanned = false;

  /* New text on the screen gets its colours in the same frame, within four milliseconds; the rest waits for idle time. */
  function work(milliseconds) {
    show();
    const end = performance.now() + milliseconds;
    for (const piece of waiting) {
      waiting.delete(piece);
      try { read(piece); } catch { unmark(piece); }
      if (performance.now() > end) break;
    }
    isPlanned = waiting.size > 0;
    if (isPlanned) requestIdleCallback(idle => work(Math.max(1, idle.timeRemaining() - 2)), { timeout: 300 });
  }
  function plan(pieces) {
    if (!chrome.runtime?.id) return turn(false);   // berkeDark was updated or removed: this old copy would not hear a no any more
    for (const piece of pieces) waiting.add(piece);
    if (isPlanned || !waiting.size) return;
    isPlanned = true;
    requestAnimationFrame(() => work(4));
  }

  /* The pieces of a place are the paragraphs of a reply or the lines of code; a row or a command is one piece. */
  const partOf = place => place.matches(REPLY) ? BLOCK : place.matches(CODE) && !SITE.box && !isShell(place) ? LINE : null;
  function piecesOf(place) {
    const part = partOf(place), parts = part ? [...(place.shadowRoot || place).querySelectorAll(part)] : [];
    return part === BLOCK || parts.length ? parts : [place];
  }

  /* In every frame in which anything on the page changes, the browser goes over all marks again. So of a long place only
     the pieces close to the screen carry them. */
  const strip = new IntersectionObserver(entries => {
    if (!isOn) return;
    for (const { target: piece, isIntersecting } of entries) {
      if (isIntersecting || getComputedStyle(piece).display === 'contents') { close.add(piece); plan([piece]); } else { close.delete(piece); drop(piece); }   // "contents" has no place of its own
    }
  }, MARGIN);
  function watch(pieces) { for (const piece of pieces) if (!watched.has(piece)) { watched.add(piece); strip.observe(piece); } }
  function drop(piece) { high.delete(piece); waiting.delete(piece); unmark(piece); }
  function forget(piece) { strip.unobserve(piece); watched.delete(piece); close.delete(piece); drop(piece); }

  const screen = new IntersectionObserver(entries => {
    if (!isOn) return;
    for (const { target: place, isIntersecting } of entries) {
      if (isIntersecting === near.has(place)) continue;
      if (isIntersecting) {
        near.add(place);
        if (place.localName === 'diffs-container') openView(place); else watch(piecesOf(place));
      } else {
        near.delete(place);
        for (const piece of [place, ...piecesOf(place)]) forget(piece);
      }
    }
  }, MARGIN);

  /* The site may fill a view of code a little later than it shows it. */
  function openView(view, tries = 40) {
    if (!near.has(view)) return;
    if (view.shadowRoot) { changes.observe(view.shadowRoot, WHAT); watch(piecesOf(view)); }
    else if (tries && view.isConnected) setTimeout(openView, 250, view, tries - 1);
  }

  function meet(place) {
    if (known.has(place) || place.closest(NEVER) || (place.matches(REPLY) && place.parentElement?.closest(REPLY))) return;   // no parent: it came and went at once
    known.add(place);
    screen.observe(place);
  }
  function placeOf(element) {
    let place = element?.closest(PLACE);
    while (place && !near.has(place)) place = place.parentElement?.closest(PLACE);
    return place;
  }

  const changes = new MutationObserver(records => {
    const pieces = new Set();
    let hasLost = false;
    for (const { target, addedNodes, removedNodes } of records) {
      hasLost ||= removedNodes.length > 0;
      const root = target.getRootNode(), element = target.nodeType === 1 ? target : target.parentElement;
      const place = placeOf(root instanceof ShadowRoot ? root.host : element), part = place && partOf(place);
      const piece = part && element?.closest(part);
      if (piece && (part === LINE || place.contains(piece))) pieces.add(piece);
      else if (place && part !== BLOCK) pieces.add(place);
      for (const node of addedNodes) {
        if (node.nodeType !== 1 || !node.isConnected) continue;   // Kimi measures its tables with a copy that comes and goes at once
        for (const found of [node, ...node.querySelectorAll(PLACE)]) if (found.matches(PLACE)) meet(found);
        if (part) for (const found of [node, ...node.querySelectorAll(part)]) if (found.matches(part)) pieces.add(found);
      }
    }
    const fresh = [...pieces].filter(piece => close.has(piece) || (pieces.size < 50 && !watched.has(piece)));   // a few new ones get their colours at once
    watch(pieces);
    plan(fresh);
    if (!hasLost) return;
    for (const piece of [...marks.keys(), ...waiting]) if (!piece.isConnected) forget(piece);
    for (const place of near) if (!place.isConnected) { near.delete(place); known.delete(place); screen.unobserve(place); }
  });

  /* ---------------------------------------------------------------- on and off */

  let isOn = false;
  function turn(on) {
    if (on === isOn) return;
    isOn = on;
    if (on) {
      changes.observe(document, WHAT);
      for (const event of ['scroll', 'resize']) addEventListener(event, moved, { capture: true, passive: true });
      document.querySelectorAll(PLACE).forEach(meet);
    } else {
      for (const event of ['scroll', 'resize']) removeEventListener(event, moved, { capture: true });
      changes.disconnect();
      screen.disconnect();
      strip.disconnect();
      for (const piece of [...marks.keys()]) unmark(piece);
      near.clear();
      waiting.clear();
      high.clear();
      known = new WeakSet();
      watched = new WeakSet();
      close = new WeakSet();
    }
  }

  /* your answer on welcome.html: "words" is the one about claude.ai, "chats" the one about all seven sites */
  chrome.storage.local.get(ANSWER, answers => turn(answers[ANSWER] === true));
  chrome.storage.onChanged.addListener((changed, area) => { if (area === 'local' && changed[ANSWER]) turn(changed[ANSWER].newValue === true); });
})();
