# How to build the packages

You need Python 3.9 or later; only its standard library is used. No network and no package manager. Built on Linux with Python 3.14.

Run these lines in the folder into which you have unpacked this source:

    python3 pool/tools/generate.py          # writes the stylesheets in web/ and the theme in firefox/ from the templates in pool/targets and the colours in pool/pool.json; "same" means that a file already is as it should be
    mkdir -p out
    python3 web/tools/package.py out        # writes three ZIP files into out/

- `out/berkeDark-web-2.1.0-firefox.zip` is the extension for Firefox.
- `out/berkeDark-theme-2.1.1-firefox.zip` is the theme for Firefox.
- `out/berkeDark-web-2.1.0.zip` is the extension for Chrome and Edge, not submitted here.

The files in the first two are the same as those in the submitted packages.

`for_firefox()` in `web/tools/package.py` makes the package for Firefox from the files in `web/` and explains every difference. The scripts (`web/berkedark.js`, `web/background.js`, `web/welcome.js`) are written by hand and copied unchanged.

The fonts in `web/fonts` are JetBrains Mono 2.304 (https://github.com/JetBrains/JetBrainsMono, SIL Open Font License, `web/fonts/OFL.txt`), taken from the Nerd Fonts edition and cut down beforehand with `web/tools/make-fonts.mjs`; the lines above do not build them.
