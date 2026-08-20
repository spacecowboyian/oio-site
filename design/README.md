# design/

Sources for the standalone mockups served at `/preview/`. Nothing here is
part of the Astro build — Astro only copies `public/` into `dist/`, so this
tree is versioned but never deployed.

```
design/
  preview/        page templates + build script
  build-assets/   the 15 optimised files the templates actually reference
  art/
    illustrations/  full-res illustration masters
    anime/          anime-styled variants
    reference/      source photographs for the cutouts
```

## Building

```bash
python3 design/preview/build.py
```

Writes `public/preview/index.html`, `public/preview/team/index.html`, and
copies referenced assets to `public/preview/assets/`. Commit the result.

For a self-contained single file (Claude artifacts can't reference sibling
files), point `--inline` at a scratch directory:

```bash
python3 design/preview/build.py --inline /tmp/artifact-build
```

## Why assets are referenced, not inlined

The pages were originally built as one self-contained file with every image
base64'd inline. Base64 doesn't delta-compress, so each rebuild wrote a fresh
multi-megabyte blob: seven revisions of the homepage account for roughly
37 MB of this repo's history, and the roster page is 11.5 MB per revision.

Referencing assets keeps the HTML around 20 KB, so a CSS tweak costs 20 KB of
history. Each image is stored once and only re-stored when that image itself
changes. `--inline` still produces the single-file flavour when a target needs
it.

## Cutouts

Parker's and Shawn's portraits are photographs masked to transparent PNGs. The
tooling is **not** in this repo — it's general-purpose and lives as a Claude
skill at `~/.claude/skills/photo-subject-cutout/`, so it's usable from any
project. That skill documents the whole pipeline, including the shadow-lift
trick that was needed here: Shawn's black t-shirt against the black car is
near-identical pixels, so segmentation lost her shoulder and torso until it was
run against a gamma-lifted copy of the frame.

Source photographs are kept in `design/art/reference/`, so the cutouts can be
regenerated.
