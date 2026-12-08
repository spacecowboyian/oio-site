# OIO Racing Website

A lightweight, content-driven website for outsideinsideoutside.com / oioracing.com built with Astro 6.

## Features

- **Auto-updating content** from YouTube and Instagram
- **SEO optimized** with OpenGraph, Twitter Cards, and sitemap
- **Responsive design** with mobile-first approach
- **Fast performance** using Astro's static site generation
- **Merch store** generated from the Spreadshirt Public Shop API at build time
- **Sponsor visibility** with dedicated pages and CTAs
- **Pitware blog** with static Sanity-backed posts and an editor-managed featured post

## Tech Stack

- **Framework:** Astro 6
- **Styling:** Tailwind CSS 4
- **APIs:** YouTube Data API v3, Instagram Basic Display API
- **E-commerce:** Spreadshop / Spreadshirt Public Shop API
- **Hosting:** Vercel or Netlify (recommended)

## Quick Start

### Prerequisites

- Node.js 18+ (20+ recommended)
- pnpm (or npm)

### Installation

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview
```

## Configuration

### Racing results review

`src/data/racing-results.json` is a source archive, not a public roster. Its raw
records may include non-members. `src/data/racing-verification.json` records the
public team roster/image evidence, individually reviewed season award markers,
reviewed events, and source corrections. `src/lib/racingResults.ts` is the
shared public projection for Schedule and the preserved year routes.

Before adding a season highlight, check the official standings linked in the
archive, record the driver/class/position marker in the review ledger, confirm
membership, and reuse an already-public approved image. A first-place season
standing is distinct from a published `T` trophy marker. Event wins and event
`T` markers must never establish season awards. The cited 2024 rallycross page is
an October snapshot, so its season awards remain withheld. Missing standings and
event sources stay unpublished rather than being reconstructed. New archive
events require an explicit entry in `reviewed_events` before they can appear.
Final Kansas Region standings for 2018, 2019, 2020, and 2025 and three moved
event-source URLs were recovered through the region's public results archive.

Run `pnpm exec tsx --test tests/racingResults.test.ts` for results regressions.
Before release, also check Schedule, all year links, official source links,
desktop/phone layouts, and the production build.

### 1. Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Add your API credentials:

```env
# YouTube Data API
YOUTUBE_API_KEY=your_youtube_api_key_here
YOUTUBE_CHANNEL_ID=your_channel_id_here

# Instagram Basic Display API
INSTAGRAM_ACCESS_TOKEN=your_instagram_access_token_here
```

### 2. Getting API Keys

#### YouTube Data API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **YouTube Data API v3**
4. Create credentials (API Key)
5. Find your channel ID: Visit `youtube.com/@oioracing` and view page source, search for `channelId`

#### Instagram Basic Display API

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create an app and add Instagram Basic Display
3. Generate a long-lived access token
4. Add token to `.env`

### 3. Site Configuration

Update `astro.config.mjs` with your domain:

```js
export default defineConfig({
  site: 'https://outsideinsideoutside.com',
  // or 'https://oioracing.com'
});
```

## Project Structure

```
/
├── public/
│   ├── robots.txt
│   └── favicon.svg
├── src/
│   ├── layouts/
│   │   └── BaseLayout.astro       # Main layout with nav/footer
│   ├── lib/
│   │   ├── youtube.ts             # YouTube API integration
│   │   └── instagram.ts           # Instagram API integration
│   ├── pages/
│   │   ├── index.astro            # Homepage
│   │   ├── videos.astro           # Videos page
│   │   ├── schedule.astro         # Schedule page
│   │   ├── sponsors.astro         # Sponsors page
│   │   ├── merch.astro            # Merch/store page
│   │   └── contact.astro          # Contact page
│   └── styles/
│       ├── apex/                  # Vendored Apex tokens.json + SOURCE.json (pinned commit)
│       └── global.css             # Tailwind theme mapped onto Apex tokens
└── astro.config.mjs
```

## Merch store

The store is generated at build time from the Spreadshirt Public Shop API
(Spreadshop `477761`). Spreadshirt stays the backend for product data, cart,
checkout, production and shipping; this site is the brand and browsing layer.

```bash
pnpm sync:merch     # rewrites src/data/merch/catalog.json
```

Needs `SPREADSHIRT_API_KEY` in `.env` (see `.env.example`). The key is read only
by the sync script at build time and never reaches the browser or the bundle.

### How it is curated

| File | What it decides |
|---|---|
| `src/data/merch/lineup.json` | The products OIO sells — one design on one blank |
| `src/data/merch/overrides.json` | Which designs are published, and their OIO name, blurb and collection |
| `src/data/merch/catalog.json` | Generated. Do not hand-edit |

Spreadshop lists 120+ printable blanks per design. Merchandising all of them
reads as a catalogue dump, so the lineup is a short curated list; everything
else stays purchasable on Spreadshop but is not surfaced here. Designs default
to unpublished, and overrides are keyed by `ideaId` so a rename in the Partner
Area cannot reshuffle the storefront.

### Two things that will bite you

- **Ink colour is fixed per sellable**, encoded as `CxRRGGBB` in `vpKey`. Garment
  colour is selectable; print colour is not. "White design on a black shirt" is a
  different blank, not a colour pick — use `lineup.byDesign[ideaId].swap`.
- **Size runs vary per colourway.** The same blank stocks different sizes in
  different colours, so the sync stores a `sizesByAppearance` matrix and the
  product page re-derives sizes whenever the colour changes.

Checkout hands off to Spreadshop via `<slug>-A<ideaId>` deep links; any slug
resolves and redirects to the canonical one.

### Site-to-shop measurement plan — 2026-12-07

The checked-in `/merch/` markup has 25 Spreadshop handoff links; each link's
design and sellable IDs match an entry in the generated catalog. The featured
links are [Toyota TEQ](https://oioracing.myspreadshop.com/toyota+teq+logo-A68a55cb6b0c760220d45f885?productType=175&sellable=AbdBMvrQ8rsD4mL55mzN-175-7&appearance=154)
and [Datsun Honey Bee](https://oioracing.myspreadshop.com/datsun+honey+bee-A5d89f19b162c5f464e875bc1?productType=812&sellable=N0Qw57VA9XcVmand5r0p-812-7&appearance=388).
This verifies the source links against the catalog, not their live response:
the shop host could not be resolved from the review environment, so confirm
both pages manually from `/merch/` on a network that can reach Spreadshop before
launch. Do not place an order as part of this check.

| Measure | What it means | No-cost baseline method and current status |
|---|---|---|
| Site clicks | A click on a merch link from this site; it does not prove the store loaded. | This repo emits no click events. If existing host analytics provide aggregate outbound-click counts, record those for a fixed date range; otherwise report **not measured**. Do not infer clicks from page views. |
| Store visits | Visits recorded by Spreadshop, independent of where they came from. | Check the free Spreadshop shop report for visits and referrers, if available, and record its date range and definitions. If unavailable, report **not available**; a click is not a visit. |
| Confirmed sales | Orders Spreadshop reports as paid or completed. | Use Spreadshop's order report for the same date range. Report store sales separately; without a verified attribution report, do not claim those orders came from this site. |

No baseline counts have been collected. For any future baseline, record only
aggregate counts and date ranges; use no paid analytics, cookies, pixels, or
visitor-level identifiers. Do not add tracking parameters unless Spreadshop
confirms that it supports and reports them. This plan adds no measurement code
and does not publish the site.

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in [Vercel](https://vercel.com/)
3. Add environment variables in Vercel dashboard
4. Deploy

### Netlify

1. Push code to GitHub
2. Import project in [Netlify](https://www.netlify.com/)
3. Build command: `pnpm build`
4. Publish directory: `dist`
5. Add environment variables in Netlify dashboard
6. Deploy

The build uses Netlify's `CONTEXT`: `deploy-preview` and `branch-deploy`
replace the built robots file with `Disallow: /` and add a site-wide
`X-Robots-Tag: noindex, nofollow` header via `dist/_headers`. Production and
ordinary local builds instead use `public/robots.txt` and do not add that
header. Do not set `CONTEXT` manually in Netlify or override the build command
to bypass `pnpm build`. Keep review deploys private where possible; robots
rules are not access control. A manual preview upload must be built with
`CONTEXT=deploy-preview pnpm build`; never upload that artifact to production.
The production Netlify URL and custom domain serve the same production
artifact, so use a deploy preview rather than the production URL for public
review.

Before cutover, build the merged source and check `dist/robots.txt` allows
crawling and points to `https://oioracing.com/sitemap-index.xml`, the sitemap
index and its child sitemap URLs use that origin, and `dist/_headers` does not
contain a review-only noindex rule. Check a review deploy's `/robots.txt` and
response headers for the disallow and noindex rules, for example
`curl -fsS "$REVIEW_URL/robots.txt"` and `curl -fsSI "$REVIEW_URL/"`.
After making the intended production deploy public, check the actual visitor
responses, not just files:

```bash
curl -fsS https://oioracing.com/robots.txt
curl -fsS https://oioracing.com/sitemap-index.xml
curl -fsSI https://oioracing.com/
curl -fsSI https://oioracing.com/robots.txt
curl -fsSI https://www.oioracing.com/
curl -fsS https://oioracing.com/ | grep -i 'noindex'
```

Verify the sitemap URLs are canonical HTTPS URLs, production responses have no
`X-Robots-Tag: noindex` or robots meta noindex (the last command should find
no matches), and `www` redirects to the intended canonical host. Also inspect Netlify dashboard-level headers and
visibility: settings or a previously uploaded artifact can override what the
source build intends. Before DNS changes, run the same checks against the
production Netlify visitor URL; after DNS and certificate issuance, repeat them
on both custom-domain hosts with normal TLS verification. Follow the owner
approval, sequencing, and rollback plan in issue #21; do not change DNS as part
of these checks.

### Daily Rebuilds

Both Vercel and Netlify support scheduled builds to keep YouTube/Instagram content fresh.

**Vercel:** Use Vercel Cron Jobs
**Netlify:** Use Build Hooks with external cron service

## Development

```bash
# Start dev server with hot reload
pnpm dev

# Build for production
pnpm build

# Preview production build locally
pnpm preview

# Type check
pnpm astro check
```

For phone review of a PR on Ian's tailnet, use the [phone review workflow](docs/phone-review.md).

## Customization

### Brand tokens (Apex)

Every brand value (color, type, shape, spacing, motion) comes from the Apex design system, [spacecowboyian/oio-apex](https://github.com/spacecowboyian/oio-apex) `packages/tokens/tokens.json`. Don't add local hex values, font sizes, or radii.

- `src/styles/apex/tokens.json` is the vendored copy, pinned to the commit recorded in `src/styles/apex/SOURCE.json`. Never edit it by hand.
- `pnpm sync:apex [ref]` re-vendors it from a branch, tag, or SHA (default `main`, requires `gh`).
- `scripts/build-apex-css.mjs` generates `public/apex/tokens.css` (`--apex-*` variables). It runs on every `pnpm dev` and `pnpm build`, and the output is gitignored.
- `src/styles/global.css` maps Tailwind's theme onto those variables (`bg-surface`, `text-steel-light`, `border-line`, `text-h3`, …). Tailwind's default palette, radii, and shadows are cleared, so `bg-zinc-*` or `rounded-lg` generate nothing.
- The homepage template (`src/templates/oio-site.html`) links `/apex/tokens.css` and uses the `--apex-*` variables directly.

If the site needs a brand value Apex lacks, add the role to oio-apex first, then sync.

### Content

- **Homepage hero:** Edit `src/pages/index.astro`
- **Navigation:** Edit `src/layouts/BaseLayout.astro`
- **Footer:** Edit `src/layouts/BaseLayout.astro`
- **Pitware authoring and publishing:** See [`docs/pitware.md`](docs/pitware.md)

### Mock Data

When API credentials aren't configured, the site uses mock data for development. See:
- `src/lib/youtube.ts` - `getMockVideos()`
- `src/lib/instagram.ts` - `getMockPosts()`

## Performance

Built site achieves:
- ✓ Lighthouse score 90+ (all categories)
- ✓ Page load time <2 seconds
- ✓ Mobile-responsive across all breakpoints
- ✓ Optimized images with lazy loading
- ✓ Minimal JavaScript bundle

## SEO Features

- ✓ OpenGraph meta tags
- ✓ Twitter Card metadata
- ✓ Auto-generated sitemap
- ✓ robots.txt configured
- ✓ Semantic HTML5 structure
- ✓ Descriptive alt text
- ✓ Fast Core Web Vitals

## License

Copyright © 2026 OIO Racing. All rights reserved.

## Support

For issues or questions:
- Check the [Astro documentation](https://docs.astro.build/)
- Review API documentation for [YouTube](https://developers.google.com/youtube/v3) and [Instagram](https://developers.facebook.com/docs/instagram-basic-display-api)
