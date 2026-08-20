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
  cutout/         Swift tools for masking a subject out of a photo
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

`design/cutout/` holds two Swift tools built on Vision:

- `cutout.swift` — foreground instance mask. Good when the subject is clearly
  the foreground; on Shawn's photo it grabbed the whole car.
- `person.swift` — person segmentation. Isolates people specifically, but
  excludes anything they're holding (Shawn's helmet had to be merged back in).

Shawn's shot needed one extra step worth remembering: her black t-shirt and
the black car are near-identical pixels, so segmentation lost her shoulder and
torso. Running it against a shadow-lifted copy of the frame (gamma ~0.32)
makes that edge legible; the resulting mask is then applied to the untouched
pixels.
