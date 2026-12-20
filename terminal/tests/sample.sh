#!/bin/sh
# Prints every style berkeDark treats, so the look can be judged on screen.
printf 'Plain text, the general colour\n'
printf '\033[1mBold text\033[22m\n'
printf '\033[3mItalic text, berkeDark gold\033[23m\n'
printf '\033[9mStruck through, the previous general colour\033[29m\n'
printf '\033[1m\033[3mBold and italic\033[23m\033[22m\n'
printf '\033[35mInline code\033[39m and \033[3m\033[35mitalic text the program coloured\033[39m\033[23m\n'
printf '\033[1m\033[3m\033[4mTop heading\033[24m\033[23m\033[22m\n'
