#!/usr/bin/env python3
"""Packs the extension for the stores, and the theme for Firefox.

    package.py [folder]                      writes three packages into the folder (default: the current one):
                                                 berkeDark-web-VERSION.zip             the extension for Chrome, Edge and their relatives
                                                 berkeDark-web-VERSION-firefox.zip     the extension for Firefox
                                                 berkeDark-theme-VERSION-firefox.zip   the theme for Firefox, the folder firefox as it is
    package.py --firefox SOURCE TARGET       writes the files as Firefox gets them into the folder TARGET (for the tests)
    package.py --source FILE.zip             packs the whole repository, as it is now, with web/store/BUILD.md at the top: Firefox Add-ons
                                             asks for it, because the stylesheets are generated. Needs git

A package holds what the browser needs and the licence of the type. The texts for GitHub, the tests and
the tools stay out. The extension for Firefox is made from the other; for_firefox() below says all that differs.

Only the standard library is used."""
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent
THEME = WEB.parent / "firefox"
CONTENTS = ["manifest.json", "berkedark.css", "chats.css", "chatgpt.css", "gemini.css", "grok.css", "qwen.css", "deepseek.css", "kimi.css", "github.css", "berkedark.js", "background.js", "welcome.html", "welcome.css", "welcome.js",
            "_locales/*/messages.json", "icons/*.png", "fonts/*.woff2", "fonts/OFL.txt"]


def parted(sheet):
    """A stylesheet without the blocks of its layer "berkedark"; and what belongs to the user's level in Firefox: these blocks and the
    rules for marks, inside of the conditions that stand around them."""
    rest, taken, around, head, first, done = "", {}, [], "", None, 0
    for part in re.finditer(r"""/\*.*?\*/|"[^"\n]*"|'[^'\n]*'|[{};]|[^/"'{};]+|/""", sheet, re.S):
        sign = part[0]
        if sign == "{":
            head = head.strip()
            if first is None and (head == "@layer berkedark" or "::highlight(" in head):
                first, depth, moves = begin, len(around), head.startswith("@")
            around.append(head)
            head = ""
        elif sign == "}":
            around.pop()
            head = ""
            if first is not None and len(around) == depth:
                rules = sheet[first:part.end()]
                taken.setdefault(tuple(around), []).append(rules if moves else rules.replace(":root::", "::").replace('"]::', '"] *::'))
                if moves:
                    rest, done = rest + sheet[done:first], part.end()
                first = None
        elif sign == ";":
            head = ""
        elif not sign.startswith("/*"):
            if not head.strip():
                begin = part.end() - len(sign.lstrip())
            head += sign
    return rest + sheet[done:], ["\n".join([*(f"{condition} {{" for condition in conditions), *rules, *("}" for _ in conditions)]) for conditions, rules in taken.items()]


def for_firefox(package):
    """The files, name -> content, as Firefox wants them. What differs: the manifest, the addresses of the type, and the level of some rules.

    Chromium reads a stylesheet of an extension before those of the page, so what stands in its layer gives way to the site. Firefox
    reads it after them, and the layer would win. There these blocks are stylesheets of the user's level: they give way again.
    Marks are there too: Chromium hands their colours down from :root to all elements; in Firefox a rule has to name the elements
    themselves, and only from the user's level it reaches those in the closed boxes (shadow trees) in which claude.ai shows some code.
    It is the same with the colours of chosen words, which github.css gives to the body. And scrollbars have one way to be coloured there."""
    for name in [name for name in package if name.endswith(".css")]:
        for ours, theirs in {
            b"chrome-extension://": b"moz-extension://",
            b"body::selection": b"::selection",
            b"scrollbar-color: auto !important; scrollbar-gutter": b"scrollbar-color: var(--bd-slide) transparent !important; scrollbar-gutter",
            b"overflow-clip-margin: 8px;": b"overflow-clip-margin: 0px;",   # there the strip of the star would make the page longer and shorter as it moves
        }.items():
            package = {**package, name: package[name].replace(ours, theirs)}
    manifest = json.loads(package["manifest.json"])
    del manifest["minimum_chrome_version"]
    manifest["background"] = {"scripts": [manifest["background"]["service_worker"]]}
    manifest["browser_specific_settings"] = {"gecko": {
        "id": "berkedark@berkegulmen",
        "strict_min_version": "144.0",   # the first one that knows css_origin; the marks of berkedark.js and the next line are a little older
        "data_collection_permissions": {"required": ["none"]},
    }}
    parts = {name: parted(package[name].decode()) for entry in manifest["content_scripts"] for name in entry["css"]}
    for name, (rest, taken) in parts.items():
        package[name] = rest.encode()
        if taken:
            # a contrast theme takes the page's colours away, but not those of the user's level
            rules = "\n".join(taken).replace("@media screen {", "@media screen and (forced-colors: none) {")
            package[f"user/{name}"] = f"/* The rules of {name} that Firefox needs at the user's level. Written by tools/package.py. */\n{rules}\n".encode()
    for entry in list(manifest["content_scripts"]):
        if below := [f"user/{name}" for name in entry["css"] if parts[name][1]]:
            manifest["content_scripts"].append({**{key: value for key, value in entry.items() if key not in ("css", "js")}, "css": below, "css_origin": "user"})
    package["manifest.json"] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
    return package


def files(web=WEB):
    found = []
    for pattern in CONTENTS:
        paths = sorted(web.glob(pattern))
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


def contents(web=WEB):
    return {path.relative_to(web).as_posix(): path.read_bytes() for path in files(web)}


def unpacked_for_firefox(source, target):
    for name, data in for_firefox(contents(source)).items():
        (target / name).parent.mkdir(parents=True, exist_ok=True)
        (target / name).write_bytes(data)


def pack(target, package):
    """The same content gives the same file, byte for byte."""
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in package.items():
            entry = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            entry.compress_type, entry.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            archive.writestr(entry, data)
    print(f"{target}: {len(package)} files, {target.stat().st_size / 1024:.0f} KB")


def source(target):
    root = WEB.parent
    names = subprocess.run(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=root, check=True, capture_output=True).stdout.decode().split("\0")
    there = [name for name in sorted(set(names)) if name and not name.endswith(".zip") and (root / name).is_file()]
    pack(target, {"BUILD.md": (WEB / "store/BUILD.md").read_bytes(), **{name: (root / name).read_bytes() for name in there}})


def main(folder):
    if lacking := missing(files()):
        sys.exit("named but not in the package: " + ", ".join(lacking))
    package = contents()
    theme = {path.relative_to(THEME).as_posix(): path.read_bytes() for path in sorted(THEME.rglob("*")) if path.is_file()}
    for part, package, ending in [("web", package, ""), ("web", for_firefox(package), "-firefox"), ("theme", theme, "-firefox")]:
        pack(Path(folder) / f"berkeDark-{part}-{json.loads(package['manifest.json'])['version']}{ending}.zip", package)


if __name__ == "__main__":
    if sys.argv[1:2] == ["--firefox"]:
        unpacked_for_firefox(Path(sys.argv[2]), Path(sys.argv[3]))
    elif sys.argv[1:2] == ["--source"]:
        source(Path(sys.argv[2]))
    else:
        main(sys.argv[1] if len(sys.argv) > 1 else ".")
