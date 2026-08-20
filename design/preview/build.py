#!/usr/bin/env python3
"""Build the /preview/ mockups from their templates.

Two output flavours, same markup:

  external (default)  images and video are copied to public/preview/assets/
                      and referenced by relative URL. This is what gets
                      committed. It keeps the HTML around 30 KB, so editing
                      CSS costs 30 KB of git history instead of a fresh
                      multi-megabyte blob -- base64 does not delta-compress,
                      which is why seven past revisions of the homepage
                      account for ~37 MB of this repo's history.

  --inline            every asset base64'd into a single self-contained file.
                      Claude artifacts cannot reference sibling files, so
                      that target needs this. Not committed.

Usage:
    python3 design/preview/build.py                 # external, writes public/
    python3 design/preview/build.py --inline OUTDIR # self-contained copies
"""
import argparse
import base64
import mimetypes
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT / "design" / "preview"
ASSET_SRC = ROOT / "design" / "build-assets"

# Per page: template, where it lands, and how deep it sits relative to assets/
PAGES = [
    {"tpl": "hp.template.html", "out": "index.html", "prefix": "assets/"},
    {"tpl": "team9.template.html", "out": "team/index.html", "prefix": "../assets/"},
]

TOKEN = re.compile(r"__(IMG|VID):([a-z0-9\-]+)__")


def show(p: pathlib.Path) -> str:
    """Repo-relative when it can be, absolute otherwise -- --inline is
    routinely pointed at a scratch directory outside the repo."""
    try:
        return str(p.relative_to(ROOT))
    except ValueError:
        return str(p)


def resolve(name: str, kind: str) -> pathlib.Path:
    """Templates name assets inconsistently -- some carry the ill- prefix,
    some don't -- so try the spellings in order rather than special-casing."""
    stems = [name, f"ill-{name}"]
    exts = [".mp4"] if kind == "VID" else [".png", ".jpg", ".jpeg"]
    for stem in stems:
        for ext in exts:
            p = ASSET_SRC / f"{stem}{ext}"
            if p.exists():
                return p
    raise SystemExit(f"missing {kind.lower()} asset: {name}")


def build(inline: bool, outdir: pathlib.Path) -> None:
    used: set[pathlib.Path] = set()

    for page in PAGES:
        src = (HERE / page["tpl"]).read_text()
        if [c for c in set(src) if ord(c) > 127]:
            raise SystemExit(f"{page['tpl']}: non-ASCII character")

        def sub(m: re.Match) -> str:
            kind, name = m.group(1), m.group(2)
            asset = resolve(name, kind)
            used.add(asset)
            if inline:
                mime = mimetypes.guess_type(asset.name)[0] or "application/octet-stream"
                b64 = base64.b64encode(asset.read_bytes()).decode()
                return f"data:{mime};base64,{b64}"
            return page["prefix"] + asset.name

        out = TOKEN.sub(sub, src)
        if "__IMG" in out or "__VID" in out:
            raise SystemExit(f"{page['tpl']}: unresolved token")

        dest = outdir / page["out"]
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(out)
        print(f"  {len(out)/1e6:6.2f} MB  {show(dest)}")

    if not inline:
        assets = outdir / "assets"
        assets.mkdir(parents=True, exist_ok=True)
        # drop anything no longer referenced so the folder can't accumulate
        keep = {a.name for a in used}
        for stale in assets.iterdir():
            if stale.name not in keep:
                stale.unlink()
                print(f"  removed stale asset {stale.name}")
        total = 0
        for a in sorted(used):
            shutil.copyfile(a, assets / a.name)
            total += a.stat().st_size
        print(f"  {total/1e6:6.2f} MB  {len(used)} assets -> {show(assets)}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--inline", action="store_true",
                    help="self-contained single files (for Claude artifacts)")
    ap.add_argument("outdir", nargs="?",
                    help="output directory (default: public/preview)")
    args = ap.parse_args()

    outdir = pathlib.Path(args.outdir) if args.outdir else ROOT / "public" / "preview"
    if args.inline and not args.outdir:
        sys.exit("--inline needs an output directory; refusing to overwrite public/preview")

    print(f"building {'inline' if args.inline else 'external'} -> {outdir}")
    build(args.inline, outdir)


if __name__ == "__main__":
    main()
