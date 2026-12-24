#!/usr/bin/env python3
"""Packs the extension for the Chrome Web Store.

    package.py [folder]      writes berkeDark-web-VERSION.zip into the folder (default: the current one)

The package holds what the browser needs and the licence of the type. The texts for GitHub, the tests and
the tools stay out.

Only the standard library is used."""
import json
import re
import sys
import zipfile
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent
CONTENTS = ["manifest.json", "berkedark.css", "chats.css", "chatgpt.css", "gemini.css", "grok.css", "qwen.css", "deepseek.css", "kimi.css", "github.css", "berkedark.js", "background.js", "welcome.html", "welcome.css", "welcome.js",
            "_locales/*/messages.json", "icons/*.png", "fonts/*.woff2", "fonts/OFL.txt"]


def files():
    found = []
    for pattern in CONTENTS:
        paths = sorted(WEB.glob(pattern))
        if not paths:
            sys.exit(f"missing: web/{pattern}")
        found += paths
    return found


def missing(paths):
    """Files that the manifest, the pages and the stylesheets name but the package lacks."""
    names = {path.relative_to(WEB).as_posix() for path in paths}
    wanted = set(re.findall(r'"([\w./-]+\.(?:css|js|html|png))"', (WEB / "manifest.json").read_text(encoding="utf-8")))
    for path in paths:
        text = path.read_text(encoding="utf-8") if path.suffix in (".html", ".css") else ""
        wanted |= set(re.findall(r'(?:src|href)="([\w./-]+)"', text))
        wanted |= {name.split("/", 3)[-1] if "://" in name else name for name in re.findall(r'url\("([^"#]+)"\)', text)}
    return sorted(wanted - names)


def main(folder):
    paths = files()
    if lacking := missing(paths):
        sys.exit("named but not in the package: " + ", ".join(lacking))
    version = json.loads((WEB / "manifest.json").read_text(encoding="utf-8"))["version"]
    target = Path(folder) / f"berkeDark-web-{version}.zip"
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as package:
        for path in paths:
            entry = zipfile.ZipInfo(path.relative_to(WEB).as_posix(), (2026, 1, 1, 0, 0, 0))
            entry.compress_type, entry.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            package.writestr(entry, path.read_bytes())
    print(f"{target}: {len(paths)} files, {target.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
