# berkeDark

A complete dark environment built around the deep blue of the ocean: one look for your editor, your web browser, your terminal and the AI tools you run in it.

Most themes stop at the editor. berkeDark carries the same colours, with the same meanings, to every place you read text during a working day, and where a tool gives a theme no say it brings a remedy of its own.

| Where | What you get |
|---|---|
| **VS Code** | A full colour theme: editor, syntax, semantic tokens, sidebar, tabs and the integrated terminal |
| **Web browser** | A theme for Chrome: deep blue frame, turquoise tabs and icons, amber bookmarks. A theme for Firefox: a thin five-colour line above the tabs, and different colours for the different parts of the window |
| **AI chats and GitHub** | claude.ai, ChatGPT, Gemini, Grok, Qwen, DeepSeek and Kimi with the look of berkeDark's terminal: one navy background, one monospaced font, your words in turquoise italic on the wine-red band, replies and code in berkeDark's colours; GitHub in the same colours |
| **Terminal** | A colour interpreter, a palette for foot and an oh-my-zsh prompt: italic, strikethrough, headings, numbers and dates each get their own colour, in any program |
| **AI tools** | Claude Code, Codex, Grok, Qwen Code and the Antigravity CLI in the same colours: replies, code, diffs, command lines, and your own words set apart from the answers |

![README Preview](./preview-readme.png)
![Python Preview](./preview-python.png)
![C/C++ Preview](./preview-c.png)

## Contents

- [Design](#design)
- [Colour palette](#colour-palette)
- [New: your own words stand apart](#new-your-own-words-stand-apart)
- [Before and after](#before-and-after)
- [Quick start](#quick-start)
- [VS Code](#vs-code)
- [Web browser](#web-browser)
- [AI chats and GitHub](#ai-chats-and-github)
- [Terminal](#terminal)
- [AI tools](#ai-tools)
- [Your own colours](#your-own-colours)
- [What the installer guarantees](#what-the-installer-guarantees)
- [What was tested](#what-was-tested)
- [One source](#one-source)
- [Contributing](#contributing)
- [Licensing](#licensing)

## Design

- **Different things look different.** A keyword, a number, a path, a heading and your own message each have a colour of their own, and that colour means the same thing in the editor, in the terminal and in an AI tool's reply.
- **Colours that stay in harmony.** Warm cream text on a deep navy ground, with contrast balanced for long sessions.
- **One source.** Every colour is decided once, in one file, and every theme file is written from it (see [One source](#one-source)).
- **Nothing is taken from you.** berkeDark changes only its own keys in your settings, keeps what it replaces, and can be removed again without a trace (see [What the installer guarantees](#what-the-installer-guarantees)).

## Colour palette

| Element | Hex | Element | Hex |
|---|---|---|---|
| Background    | `@{bg:base.background}` | Numbers             | `@{code.number}` |
| Foreground    | `@{base.text}` | Parameters          | `@{code.parameter}` |
| Keywords      | `@{code.keyword}` | Comments            | `@{code.comment}` |
| Strings       | `@{code.string}` | Cursor              | `@{base.cursor}` |
| Functions     | `@{code.function.definition}` | Your message        | `@{chat.user.message.text}` on `@{bg:chat.user.message}` |
| Classes/Types | `@{code.class}` | What you are typing | `@{chat.user.input.text}` |

## New: your own words stand apart

In a long conversation the hard thing to find is your own question. berkeDark now sets everything you write in *italic*, both while you type it and after you send it, in all five AI tools. Marks, hints, menus and the tool's replies stay upright, and the colours stay as they were.

With JetBrains Mono the italic has the single-storey "a" of handwriting, so your words are recognised at a glance. The shape comes from your terminal's italic font; berkeDark only asks for italic.

**Claude Code**: your message in its box and the text in the input row.

![Claude Code: your words before and after](./user-words-claude.png)

**Codex**: the message you sent and the text in the composer; the reply between them stays upright.

![Codex: your words before and after](./user-words-codex.png)

**Grok**: your message on its band and the text in the input box.

![Grok: your words before and after](./user-words-grok.png)

**Antigravity CLI**: your message, on every one of its rows, and the text you type.

![Antigravity CLI: your words before and after](./user-words-antigravity.png)

**Qwen Code**: here your message and the reply shared one colour. Your sent message now takes turquoise (`@{chat.user.message.text}`) and what you type takes spring green (`@{chat.user.input.text}`), as in Claude Code and Grok.

![Qwen Code: your words before and after](./user-words-qwen.png)

This needs nothing new from you: it is part of the colour interpreter (see [Terminal](#terminal)). A window that is already open keeps the look it had; open a new one.

## Before and after

berkeDark brings its remedies where a tool's own theme cannot reach.

**Claude Code**: a reply in berkeDark: headings by level, numbers, links, list marks, the table header and code each in their own colour, and your message in turquoise inside its box.

![Claude Code reply before and after](./claude-reply.png)

**Claude Code**: an edit in berkeDark: calm grounds under the changed rows, code in berkeDark's colours, and file names and numbers picked out in the reply.

![Claude Code edit before and after](./claude-diff.png)

**Codex**: berkeDark's syntax theme in place of the stock one, with numbers, list marks and the table header in berkeDark's colours.

![Codex reply before and after](./codex-reply.png)

**Qwen Code**: text in berkeDark's cream, numbers in their colour, and the terminal's own orange cursor in place of the grey cell Qwen Code draws.

![Qwen Code before and after](./qwen-ink-before-after.png)

**Qwen Code**: selected text on berkeDark's selection ground instead of the fixed white on `#264f78`.

![Qwen Code selection before and after](./qwen-selection.png)

**Grok**: your message on berkeDark's band, inside its box, in turquoise.

![Grok band before and after](./grok-band-box.png)

**Grok**: what you type in the input box, in spring green.

![Grok input before and after](./grok-input.png)

**Grok**: notices and hints in berkeDark's faint grey instead of a faint cream.

![Grok secondary text before and after](./grok-secondary-grey.png)

## Quick start

| You want | Do this |
|---|---|
| The editor theme | Install **berkeDark** from the Extensions sidebar of VS Code |
| The browser theme | In Chrome and Edge, add **berkeDark** from the [Chrome Web Store](https://chromewebstore.google.com/detail/berkedark/chjlpodfnjmabnolmdnccglbigjdejkg). In Firefox, add the theme **berkeDark** from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/berkedark-theme/) |
| The look for AI chats and GitHub | In Microsoft Edge, add **berkeDark** from [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/berkedark/fhohhilggaknmgdpmkbofbolhjkahlaj). In Firefox, add the extension **berkeDark** from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/berkedark/). In Chrome, add the extension **berkeDark** from the [Chrome Web Store](https://chromewebstore.google.com/detail/berkedark/mgolanllhgkjpbpoolgfihoigcdggbcd) |
| The terminal and the AI tools, on Linux | Run `python3 berkedark install` in this folder |

```sh
python3 berkedark install                 # everything: terminal (foot and the colour interpreter), claude, qwen, codex, grok, ohmyzsh
python3 berkedark install qwen codex      # only these
python3 berkedark install --dry-run       # say what would change, change nothing
python3 berkedark status                  # what is installed, file by file
python3 berkedark uninstall               # put every file back as it was
```

The installer needs Python 3.11 or later. The terminal part also needs clang and runs on Linux only.

## VS Code

A dark theme for the whole window, not only for the code.

- **Syntax**: 48 colour rules for program text, tuned for JavaScript and TypeScript, Python, C and C++, HTML, CSS and SCSS, JSON, YAML and Markdown; every other language takes the same classes.
- **Semantic highlighting**: turned on, with 21 rules of its own, so a parameter, a class or a function keeps its colour wherever the language server recognises it, not only where a pattern matches.
- **The workbench**: 155 colours for the sidebar, tabs, lists, the status bar, panels, menus and notifications. The current line stands on the wine band (`@{bg:base.band}`), the selection on indigo (`@{bg:base.selection}`), and the cursor is orange (`@{base.cursor}`).
- **The integrated terminal**: its sixteen colours are berkeDark's, the same palette the terminal part gives foot.

### Install

1. Open the **Extensions** sidebar (`Ctrl+Shift+X`)
2. Search for `berkeDark`
3. Click **Install**
4. Open the Command Palette (`Ctrl+Shift+P`) and choose **Preferences: Color Theme**
5. Choose **berkeDark**

From a VSIX file: download the `.vsix` file, press `Ctrl+Shift+P`, type "Install from VSIX" and choose the file. berkeDark needs VS Code 1.74 or later.

### Recommended settings

```json
{
  "editor.fontFamily": "'JetBrainsMono Nerd Font', 'JetBrains Mono', 'Cascadia Mono', Consolas, Menlo, 'DejaVu Sans Mono', monospace",
  "editor.fontSize": 14,
  "editor.fontLigatures": true,
  "terminal.integrated.fontFamily": "Monaco, 'Terminess Nerd Font', 'Cascadia Mono', Consolas, 'DejaVu Sans Mono', monospace",
  "editor.cursorBlinking": "blink",
  "editor.cursorSmoothCaretAnimation": "on"
}
```

These go in VS Code's `settings.json`. VS Code skips a font that is not installed and takes the next one, so the lists work on every system: the editor prefers JetBrainsMono Nerd Font, then plain JetBrains Mono, and falls back to what the system has (Cascadia Mono or Consolas on Windows, Menlo on macOS, DejaVu Sans Mono on most Linux systems). JetBrainsMono and Terminess Nerd Font are free from [Nerd Fonts](https://www.nerdfonts.com/font-downloads).

The two cursor settings change only the cursor of VS Code's editor. A terminal's cursor is set in the terminal (foot: `[cursor]` in `foot.ini`).

## Web browser

A theme colours the browser's own window. There are two, because Firefox lets a theme colour far more than Chrome does.

### Chrome and Edge

A theme for Chrome and the browsers built on it: a deep blue frame and toolbar, turquoise tab titles and icons, amber bookmarks.

Open [berkeDark in the Chrome Web Store](https://chromewebstore.google.com/detail/berkedark/chjlpodfnjmabnolmdnccglbigjdejkg) and click **Add to Chrome**.

In Microsoft Edge, open that same page and add the theme from there; when Edge asks about extensions from other stores, choose **Allow**. Microsoft's own store does not accept such themes: the berkeDark you find there is the part for [AI chats and GitHub](#ai-chats-and-github).

To load it from this repository instead, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `browser` folder.

### Firefox

In Firefox the parts of the window have different colours: a thin line in five colours along the top edge, a wine-red active tab and sidebar, a dark grey toolbar with amber icons, a dark forest-green address bar, and black menus outlined in lavender.

![berkeDark in Firefox](./web/pictures/firefox-theme.png)

Open [the theme berkeDark in Firefox Add-ons](https://addons.mozilla.org/firefox/addon/berkedark-theme/) and click **Install Theme**. It needs Firefox 144 or later on a computer. The folder is `firefox`.

## AI chats and GitHub

This part makes the web chats of claude.ai, ChatGPT, Gemini, Grok, Qwen, DeepSeek and Kimi look like Claude Code in a berkeDark terminal, and gives GitHub the same colours. A theme can colour the browser's frame but not a page inside it; that is why this is a small extension of its own, in the `web` folder.

![A claude.ai reply before and after](./claude-ai-reply.png)

- **The page**: one flat navy background, one monospaced font, thin blue lines instead of boxes. It is the same whether a site is set to Dark or to Light.
- **Your words**: turquoise italic on the wine-red band once they are sent, spring green italic while you type.
- **Replies**: headings by level, lists, tasks, links, quotes, tables and inline code in the colours they have under Claude Code; one empty line between blocks.
- **Edits**, on claude.ai: calm backgrounds under added and removed rows.
- **GitHub**: code and changes as in VS Code; README pages, issues and comments as in a reply; folders, files, commits, branches, people, dates and numbers each in a colour of their own.
- **Numbers, dates, labels, file paths, web addresses and commands** in the replies, and on claude.ai the words of program code: a colour for each, if you say yes to the one question that opens after installation. To find them, berkeDark has to read the replies while they are on the screen or near it. On claude.ai it also reads all code in the replies and the tools' status lines. On the other six it reads the language label of a code block, and the code only if the label names a shell such as Bash. It does so on your computer; it saves only your yes or no and sends nothing. On GitHub it reads nothing.

![A repository on GitHub before and after](./web/pictures/github-repository.png)

![A reply on ChatGPT, Gemini, Grok, Qwen, DeepSeek and Kimi](./web/pictures/ai-chats.png)

**In Microsoft Edge**, open [berkeDark in Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/berkedark/fhohhilggaknmgdpmkbofbolhjkahlaj), click **Get** and then **Add extension**.

**In Firefox**, open [the extension berkeDark in Firefox Add-ons](https://addons.mozilla.org/firefox/addon/berkedark/) and click **Add to Firefox**.

**In Chrome**, open [the extension berkeDark in the Chrome Web Store](https://chromewebstore.google.com/detail/berkedark/mgolanllhgkjpbpoolgfihoigcdggbcd) and click **Add to Chrome**. The theme is a separate item there, so this link is the way to the extension.

To load it from this repository instead, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `web` folder.

It needs Chrome or Edge 125 or later, another browser built on Chromium, or Firefox 144 or later on a computer, and brings its own font.

`web/README.md` says exactly what is read, how the parts work and where the limits are; `web/PRIVACY.md` is the privacy statement. berkeDark is an independent project, not made, endorsed or supported by the companies behind these sites.

## Terminal

A terminal theme alone can only set the window's sixteen colours. When a program says "italic" or "strikethrough", it sends a style mark that carries no colour, and neither the terminal nor the program has a setting for it. berkeDark closes that gap with three parts:

| Part | What it does |
|---|---|
| **The colour interpreter** (`berkeDark`) | Runs a program in a pseudo-terminal of its own, reads what the program prints and adds berkeDark's colour where the program gave none. Everything else passes through byte for byte. Plain C, the C library only. |
| **The palette for foot** | berkeDark's sixteen colours and its orange cursor, as an include that leaves your font, padding and scrollback alone. |
| **The oh-my-zsh prompt** | Before each command: who you are, the machine, the folder, the git branch, the date and the time. The line starts with `#`, so nothing happens if you copy and run it. |

What the interpreter gives every program:

- Italic, bold italic, strikethrough and top-level headings each in a colour of their own.
- In the plain text of full-screen programs (`less`, `htop` and the like): numbers standing alone in `@{prose.number}`, dates and times in `@{prose.date}`.
- The terminal's own cursor in place of a block a program asks for.
- Text a program coloured itself keeps its colour, and so does dim text.

For the AI tools it does more; see the next section.

### Build and run

```sh
cd terminal
sh build.sh install     # builds with clang and places ~/.local/bin/berkeDark
```

```sh
berkeDark               # your shell inside the interpreter
berkeDark vim notes     # any one program
berkeDark --filter      # standard input to standard output
```

`python3 berkedark install terminal` does the same and also starts your shell inside the interpreter in every new foot window; without the interpreter the shell simply starts plainly. In another terminal, start programs as `berkeDark PROGRAM`, or start your shell with `berkeDark`.

For the prompt alone: copy `terminal/oh-my-zsh/berkeDark.zsh-theme` to `~/.oh-my-zsh/custom/themes/` and set `ZSH_THEME="berkeDark"` in `~/.zshrc`.

`terminal/README.md` lists every colour the interpreter adds, what it recognises and where its limits are.

## AI tools

Each tool takes from berkeDark what it can show through its own theme. What it cannot show, the colour interpreter adds when the tool runs inside it; that needs no change in how you start the tool once the interpreter runs in your terminal window.

| Tool | Through the tool's own settings | Added by the colour interpreter |
|---|---|---|
| **Claude Code** | A theme file and the full-screen interface | Your message in a box on the wine band; reply text by kind (heading lines, labels, list and task marks, links, tables, quotes); code and diffs in berkeDark's classes; the parts of a command line; your words in italic |
| **Codex** | A syntax theme (`.tmTheme`) for replies and code | Numbers and dates; your words in italic |
| **Grok** | The terminal's sixteen colours (`theme = "terminal"`) | The band and box behind your message; code, diffs and reply text in berkeDark's classes; faint grey for notices; your words in italic |
| **Qwen Code** | A theme file | A readable cursor and selection; numbers and dates; your words in italic, in turquoise and spring green |
| **Antigravity CLI** | Nothing to set | Your words in italic |

`python3 berkedark install` sets up Claude Code, Qwen Code, Codex and Grok. The Antigravity CLI needs only the interpreter around it: start it from a berkeDark terminal window, or as `berkeDark agy` where a launcher or tmux starts it for you.

Where to read more: `terminal/README.md` for Claude Code and the interpreter, `cli/README.md` for Qwen Code, Codex and Grok (where each file goes by hand, and what each tool can and cannot show).

Qwen Code has one more remedy that is never part of `install`, because it changes Qwen Code's own files: `python3 berkedark qwen-diff-patch` makes its ```diff blocks readable with a custom theme (see `cli/README.md`).

### How your words are recognised, and the limits

The interpreter recognises what each tool draws; it does not change the tool. A later version of a tool that draws these things differently keeps its own look until berkeDark follows it.

- **Claude Code and Grok**: the input box and the band are known from their marks and grounds.
- **Codex**: the rows that begin with Codex's `›` on its two band grounds, and the rows that continue them. Menus drawn on the same ground stay upright.
- **Antigravity CLI**: it draws on the normal screen, so the stream itself is read. When it draws a message of several rows again in the input box (not while you type), only the first row is italic.
- **Qwen Code**: the mark before your words, in each of its approval modes (Auto, default, plan, auto-edit and YOLO). A number inside your text keeps the number colour and stands upright.
- Codex and Qwen Code are recognised by colours that follow from berkeDark's background and theme. With another theme, your words stay as the tool draws them.

## Your own colours

```sh
python3 berkedark settings                # creates ~/.config/berkeDark/berkeDark.toml with commented examples
```

In that file you can change a colour of berkeDark's palette, or the colour of one class (what a colour is used for, from `pool/pool.json`):

```toml
[palette]
cream = "#fff0d6"                              # the text colour, everywhere

[roles]
"prose.number" = { fg = "pink" }               # numbers standing alone in a reply
"chat.user.input.text" = { fg = "#00ff00" }    # what you type in Claude Code
```

`python3 berkedark install` then writes every berkeDark file from the pool with your changes and installs them. Remove a line to go back to berkeDark's own colour.

## What the installer guarantees

**It keeps what it touches.** Each file is kept as it was, once, in `~/.local/state/berkeDark`, the first time berkeDark changes it. Running `install` again changes nothing.

**It changes only its own keys.** In a tool's settings file these are Claude Code's `theme` and `tui`, Qwen Code's `ui.theme`, Codex's `[tui] theme`, Grok's `[ui] theme` and `[features] terminal_theme`, oh-my-zsh's `ZSH_THEME`, and the include line in foot's `foot.ini`. Every other line stays, with its line ends (CRLF stays CRLF) and the file's mode; JSON keeps the file's indentation, though an object written on one line inside a spread-out file comes out spread out.

**It leaves alone what it cannot edit safely.** JSON with comments, a key written another way, a file that is not UTF-8 or is read-only: berkeDark says what to set and changes nothing. A file reached through a symbolic link (stow, chezmoi) is written where the link points, and the link stays; a file with hard links is written in place.

**It checks what it wrote.** Valid JSON and TOML, no empty colour in Qwen Code's theme, the theme inside your home folder where Qwen Code requires it, and foot's `--check-config`.

**`uninstall` takes berkeDark out again.** A file berkeDark placed goes, and a file it replaced comes back; a file untouched since the install comes back byte for byte. In a settings file only berkeDark's keys go back to what they were, so what you or the tool wrote there since (Codex's project trust, a sign-in, a model) stays, and a key you changed yourself after the install stays as you set it. A settings file berkeDark made goes only when nothing else is left in it. Before it changes a file that changed after the install, it saves that file beside it as `<file>.berkeDark-before-uninstall-<date>-<time>`. A file it cannot put back is named, the others are still done, and running `uninstall` again finishes the job.

**For foot**, berkeDark's include (`~/.config/foot/berkeDark.ini`) carries only its colours, its cursor and the line that starts your shell inside the colour interpreter: the `shell=` of your `foot.ini` (or of a file it includes), else `$SHELL`, else `/bin/sh`, started plainly when the interpreter is missing. The shell is fixed when you install, so run `install` again after you change it; a comment above the include in `foot.ini` says so. A shell command with characters `sh` would read (`$ ; | & `` ` `` quotes and the like) is left alone: then run programs as `berkeDark PROGRAM`. A `foot.ini` that berkeDark has to create starts with an include of the system's (`/etc/xdg/foot/foot.ini`), so that it hides nothing.

## What was tested

| Part | Tested with |
|---|---|
| Terminal and installer | Void Linux, foot 1.28 |
| Your words in italic | Claude Code 2.1.346, Codex 0.177.4, Grok, Antigravity CLI 1.5.30 and Qwen Code 0.29.10 (its Ink interface), each in a real window |
| Themes for the AI tools | The versions named in `terminal/README.md` and `cli/README.md` |
| claude.ai | Chromium 159 on Linux, in December 2026: chats and Code sessions, the site set to Dark and to Light |
| ChatGPT and Gemini | The same browser. Without an account: start pages, menus and shared chats. Signed in: the start pages |
| Grok, Qwen, DeepSeek and Kimi | The same browser, without an account: start pages, menus and shared chats |
| GitHub | The same browser. Without an account: the pages of public repositories, code, changes, issues, people and search, in all of GitHub's own themes. Signed in: the pages, forms and settings of a repository of our own |
| Firefox | Firefox 162 on Linux, without an account. The theme: tabs at the top and at the side, menus, sidebar, private window. The extension: one shared chat each on claude.ai, ChatGPT, Gemini, Grok, Qwen and Kimi, and pages of this repository; DeepSeek only on a test page |

Not tested: other distributions, other terminals, and Firefox on Windows and macOS. For Firefox on Android berkeDark is not offered. The terminal part does not support macOS or Windows; the VS Code theme works wherever VS Code does, and the browser themes wherever Chrome and Firefox run on a computer. Qwen Code's OpenTUI interface (under Bun) has not been measured for the italic.

The interpreter has its own tests, run against every change: `python3 terminal/tests/run_tests.py`.

## One source

Every colour here comes from one file, `pool/pool.json`: the colours by name and the things that use them. The VS Code theme, the browser theme, the terminal's files, the AI tools' themes and the colour codes in this text are written from it by `pool/tools/generate.py`, so a colour is decided once and looks the same everywhere. `pool/README.md` explains it.

## Contributing

Found an issue or want to suggest an improvement? Open an issue or pull request on [GitHub](https://github.com/BerkeGulmen/berkeDark).

By sending a pull request you agree that your contribution may be distributed under all of berkeDark's licenses, including the commercial one.

## Licensing

Copyright (c) 2024-present Berke GÜLMEN. From version 1.1.0 on, berkeDark is offered under your choice of:

1. **[PolyForm Noncommercial 1.0.0](LICENSE-NONCOMMERCIAL.md)**: free for personal use, study, research and hobby projects, and for charities, schools, public research bodies and government institutions.
2. **[PolyForm Internal Use 1.0.0](LICENSE-INTERNAL-USE.md)**: free for the internal operations of your company, so you can use berkeDark at work.
3. **[Commercial license](LICENSE-COMMERCIAL.txt)**: needed to sell berkeDark or to include it in a product, a service or a theme pack. Contact: berkegulmen at outlook dot com

Versions up to and including 1.0.11 were released under the AGPL-3.0 and stay under it.
