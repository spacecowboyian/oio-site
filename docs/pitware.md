# Pitware authoring and publishing

Pitware is generated as static Astro pages from the public `production` dataset in the existing Geoffrey Sanity project (`mxtdl2ha`). Its documents use the separate `pitwarePost` and `pitwareSettings` types; Geoffrey's `buildLog` and `siteSettings` records and source repository are unchanged. The Studio schema and post fields live in this repository under `sanity/`.

Editors use the separate [Pitware — OIO Racing Studio](https://oio-pitware.sanity.studio/), deployed as its own Sanity app. It shows Pitware posts and settings, while the Geoffrey Build Log remains in its own Studio. Both apps use the existing project and dataset; no additional Sanity project, dataset, or paid plan was created. The app ID is pinned in `sanity/sanity.cli.ts` so later Studio deploys update this app.

## Run the authoring Studio locally

```sh
cp sanity/.env.example sanity/.env
pnpm --dir sanity install
pnpm studio
```

Sign in to Sanity with an account that already has write access to the project (Ian uses GitHub sign-in). This repository contains no Sanity token or other credential. Local development does not publish content. A future Studio code update uses `pnpm --dir sanity exec sanity deploy --schema-required --url oio-pitware` after review; it updates the separate Pitware app, not Geoffrey's Studio.

Create a **Pitware Post** for each approved article. A post needs a title, slug, publication date, and body. Excerpt, topic tags, images (required alt text and optional captions), supported YouTube/Vimeo videos, and links are optional. The **Earlier Pitware posts** field can link to existing posts.

Open **Pitware Settings** and select the featured post there; this is a single reference, so editors do not need a code change to change the selection. Once the approved OIO Shop Shelf post is ready, select it for launch. No featured post is selected by this infrastructure change.

## Static site behavior

The Astro build uses a read-only Sanity client and the `published` perspective. Drafts are excluded from both the index and generated post routes. Published posts are ordered by publication date (newest first); a selected featured post is rendered first and omitted from that list. With no valid featured selection, every published post appears in the normal newest-first list.

`pnpm build` fetches public content at build time and emits `/pitware/` plus one stable `/pitware/<slug>/` page per published post. Optional `PUBLIC_SANITY_PROJECT_ID` and `PUBLIC_SANITY_DATASET` build variables can override the non-secret defaults (`mxtdl2ha` and `production`).

## Launch checklist

Before a Pitware release, approve the posts in issues #29, #30, and #31, publish all three, and select OIO Shop Shelf in Pitware Settings. Verify the 5 Highway ZIP from a signed-out session. Build the site after publication so the static archive and post routes include the approved content, then check the public pages and project links. A Studio content change alone does not rebuild the static site.
