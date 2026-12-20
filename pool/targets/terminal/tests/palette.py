#!/usr/bin/env python3
"""Prints berkeDark's colours as swatches, each with its hex value."""

BLOCK = "████"
WIDTH = 31
BACKGROUND = "@{=navy}"


def rgb(value, text):
    red, green, blue = bytes.fromhex(value)
    return f"\033[38;2;{red};{green};{blue}m{text}\033[39m"


def swatch(value, name):
    # A colour equal to the background would hide its own label.
    if value == BACKGROUND:
        return f"{BLOCK} {value} {name}".ljust(WIDTH)
    return rgb(value, f"{BLOCK} {value} {name}".ljust(WIDTH))


def palette(index, value, name):
    code = 30 + index if index < 8 else 90 + index - 8
    if value == BACKGROUND:
        return f"{BLOCK} {value} {name}".ljust(WIDTH)
    return f"\033[{code}m" + f"{BLOCK} {value} {name}".ljust(WIDTH) + "\033[39m"


def styled(marks, text, value):
    return f"\033[{marks}m{text}\033[0m" + " " * (WIDTH - len(text) - 8) + rgb(value, f"{BLOCK} ") + " "


def heading(text):
    print(f"\n \033[1m{text}\033[22m")


def row(*cells):
    print(" " + "".join(cells))


print(" \033[1;4mberkeDark colour palette\033[0m")

heading("Terminal: ground and text")
row(swatch("@{=navy}", "ground"), swatch("@{=cream}", "text"), swatch("@{=orange}", "cursor"))

heading("Terminal: the 16 colours")
names = [
    (0, "@{ansi.black}", "0 as the ground"), (8, "@{ansi.bright-black}", "8 bright black"),
    (1, "@{ansi.red}", "1 red"), (9, "@{ansi.bright-red}", "9 bright red"),
    (2, "@{ansi.green}", "2 green"), (10, "@{ansi.bright-green}", "10 bright green"),
    (3, "@{ansi.yellow}", "3 yellow"), (11, "@{ansi.bright-yellow}", "11 bright yellow"),
    (4, "@{ansi.blue}", "4 blue"), (12, "@{ansi.bright-blue}", "12 bright blue"),
    (5, "@{ansi.magenta}", "5 magenta"), (13, "@{ansi.bright-magenta}", "13 bright magenta"),
    (6, "@{ansi.cyan}", "6 cyan"), (14, "@{ansi.bright-cyan}", "14 bright cyan"),
    (7, "@{ansi.white}", "7 cream"), (15, "@{ansi.bright-white}", "15 white"),
]
for first in range(0, len(names), 2):
    row(palette(*names[first]), palette(*names[first + 1]))

heading("Terminal: text styles")
row(styled("0", "Plain text", "@{=cream}"), styled("1", "Bold text", "@{=white}"), styled("3", "Italic text", "@{=gold}"))
row(styled("1;3", "Bold and italic", "@{=lemon}"), styled("9", "Struck through", "@{=parchment}"), styled("1;3;4", "Top heading", "@{=yellow}"))
row(styled("35", "Inline code", "@{=lavender}"))

heading("VS Code: syntax")
row(swatch("@{=sky}", "keyword"), swatch("@{=yellow}", "string"), swatch("@{=blue}", "function"))
row(swatch("@{=moss}", "class and type"), swatch("@{=magenta}", "number"), swatch("@{=orange}", "parameter"))
row(swatch("@{=grey-comment}", "comment"), swatch("@{=sand}", "variable"), swatch("@{=cream}", "text"))

heading("Browser")
row(swatch("@{=navy}", "frame"), swatch("@{=turquoise}", "icons"), swatch("e8f4fc", "toolbar text"))
