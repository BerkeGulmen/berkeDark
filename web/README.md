# berkeDark on claude.ai

An extension for Chrome and the browsers built on it. It makes the web chat look like Claude Code in a berkeDark terminal: a stylesheet gives the look, and a small script finds the words that get a colour of their own.

## Install

**In Microsoft Edge**, open [berkeDark in Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/berkedark/fhohhilggaknmgdpmkbofbolhjkahlaj), click **Get** and then **Add extension**.

**In Chrome**, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose this folder.

It needs Chrome or Edge 125 or later.

A page with one question opens: whether numbers, dates, file paths and code may have their own colours too. Everything else is in place already. To change your answer later, click the berkeDark icon in the browser's toolbar. To uninstall berkeDark, remove it in `chrome://extensions` (in Edge, `edge://extensions`); nothing is left behind.

## What changes

| Where | What you see |
|---|---|
| The page | One flat navy background, one monospaced font of 15 to 18 pixels (it follows the width of the window), thin blue lines in place of boxes |
| Your message | Turquoise italic on the wine-red band, behind a white `▶` |
| The input | Two lines with a white `❯` between them; what you type is spring green italic, the cursor is orange |
| A reply | A turquoise `●` in the first column and cream words; headings by level, lists, tasks, links, quotes, tables and inline code in berkeDark's `prose` colours; one empty line between blocks |
| Tools at work | One quiet row for each step, a moving mark while it runs |
| Edits | berkeDark's `diff` colours: calm backgrounds under added and removed rows |
| With your yes | Numbers in magenta, dates and times in orchid, labels in pink; file paths in gold where they are written as code, in commands and in tool rows; the parts of a command line and the words of code in berkeDark's `command` and `code` colours |

The site may be set to Dark or to Light; berkeDark looks the same. Printing stays as the site made it. No other website is touched.

## What it reads

The stylesheet (`berkedark.css`) only gives the look. It takes no text from the page and loads nothing but berkeDark's own font.

The script (`berkedark.js`) is loaded with the page but reads nothing until you have said yes. Then, while a reply, its code or a tool's row is on the screen or near it, the script reads that text and marks where the numbers, dates, labels, paths, addresses, commands and words of code are, in a tool's row only the numbers and paths (CSS Custom Highlight API); the stylesheet colours the marks. The page itself is not changed. The input box and your own messages are left out, and other websites, cookies and the network are not touched. Nothing that is read is saved or sent. The one thing saved is your yes or no, in the extension's own storage in this browser; that is what the permission `storage` is for. `PRIVACY.md` is the full statement.

## Colours and font

Every colour comes from `pool/pool.json`, under the name of its class: `prose.number` is `--bd-prose-number` in the stylesheet, and `@{prose.number}` in the template `pool/targets/web/berkedark.css`. Change the pool or the template, then run `python3 pool/tools/generate.py`; the stylesheet itself is never edited by hand.

The font is JetBrains Mono, cut down so that it travels with the extension and nothing has to be installed: 1,616 characters in four faces, without the icons of Nerd Fonts. `tools/make-fonts.mjs` makes the files; they stay under the SIL Open Font License (`fonts/OFL.txt`).

## Tests and package

    node web/tests/run_tests.mjs
    python3 web/tools/package.py

The tests need Node 22 or later, openssl and Chromium. A separate Chromium without a window loads this folder; a small server on the same computer plays claude.ai with a made-up conversation. Nothing is installed and nothing is sent. The second line packs the extension as one ZIP, the form in which the Chrome Web Store and Microsoft Edge Add-ons take it; `berkeDark-web-2.0.zip` in this folder is that package.

## Limits

- The script and the stylesheet find things by the names the site gives its parts. Where a later version of the site changes them, that part keeps the site's own look until berkeDark follows it.
- Numbers in your own messages stay turquoise, because the script leaves those messages out.
- Words of code are told apart by the colours of the site's own Dark and Light code themes. Under another code theme fewer kinds are recognised.
- Tested with Chromium 159 on Linux. Other systems and other browsers built on Chromium have not been tried.

berkeDark is an independent project. It is not made, endorsed or supported by Anthropic; Claude is a trademark of Anthropic, PBC. The licences are those of the whole repository (`LICENSE`), except for the font, as said above.
