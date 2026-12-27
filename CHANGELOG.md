# Changelog

All notable changes to the "berkeDark" extension will be documented in this file.

Since 2.1.0 the VS Code extension, the browser extension and the release on GitHub carry one number, X.Y.Z: X for a change that turns much around, Y for something new, Z for repairs. A part that did not change skips a number.

## [2.1.1] - 2026-12-27

### Added
- Chrome: the browser part is in the [Chrome Web Store](https://chromewebstore.google.com/detail/berkedark/mgolanllhgkjpbpoolgfihoigcdggbcd), so it no longer has to be loaded from the folder

### Changed
- The theme for Firefox has new colours, chosen one by one: a thin line in five colours along the top edge and black behind the tabs, a wine-red active tab and sidebar, a dark grey toolbar with amber icons, a dark forest-green address bar, and black menus outlined in lavender

### Fixed
- The install command in the README is now `python3 berkedark install`: a copy downloaded from GitHub does not carry the permission that `./berkedark` needs

## [2.1.0] - 2026-12-24

### Added
- ChatGPT, Gemini, Grok, Qwen, DeepSeek and Kimi in the browser (`web`): the look claude.ai has. After the update the browser switches berkeDark off until you accept the new sites; then berkeDark asks its one question once more, now for all seven chats, and on the new ones nothing is read before your yes
- GitHub in the browser: code and changes in the colours of the VS Code theme, README pages, issues and comments in those of a reply, and a colour each for folders, files, commits, branches, people, dates and numbers. Whoever has chosen GitHub's theme for protanopia and deuteranopia sees added and removed lines in blue and orange, all others in green and red. A stylesheet does all of it; nothing is read
- Firefox: the browser part is in [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/berkedark/), made from the same files (`web/tools/package.py`) and passing the same tests
- A theme for Firefox (`firefox`), also in [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/berkedark-theme/). Each part of the window has colours of its own
- Japanese and Russian: the extension's own texts, and in replies the dates, numbers and units of these languages. Japanese, Chinese and Korean letters stand upright where others are italic
- Microsoft Edge: the browser part is in [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/berkedark/fhohhilggaknmgdpmkbofbolhjkahlaj); the README says how to install it there, and how the browser theme gets into Edge

## [1.6.0] - 2026-12-23

### Added
- claude.ai in the browser (`web`): an extension that gives the web chat the look of Claude Code in a berkeDark terminal: navy background, one monospaced font, your words in turquoise italic on the wine-red band, replies and edits in berkeDark's colours. If you say yes to its one question, numbers, dates, labels, file paths, commands and code get their colours too; this happens on your computer only, nothing but your yes or no is saved and nothing is sent

### Fixed
- Claude Code 2.1.352 on foot: typed text in the input box is spring green italic again. Claude Code now draws the box's rule as one line character and a repeat (`CSI b`), and the interpreter now copies the repeated cell, so the rule is found (#1)
- Claude Code's tables: lines and blanks no longer turn into rows of one digit (`8888888888`). Claude Code draws them as one character and a repeat (`CSI b`); when the interpreter had coloured a number in between, the terminal repeated that number's last digit. The interpreter now writes the program's own character

### Changed
- The terminal palette and the style sample (`terminal/tests/palette.py`, `sample.sh`) print English labels
- Browser theme 1.3: the short description is in English, and the theme is in the [Chrome Web Store](https://chromewebstore.google.com/detail/berkedark/chjlpodfnjmabnolmdnccglbigjdejkg)

## [1.5.0] - 2026-12-13

### Added
- Your own words in italic in every AI tool, through the colour interpreter: the text you type and the message you sent are slanted in Claude Code, Codex, Grok, Qwen Code (in each of its approval modes: Auto, default, plan, auto-edit, YOLO) and the Antigravity CLI; marks, hints, menus and replies stay upright
- Qwen Code: your sent message takes turquoise (`#6fdcf0`) and what you type spring green (`#3fff7f`), as in Claude Code and Grok, so your words stand apart from the reply's cream
- README: a contents list, a design section, before-and-after pictures of the italic for all five tools, one table of what each AI tool gets, and a table of what was tested

### Fixed
- Claude Code 2.1.345 and later: the input box is found again when its upper rule carries the session's name, so typed text is spring green again

## [1.4.1] - 2026-11-23

### Added
- README: before-and-after pictures for Claude Code (a reply and an edit) and Codex, placed before those of Qwen Code and Grok

## [1.4.0] - 2026-11-18

### Added
- `berkedark`: one command that installs, checks and uninstalls berkeDark for every surface (foot and the colour interpreter, Claude Code, Qwen Code, Codex, Grok, oh-my-zsh). It changes only berkeDark's own keys in settings files, checks what it wrote (valid JSON and TOML, foot's `--check-config`), changes nothing on a second run, and has `--dry-run` and `status`; tested by `tests/installer.sh`
- A settings file of your own, `~/.config/berkeDark/berkeDark.toml` (`./berkedark settings`): change a palette colour or the colour of one class, and every install writes berkeDark's files from the pool with your changes
- What uninstall guarantees:
  - every file it touches is kept as it was, once, the first time it changes it; a file untouched since the install comes back byte for byte, a file berkeDark placed goes
  - in a settings file only berkeDark's keys go back to what they were, so what the tools wrote since (Codex's project trust, a sign-in, a model) stays, and a key you changed yourself stays as you set it; a settings file berkeDark made goes only when nothing else is left in it
  - a file changed since the install is saved beside it first, with the date and time in its name
  - a file it cannot put back (its folder removed, read-only) is named, the others are still done, and running uninstall again finishes; the record is saved after every file, and a kept copy goes only once the record no longer names it
  - links stay links (symbolic and hard), line ends, modes and JSON indentation are kept, new files follow the umask; read-only, non-UTF-8 and mixed line-end files are left alone with a message
- foot: berkeDark's include carries only its colours, its cursor and the line that starts your own shell (foot.ini's `shell=`, also in a file it includes, else `$SHELL`) inside the colour interpreter; no font, padding or scrollback, and a `foot.ini` it creates includes the system's first
- `cli/qwen/reapply-diff-color-patch.py` (`./berkedark qwen-diff-patch`): makes Qwen Code's ```diff blocks readable with a custom theme; it finds first the copy the `qwen` command runs, keeps the original, checks the result with `node --check`, and is run again after each Qwen Code update
- README: before-and-after pictures for Qwen Code and Grok

### Fixed
- Qwen Code: the theme names berkeDark's text colour as Foreground; with an empty one Qwen Code's OpenTUI interface drew text in its own grey (`#cdd6f4`)
- Qwen Code, through the colour interpreter: its own drawn cursor (a light grey cell) gives way to the terminal's orange cursor, or to an underline in the cursor's colour; a request for a block cursor is followed by the terminal's own cursor style
- Qwen Code, through the colour interpreter: its selection (white on `#264f78`, not themable) takes berkeDark's selection ground (`#252261`) with the text colour
- Grok, through the colour interpreter: your messages stand on berkeDark's band (`#260307`) inside its box, as under Claude Code; their words are turquoise (`#6fdcf0`), the sent mark is the white `▶`, numbers and dates keep their colours
- Grok: what you type in the input box is spring green (`#3fff7f`), and its secondary text (notices such as "Worked for", status and key hints, the input box's hint) takes the faint grey (`#6e7380`) instead of a faint cream
- Grok: code and diff blocks take the pool's classes (numbers magenta, keywords sky, the added row green), also across empty lines; the diff of an edit stands on the diff grounds; headings, inline code, paths, links, list marks, task boxes, quotes and tables take the pool's classes as in Claude Code; `TERM` stays as it is
- Terminal colour interpreter, outside Claude Code: text in exactly berkeDark's text colour counts as plain text (numbers, dates, styles)

## [1.3.0] - 2026-11-10

### Added
- One source: every file that carries a colour (this theme, the browser theme, the terminal's files, the AI tools' themes, the colour codes in the README files) is written from `pool/pool.json` by `pool/tools/generate.py`
- Claude Code, in the terminal: a reply's text gets berkeDark's colours for heading lines, labels, list marks, task marks, web addresses, tables, rules and quotes; for inline code, the paths of files and the words of fenced code; for command lines in shell mode and in tool rows; and for the dim words offered in the input box
- Claude Code: a diff's added and removed rows stand on the theme's own grounds
- Themes for Qwen Code and Codex in `cli`, and the setting that gives Grok the terminal's colours

### Changed
- Punctuation in code is ice blue (`#b2d9ff`), as on the terminal
- The integrated terminal's sixteen colours are the same as the terminal palette's
- The cursor is orange (`#ff9e60`), as in the terminal
- Claude Code: dates and times are `#e87fe0`; the working mark, errors and a removed row's mark are rose `#ff5c7c`; the text typed into the input box is `#3fff7f`

### Fixed
- Terminal colour interpreter: the digit of an older number could be written back over the blank between two words
- Terminal colour interpreter: the cells of emoji sequences are counted as the terminal counts them
- Terminal colour interpreter: in a diff, an apostrophe inside a comment of several rows no longer starts a "string"
- The README named a wrong colour for comments (`#7f7f7f`); it is `#707070`

## [1.2.1] - 2026-11-09

### Changed
- The README's screenshots now show the current theme, and the repeated Python preview is gone

### Fixed
- Terminal colour interpreter: writes outside its arrays with insert and delete line below the scrolling region, and overlong numeric parameters
- Terminal colour interpreter: follows the terminal more exactly with cursor save and restore, automatic wrapping off, invalid scrolling regions and origin mode

## [1.2.0] - 2026-11-08

### Added
- Claude Code: berkeDark's look for its full-screen interface, set up by `terminal/install.sh`: syntax colours in diffs, a box and a white mark on the rows you sent
- Numbers, dates and times in plain text get their own colours in full-screen programs
- oh-my-zsh theme in `terminal/oh-my-zsh`

### Changed
- The terminal colour interpreter applies its Claude Code marks and diff colours only under Claude Code

## [1.1.0] - 2026-11-07

### Added
- berkeDark is now a family: the browser theme and the terminal colour interpreter live in this repository

### Changed
- Refined accent tones and moved the interface greys closer to the deep blue base
- New license terms: PolyForm Noncommercial 1.0.0, PolyForm Internal Use 1.0.0 or a commercial license. Versions up to 1.0.11 stay under the AGPL-3.0

### Fixed
- README: palette table, settings example, installation steps, license links

## [1.0.11] - 2026-06-12

### Changed
- Refined editor foreground to a warm cream (`#ffe8c2`) for improved readability
- Updated terminal background and ANSI black to a deeper tone (`#060d08`)
- Aligned terminal foreground with the new editor foreground (`#ffe8c2`)

## [1.0.0] - 2024

### Added
- Initial release
- Dark theme inspired by Monokai Pro
- Complete workbench color theming
- Syntax highlighting for major languages
- Semantic highlighting support
- Terminal ANSI color support
- Git decoration colors
- Bracket pair colorization
