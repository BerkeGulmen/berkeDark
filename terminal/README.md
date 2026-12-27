# berkeDark for the terminal

berkeDark is a colour theme family: VS Code, the browser, and now the terminal.

A terminal theme alone can only set the window's colours. A program says "italic" or
"strikethrough" with a style mark that carries no colour, and neither the terminal nor
the program offers a setting for it. `berkeDark` is a small colour interpreter that closes
that gap: it runs a program in a pseudo-terminal of its own, reads what the program prints
and adds the colour right after such a mark. Everything else passes through byte for byte.

Design rule: different things look different, in colours that stay in harmony.

Plain C with the C library only. Build with clang:

    sh build.sh            # build/berkeDark
    sh build.sh install    # also ~/.local/bin/berkeDark

Run:

    berkeDark              # your shell inside the interpreter
    berkeDark vim notes    # any program
    berkeDark --filter     # standard input to standard output

Colours live in `src/colours.h`: italic, bold italic, strikethrough, and top headings
(bold, italic and underlined at once). Text a program coloured itself keeps its colour, and
so does dim text.

To start it in every new foot window, add this to `foot.ini`, with your own shell in place of
`/bin/zsh`; without the program the shell simply starts plainly (`python3 berkedark install terminal` in
the folder above does it for you, with your shell):

    shell=/bin/sh -c '[ -x "$HOME/.local/bin/berkeDark" ] && exec "$HOME/.local/bin/berkeDark" /bin/zsh; exec /bin/zsh'

## Claude Code

berkeDark gives Claude Code's full-screen interface the same look. This is an independent
project, not affiliated with Anthropic. One command sets it up:

    sh install.sh

It builds the interpreter, installs Claude Code's berkeDark theme, sets `"theme":
"custom:berkedark"` and `"tui": "fullscreen"` in Claude Code's settings and, if you use foot,
adds one include line to `foot.ini`. Fullscreen changes how Claude Code uses the terminal; the
berkeDark look needs it. A file it replaces is kept once as `<file>.bak-berkedark`. Open a new
window afterwards: a window already open keeps what it had. Without foot, or with
`--no-foot`, start it as `berkeDark claude`.

What you get:

- The rows you sent stand in a box, with a white `▶` at the start. The input row keeps `❯`,
  in white, and grey while Claude works.
- Diffs take berkeDark's syntax colours: keywords `#57bfff`, numbers `#ff00ff`, strings
  `#ffff00`, function and class names `#3f7fff`, punctuation in plain code `#b2d9ff`.
- In plain text, numbers standing alone are `#ff00ff`, dates and times `#e87fe0`. Names such as
  `v10` or `a_9.tex`, tool summaries and grey status rows keep their colour.
- The text you type into the input box is `#3fff7f`, so it stands apart from the reply text. The hint
  of an empty box stays dim, and shell mode (`!`) keeps Claude Code's own look.
- In a reply's text, things Claude Code draws in one colour get their own:
  - a row that is bold from end to end, a heading line, is `#ff5f07`; headings of level 2 to 4 arrive as such a row
  - a label, bold words that open a row or a list item and end with a colon, is `#f38ba8`
  - the hyphen or the number before a list item is `#ff0000`
  - a task's box becomes `○` in `#ff9e60` or `✓` in `#a9ec76`, right before the task's text
  - a web address standing alone is `#6fdcf0`; one in brackets after words, a link's address, is `#57bfff`
  - a table's lines are `#6e7380`, the names of its columns `#b2d9ff` and bold
  - a rule, written as three hyphens, is drawn as a line across the text in `#6e7380`
  - the text beside a quote bar is `#f5c2e7`
- Code in a reply takes berkeDark's colours:
  - inline code, and a block with no language, is `#a3a5f5`; a word of inline code that is the path of a file is `#ffd25c`
  - in a block with a language: keywords `#57bfff`, `true`, `null` and their kin `#b2d9ff`, the name of a class
    `#57ab64`, the name of a function `#3f7fff`, types and shell commands `#3fff7f`, a built-in function that is
    called `#ffaf1f`, keys of JSON and YAML `#ffbf1f`, strings `#ffff00`, numbers `#ff00ff`, comments `#707070`
    and slanted, decorators and a preprocessor's own words `#12ab7f`, the signs of plain code `#b2d9ff`
- A diff's rows stand on the theme's grounds: added `#1d2a2b`, removed `#281a2d`, their changed words `#384c39`
  and `#51283e`. Claude Code names these in its theme but draws all of them grey with the dark-ansi base.
- In a diff, an apostrophe inside a comment of several rows no longer turns the rest of the row into a "string".
- A command line shows its parts: in shell mode (`!`), in the grey line of a running tool and in a `Bash(...)`
  heading. The name of each command is `#3fff7f`, an option `#ff9e60` and slanted, quoted text `#ffff00`, a
  variable `#ffdf9f`, a path `#ffd25c`, a number `#ff00ff`, the signs that join commands `#ffffff`.
- The dim words offered in the input box are `#23874f`; a path in a tool's heading is `#ffd25c`.

Numbers, dates and times get these colours in plain text of every full-screen program (`less`,
`htop` and so on). The marks, the diff colours and the reply text apply only when the program is
named `claude`. The colours are in `src/colours.h`.

For programs other than Claude Code (made for Qwen Code, 2026-11-18):

- Text in exactly berkeDark's text colour (`#ffe8c2`, as berkeDark's Qwen Code theme names it) counts as
  plain text, so its numbers, dates and styles get their colours too.
- A request for a block cursor (`CSI 1 SP q`, `CSI 2 SP q`; Qwen Code's OpenTUI interface sends a steady one) is
  followed by `CSI 0 SP q`, the terminal's own cursor style; in berkeDark's foot a hollow `#ff9e60` box that
  blinks. An underline or a bar stays. This applies on the normal screen too, so a shell or an editor that asks for a
  block gets the terminal's own cursor instead.
- Qwen Code draws a cursor of its own: the character on a light grey ground (`#d4d4d4`), unreadable in cream, at
  the place of the terminal's cursor. On the full screen berkeDark takes that ground away again, so the terminal's
  cursor shows the character; where the terminal's cursor is hidden or elsewhere when the frame ends, the cell is
  underlined in `#ff9e60` instead.
- Qwen Code's OpenTUI interface draws selected text white on `#264f78`, which its theme cannot reach; berkeDark
  writes it again on the selection ground of its pool (`#252261`), in the text colour.
- Grok's terminal theme draws the band behind your messages one small step from the terminal's background toward
  its foreground (`#212127` with berkeDark's foot colours); berkeDark writes it again in the band of its pool
  (`#260307`).

When the program is named `grok` (Grok itself, or the berkeDark-grok wrapper), on its full screen:

- Your messages (a row that starts with a bold `❯` and its further bold rows) stand on `#260307`,
  with the empty row above and below, across the band's width; their words take `#6fdcf0`,
  numbers and dates on it keep their colours, Grok's `❯` becomes `▶` in
  `#fafcff` in the same cell (the text after it does not move), and the
  `#000000` box goes around the band as under Claude Code. Grok draws no band in foot, which it does not ask for its colours.
  `TERM` stays as it is. (Not in compact mode, where Grok drops the `❯`.)
- What you type in Grok's input box (inside its frame, after its `❯`) takes `#3fff7f`; the hint
  stays as Grok draws it, and the `❯` stays, in `#fafcff`.
- Secondary text Grok draws dim in the text colour (notices such as "Worked for", status and key hints, the hint
  in the input box) takes the faint grey `#6e7380`, as under Claude Code; slanted text stays slanted.
- The diff of an edit (all red or all green rows under a tool's `◆` row) stands on `#281a2d` and
  `#1d2a2b`, its line numbers `#6e7380`.
- Text: a heading of level 1 `#ffff00`, heading lines `#ff5f07`, inline code `#a3a5f5`,
  paths `#ffd25c`, a link's words `#57bfff`, addresses `#57bfff` and `#6fdcf0`, list marks
  `#ff0000`, task marks `#ff9e60` and `#a9ec76`, quotes `#f5c2e7`, tables `#6e7380`
  and `#b2d9ff`.
- In a block of code (the rows above Grok's grey `◇` row with the language, across empty lines while the rows are
  code) Grok's palette roles take the pool's classes: keywords `#57bfff`, names of functions `#3f7fff`, parameters `#ff9e60`,
  types `#3fff7f`, strings `#ffff00`, keys `#ffbf1f`, numbers `#ff00ff`, constants
  `#b2d9ff`, signs `#b2d9ff`, comments `#707070`; in a `diff` block the `+`
  `#3fff7f`, the added text `#a9ec76`, the `-` `#ff5c7c`.

Your own words in italic, in every AI tool the interpreter knows: the text you type and the message you sent
are slanted; marks, hints, menus and replies stay upright, and colours stay as they were (except under Qwen
Code, below).

- Claude Code and Grok: the input box and the band, known as above.
- Codex (the full-screen program named `codex`): rows that begin with Codex's `›` on its two band grounds
  (`#242b39`, `#2e3542` on berkeDark's background), and the rows that continue them. Menus drawn on the same
  ground stay upright.
- The Antigravity CLI (named `agy`, run as `berkeDark agy` or from a berkeDark window): it draws on the normal
  screen, so the stream itself is read; a character alone at the start of a synchronized update is typed text,
  and a sent message is bold palette colour 4 after `>`. When it draws a message of several rows again in the
  input box, only the first row is slanted.
- Qwen Code: the words after the mark of its input row, by the mark's colour in each approval mode (Auto: `>` in
  `#57bfff`; default and plan: `>` in `#ff9e60`; auto-edit: `>` in `#ffd25c`; YOLO: `*` in `#ff4455`), and after
  the orange `>` of a sent message; their next rows are indented by four blanks. Here the words also take the
  pool's colours: what you type `#3fff7f`, a sent message `#6fdcf0`, so they stand
  apart from the reply's cream. A sent message's mark ends its colour before the blank, the input row's mark keeps
  it, which tells the two apart in default and plan mode. A number inside your text keeps the number colour and
  stands upright.

Codex and Qwen Code are recognised by colours that follow from berkeDark's background and theme; with another
theme nothing is slanted. Measured with Claude Code 2.1.346, Codex 0.177.4, the Antigravity CLI 1.5.30 and
Qwen Code 0.29.10 (its Ink interface; the OpenTUI interface was not measured).

Tested on Void Linux with foot 1.28 and Claude Code 2.1.322. Not tested: other distributions,
other terminals and other ways of installing Claude Code. macOS and Windows are not supported.

berkeDark recognises these things from what Claude Code draws, so a later version may lose
some of the colours or put one in the wrong place until berkeDark is updated. Words and
numbers are always the ones Claude Code wrote; only `❯` on a sent row is replaced, by `▶`,
a task's box by its mark, and a rule's three hyphens by a line.
A reply line that begins with a tool's word (Read, Found and the like) keeps its numbers plain.

Limits of the reply text: Claude Code draws no frame around a block of code, so the rows of a
block that its highlighter leaves without colour read as reply text, and a hyphen at the start of
such a row or an address in it gets the same colour; a box drawn with line characters gets the
colour of a table's lines. An address
in brackets cannot be told from a link's address. A long address broken at the end of a row keeps
its second part plain. The words of a link carry no mark and stay as they are. The reply's first
row is known by the colour of its mark, the theme's text colour: with another theme, change
`REPLY_MARK_FOREGROUND` in `src/colours.h`.

Limits of the code colours: Claude Code's highlighter tells few things apart, so parameters,
variables, methods and operators keep the text colour, and a docstring is a string. A built-in name
that is not called counts as a type. The path of a file is found by its shape: a name with one
folder and no known kind of file is not taken for one. foot draws bold text of a regular palette
colour in the bright one, so bold inline code and a bold path are written one step off their colour.

To remove it: delete `~/.local/bin/berkeDark`, `~/.claude/themes/berkedark.json` and
`~/.config/foot/berkeDark.ini`, delete the last two lines of `foot.ini` (`[main]` and the
`include` line), and take `theme` and `tui` out of Claude Code's settings or restore the
`.bak-berkedark` copies.

- `src/` the interpreter
- `tests/run_tests.py` stream and pseudo-terminal tests, `tests/sample.sh` a look at every style,
  `tests/palette.py` every berkeDark colour with its hex value
- `oh-my-zsh/` the berkeDark prompt theme
- `install.sh` the one-command setup
- `config/` colour files for foot and Claude Code

Copyright Berke GÜLMEN. The licence is berkeDark's: see `LICENSE` in the repository's root.
