#!/usr/bin/env python3
"""Prints berkeDark's colours as swatches, each with its hex value."""

BLOCK = "████"
WIDTH = 31
BACKGROUND = "070f1f"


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
row(swatch("070f1f", "ground"), swatch("ffe8c2", "text"), swatch("ff9e60", "cursor"))

heading("Terminal: the 16 colours")
names = [
    (0, "070f1f", "0 as the ground"), (8, "6e7380", "8 bright black"),
    (1, "ff4455", "1 red"), (9, "ff5c7c", "9 bright red"),
    (2, "a9ec76", "2 green"), (10, "3fff7f", "10 bright green"),
    (3, "ffd25c", "3 yellow"), (11, "ffff00", "11 bright yellow"),
    (4, "3f7fff", "4 blue"), (12, "57bfff", "12 bright blue"),
    (5, "a3a5f5", "5 magenta"), (13, "ff00ff", "13 bright magenta"),
    (6, "12ab7f", "6 cyan"), (14, "6fdcf0", "14 bright cyan"),
    (7, "ffe8c2", "7 cream"), (15, "fafcff", "15 white"),
]
for first in range(0, len(names), 2):
    row(palette(*names[first]), palette(*names[first + 1]))

heading("Terminal: text styles")
row(styled("0", "Plain text", "ffe8c2"), styled("1", "Bold text", "fafcff"), styled("3", "Italic text", "ffd25c"))
row(styled("1;3", "Bold and italic", "fff9c4"), styled("9", "Struck through", "f5ebd0"), styled("1;3;4", "Top heading", "ffff00"))
row(styled("35", "Inline code", "a3a5f5"))

heading("VS Code: syntax")
row(swatch("57bfff", "keyword"), swatch("ffff00", "string"), swatch("3f7fff", "function"))
row(swatch("57ab64", "class and type"), swatch("ff00ff", "number"), swatch("ff9e60", "parameter"))
row(swatch("707070", "comment"), swatch("ffdf9f", "variable"), swatch("ffe8c2", "text"))

heading("Browser")
row(swatch("070f1f", "frame"), swatch("6fdcf0", "icons"), swatch("e8f4fc", "toolbar text"))
