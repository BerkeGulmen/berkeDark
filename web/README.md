# berkeDark on AI chats and GitHub

An extension for Chrome, Microsoft Edge, other browsers built on Chromium, and Firefox. It makes the web chats of claude.ai, ChatGPT, Gemini, Grok, Qwen, DeepSeek and Kimi look like Claude Code in a berkeDark terminal, and it gives GitHub the same colours and the same type. Stylesheets give the look; in the chats a small script finds the words that get a colour of their own.

## Install

**In Microsoft Edge**, open [berkeDark in Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/berkedark/fhohhilggaknmgdpmkbofbolhjkahlaj), click **Get** and then **Add extension**.

**In Firefox**, open [berkeDark in Firefox Add-ons](https://addons.mozilla.org/firefox/addon/berkedark/) and click **Add to Firefox**.

**In Chrome**, open [berkeDark in the Chrome Web Store](https://chromewebstore.google.com/detail/berkedark/mgolanllhgkjpbpoolgfihoigcdggbcd) and click **Add to Chrome**. The store also has the berkeDark theme for the browser's frame; this link leads to the extension.

To load it from this repository instead, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose this folder.

It needs Chrome or Edge 125 or later, or Firefox 144 or later on a computer.

A page with one question opens: whether numbers, dates, file paths and commands in the replies may have their own colours too. The look is there already. To change your answer later, click the berkeDark icon in the browser's toolbar. To uninstall berkeDark, remove it in `chrome://extensions` (in Edge `edge://extensions`, in Firefox `about:addons`); its saved answer goes with it.

**If you had version 2.0** (Chrome or Edge), which knew only claude.ai: after the update the browser switches berkeDark off until you agree that it may work on the new sites too. Then the page with the question opens once more, because the answer now holds for all seven chats. Until you answer, claude.ai stays as you chose, and nothing is read on the other six. After any update, reload the chats that are open: until then the numbers and paths in them have no colour of their own. In Firefox that is not needed.

## Where it works

| Site | The look | Colours for numbers, dates, paths and commands, with your yes |
|---|---|---|
| claude.ai | Chats and Code sessions | In the replies and all code in them; numbers and paths in the tools' status lines |
| chatgpt.com, gemini.google.com, grok.com, chat.qwen.ai, chat.deepseek.com, www.kimi.com, www.kimi.ai | Chats, start pages, menus and shared chats | In the replies; in a code block, only if its label names a shell such as Bash |
| github.com, gist.github.com | Code, changes, issues, pull requests, README pages and lists | None: here the stylesheet does everything, and nothing is read |

No other website is touched.

## What changes

In the chats:

| Where | What you see |
|---|---|
| The page | One flat navy background, one monospaced font of 15 to 18 pixels (it follows the width of the window), thin blue lines in place of boxes |
| Your message | Turquoise italic on the wine-red band, behind a white `▶` |
| The input | Two lines with a white `❯` between them; what you type is spring green italic, the cursor is orange |
| A reply | A turquoise `●` in the first column and cream words; headings by level, lists, tasks, links, quotes, tables and inline code in berkeDark's `prose` colours; one empty line between blocks |
| Program code | The words of code in berkeDark's `code` colours, as in the editor; on claude.ai after your yes |
| Tools at work, on claude.ai | One quiet row for each step, a moving mark while it runs |
| Edits, on claude.ai | berkeDark's `diff` colours: calm backgrounds under added and removed rows |
| With your yes | Numbers in magenta, dates and times in orchid, labels in pink; file paths in gold, web addresses in turquoise; the parts of a command line in berkeDark's `command` colours |

On GitHub:

| Where | What you see |
|---|---|
| The page | The same navy background and the same font, thin blue lines, sky-blue titles |
| Code and changes | The colours berkeDark has in VS Code; calm green and red backgrounds under added and removed lines, or blue and orange ones if you have chosen GitHub's theme for protanopia and deuteranopia |
| Text (README, issues, comments) | Headings, lists, tasks, tables, quotes, alerts and inline code as in the replies of a chat |
| Lists and details | Folders, files, commits, branches, people, dates, numbers and topics each have a colour of their own |
| States | Open, merged, closed and draft, passed and failed keep colours that tell them apart |

A site may be set to Dark or to Light; berkeDark looks the same. Printed pages keep the site's own look.

## What it reads

The stylesheets (`berkedark.css` for claude.ai; `chats.css` and one small file for each of the other chats; `github.css`) only give the look. They take no text from the page and load nothing but berkeDark's own font, which is in the package.

The script (`berkedark.js`) is loaded with the pages of the seven chats, not with GitHub's. Until you have said yes it only looks up your saved answer. Then it reads the replies that are on the screen or near it, and marks where the numbers, dates, labels, paths, addresses and commands are. On claude.ai it also reads all code in the replies, and the tools' status lines, in which it marks numbers and paths. On the other six it reads the language label of a code block, and the code only if the label names a shell such as Bash. The marks are ranges of the CSS Custom Highlight API: the stylesheet colours them, and the page itself is not changed.

The input box, your own messages, your account and your history are left out, and other websites, cookies and the network are not touched. Nothing that is read is saved or sent. What is saved is your yes or no, as two values, one for claude.ai and one for all seven chats, in the extension's own storage in this browser; that is what the permission `storage` is for. `PRIVACY.md` is the full statement.

## Colours and font

Every colour comes from `pool/pool.json`, under the name of its class: `prose.number` is `--bd-prose-number` in the stylesheets, and `@{prose.number}` in their templates in `pool/targets/web`. Change the pool or a template, then run `python3 pool/tools/generate.py`; the stylesheets themselves are never edited by hand.

The font is JetBrains Mono, cut down so that it travels with the extension and nothing has to be installed: 1,616 characters in four faces, without the icons of Nerd Fonts. `tools/make-fonts.mjs` makes the files; they stay under the SIL Open Font License (`fonts/OFL.txt`). Latin, Greek and Cyrillic letters are in it. Japanese, Chinese and Korean ones come from a font of your computer. When the page is in one of these languages, they stay upright where the others are italic.

## Firefox

The same files make both packages; `tools/package.py` writes the one for Firefox from the other and says why each thing differs:

- Chromium reads an extension's stylesheet before those of the page, Firefox after them. The rules that are to give way to the site, and those for the marks, are therefore user stylesheets there (`"css_origin": "user"`, supported since Firefox 144).
- The cursor in the input is a thin orange line there instead of a block, because Firefox does not know `caret-shape`, and the hint in an empty input begins at the first column.
- Its scrollbars are coloured by the one property Firefox has for them.

Otherwise it looks the same; the pages of both browsers were laid side by side.

## Languages

The question and the extension's own texts are in English, Turkish, Japanese and Russian; the browser's language decides. In replies the script knows the dates, numbers and units of these four languages, and Japanese text, which has no spaces between words, is read character by character.

## Tests and package

    node web/tests/run_tests.mjs
    node web/tests/chats_tests.mjs
    node web/tests/github_tests.mjs
    python3 web/tools/package.py

The tests need Node 22 or later, OpenSSL and Chromium. They start a Chromium of their own, without a window, and a small server on the same computer that stands in for the sites with made-up pages. Your own browser is not touched, and nothing goes to the internet.

The same three programs run in Firefox. `web/tests/firefox.mjs` stands between them and a Firefox of its own, into which it loads the package exactly as Firefox gets it; it needs Python 3.9 or later. Put this in front of any of the three:

    chmod +x web/tests/firefox.mjs
    FIREFOX=/path/to/firefox CHROMIUM=web/tests/firefox.mjs node web/tests/run_tests.mjs

`package.py` writes three packages into the current folder, or into the one you name: the extension for the Chrome Web Store and Microsoft Edge Add-ons (`berkeDark-web-2.1.0.zip` in this folder is that package), the extension for Firefox Add-ons, and the theme for Firefox's own window from the folder `firefox`. `package.py --source FILE.zip` packs the source the way Mozilla's reviewers ask for it, with `web/store/BUILD.md` at the top.

## Limits

- The script and the stylesheets find things by the names a site gives its parts. Where a later version of the site changes them, a part may have the site's own look or a wrong colour until berkeDark follows.
- GitHub was looked at with and without signing in. ChatGPT and Gemini were looked at without an account, and after signing in only on their start pages; Grok, Qwen, DeepSeek and Kimi only without an account. On all six, replies were looked at in shared chats, which are finished; a reply that is still being written was tried only on the test pages, and so were Kimi's tables and task lists.
- Numbers in your own messages stay turquoise, because the script leaves those messages out.
- GitHub's pages about itself (its start page before you sign in, features, prices) keep GitHub's look, and so do notebooks, PDFs, maps and 3D models, which it shows in frames of their own. Kimi's pages about itself (help, features, blog and the like) and its design tool are left out: they keep Kimi's look, and nothing is read there. In GitHub's light themes some README pictures that come in two versions stay in the light one; with GitHub set to Dark this does not happen.
- On claude.ai, words of code are told apart by the colours of the site's own Dark and Light code themes. Under another code theme fewer kinds are recognised.
- Tested with Chromium 159 and Firefox 162 on Linux. In Firefox the test pages were looked at beside those in Chromium; of the real sites one shared chat each on claude.ai, ChatGPT, Gemini, Grok, Qwen and Kimi, and pages of a public repository, all without an account. DeepSeek was seen there only on its test page. Other systems, older versions of Firefox and other browsers built on Chromium have not been tried.

berkeDark is an independent project. It is not made, endorsed or supported by the companies behind these sites. Claude is a trademark of Anthropic, PBC; the other names belong to their owners. The licences are those of the whole repository (`LICENSE`), except for the font, as said above.
