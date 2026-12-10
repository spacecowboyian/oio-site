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
a non-final October snapshot; owner-attested awards are separately qualified for
preview, not treated as verified final standings. Missing standings and
event sources stay unpublished rather than being reconstructed. New archive
events require an explicit entry in `reviewed_events` before they can appear.
When `reviewed_event_drivers` restricts an event, only the listed members may
appear; `event_corrections` records source-supported changes to individual rows.
Final Kansas Region standings for 2018, 2019, 2020, and 2025 and three moved
event-source URLs were recovered through the region's public results archive.

#### Coverage status (review still open)

For 2026, the [source review from the official regional results pages](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7558451279)
checked Class/Final links on the four official indexes:
[KS RallyCross](https://www.ksscca.org/rallycross-schedule-and-results/),
[KS Autocross](https://www.ksscca.org/autocross-schedule-and-results/),
[KC RallyCross](https://www.kcrscca.org/our-racing/rallycross/rallycross-schedule-results/),
and [KC Autocross](https://www.kcrscca.org/our-racing/autocross/autocross-schedule-and-results/).
The 18 transcribed events and their individual sources are in
`src/data/racing-results-2026.json` and gated by `reviewed_events`. The agent
could not access the regional hosts; independent verification is still needed.
KC's schedule labels linked pages FINAL, while their Pronto template says
“UNOFFICIAL RESULTS (INFORMATIONAL ONLY)”. Event 2 and Event 8 use the dates
on their result pages, which differ from the schedule. March 22 displays only
the [three source-reviewed rows](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7558879911);
Ian's disputed official first place and archived seventh-place DNF correction
remain withheld pending reconciliation.
The uncertain May 3 and November 7 car spellings are omitted, and the November
15 No Time entry is not presented as a finish. No 2026 season awards are
confirmed. Separate region-reported provisional standings from four 2026 points
tables are displayed on `/2026/`, using the [KC RallyCross](https://www.kcrscca.org/results/rallyx/2026/RXFINAL26.html),
[KS RallyCross](https://www.ksscca.org/rallycross-season-points/),
[KC Solo](https://www.kcrscca.org/results/solo/2026/Season%20Points%20Thru%208.html),
and [KS Autocross](https://www.ksscca.org/autocross-season-points/) sources.
Their snapshots have different dates and coverage and are not synchronized or
year-end certified. Ian's KC RallyCross MR line is withheld because it depends on
the disputed March 22 finish. Direct source re-fetches remain unavailable in this
agent environment, so confirm the snapshots and remaining event/season coverage
before release.

The following matrix covers years/series represented in the existing event
archive plus 2026. **Reviewed** means standings were reviewed in the existing
ledger or an independent source audit, not that the completeness audit is finished.
**Unavailable** means the archive records no final source; it does not mean
there were no awards. **Not represented** is not a claim about actual events.
Source links below are standings links or the regional indexes.
Older sources could not be rechecked in this environment.
The [2019](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7558818663)
and [2020/2022](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7558742001)
KC RallyCross decisions use independently supplied source reviews. The 2022
points page was posted December 15; final status and eligibility remain
unconfirmed. Ian's PF and Ryan's MR rows lack trophy markers and appear below
the minimum events required by the [supplemental regulations](https://www.kcrscca.org/wp-content/uploads/2019/10/Supplemental-Regulations_v1.4_FINAL.pdf),
so no 2022 KC RallyCross awards are asserted.

The [independent 2022–2024 audit](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7567486921)
found the [2022 Kansas Solo final points](https://www.ksscca.org/wp-content/uploads/2023/01/solo2022__points.htm),
generated January 18, 2023, through the [Kansas Solo archive](https://www.ksscca.org/autocross-schedule-and-results/).
Ian (STH and STS, eighth in each), Ryan (CS tenth, STH fifth, and XP third),
and Keegan (HS thirteenth) appear without trophy markers; Richard, Miles, Hudson,
and Parker do not appear. No additional OIO season award is verified. Ian's KC Solo STX
`3T` remains in the ledger. For 2023, the reviewed KC Solo source records no
OIO awards and Ryan's KC RallyCross MR `1T` remains the only recorded award.
The [Kansas RallyCross archive](https://www.ksscca.org/rallycross-schedule-and-results/)
has no 2022–2024 season points table in the audit, and the Kansas Solo archive
has no 2023/2024 season table; event results cannot establish season awards.

The audit reports that the [KC RallyCross archive](https://www.kcrscca.org/our-racing/rallycross/rallycross-results-archive/)
describes 2012–2024 results and standings as complete. Its
[2024 points table](https://www.kcrscca.org/results/rallyx/2024/kcr_rallyx_championship_points.htm),
generated October 11 after seven listed events, lists Ian MR `2T` (450 points,
five scored events) and Ryan PF `2T` (270 points, three scored events); Miles MR
is fifth without `T`. A [subsequent correction](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7568772129)
reports that KC advertised December 8 as the final championship event on its
[RallyCross news page](https://www.kcrscca.org/category/rally-cross/), and its
[2024 annual meeting minutes](https://www.kcrscca.org/2024-annual-meeting-minutes/)
report eight events. The October table is therefore not final; do not apply a
seven-event eligibility threshold or treat its `2T` rows as final awards.

Separately, [Ian confirms](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7568987293)
second place in MR and recalls Ryan also received a second-place 2024 season
award. Ryan's PF class is supported by the interim table and recollection, not
independently verified final standings. The owner reports that the
[organizer's MotorsportReg listing](https://www.motorsportreg.com/events/kcrx-event-9-ray-rocks-offroad-resort-scca-kansas-city-rallyx-757984)
dates the December event December 7 and lists both as entries, while KC's
promotion says December 8; the results archive links only through E7, not a
December final. Registration is not evidence of a finish. Final post-December
standings or an official award roster, the applicable 2024 rules, and eligibility
remain to be verified; the two owner-attested cards are separate from verified
awards. The regional and
organizer hosts could not be independently accessed from this environment. The
public-results hold remains until the complete source and membership review is
finished.

The [owner's 2023 source review](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7568987293)
confirms Ian had no KC Solo or RallyCross season trophy. His four completed Solo
DS starts were April 30, June 18, August 27, and September 24; April 29 and
August 20 were DNS. The November 5 Halloweenie HCS finish is an event result,
not a season award. Event 7's date and Halloweenie were transcribed from this
review because the official results host was inaccessible here.

The [independent 2017 source review](https://github.com/spacecowboyian/oio-site/pull/53#issuecomment-7559503131)
located the championship points page through the [official KC RallyCross archive](https://www.kcrscca.org/2017-rallycross-events-results/).
Generated November 5, 2017 after the five listed events, it lists Ian Jennings
in Stock Front (SF), tied second (`2T`), with 170 points and scores in only two
event columns. This resolves the missing points-source gap, not award eligibility:
contemporary 2017 participation rules and membership/award evidence still need
verification. No season award is asserted from this candidate. The official
2017 KC Autocross archive also exists, but its year-end points remain unlocated.

| Year | KC Autocross | KC RallyCross | KS RallyCross | KS Autocross |
| --- | --- | --- | --- | --- |
| 2017 | Unavailable | [Points source reviewed: Ian SF 2T candidate; eligibility unverified](https://www.kcrscca.org/results/rallyx/2017/2017-kcrscca-rallycross-championship__points.htm) | Not represented | Not represented |
| 2018 | [Reviewed](https://kcrscca.org/results/solo/2018/2018.membership__points.htm) | [Reviewed](https://www.kcrscca.org/results/rallyx/2018/2018-RallyCross-Standings.htm) | [Reviewed](https://www.ksscca.org/wp-content/uploads/2018/12/rallyx2018__pointsfinal.htm) | Not represented |
| 2019 | [Reviewed](https://kcrscca.org/results/solo/2019/2019.membership__points.htm) | [Source reviewed: Ryan 1T](https://www.kcrscca.org/2019-rallycross-season-points/) | [Reviewed](https://www.ksscca.org/wp-content/uploads/2019/12/rallyx2019__pointsfinal.htm) | Not represented |
| 2020 | No championship recorded (COVID) | [Source reviewed: Ian and Ryan 1T](https://www.kcrscca.org/2020-rallycross-season-points/) | [Reviewed](https://www.ksscca.org/wp-content/uploads/2021/01/2020rx__points.htm) | Not represented |
| 2021 | [Reviewed](https://www.kcrscca.org/results/solo/2021/solochamp2021_points.htm) | [Reviewed](https://www.kcrscca.org/2021-rallycross-season-points/) | Unavailable | Not represented |
| 2022 | [Reviewed](https://www.kcrscca.org/results/solo/2022/2022solochamppoints.htm) | [Points source: no verified OIO award](https://www.kcrscca.org/2022-rallycross-season-points/) | [Final season source unlocated](https://www.ksscca.org/rallycross-schedule-and-results/) | [Reviewed: no verified OIO season award](https://www.ksscca.org/wp-content/uploads/2023/01/solo2022__points.htm) |
| 2023 | [Reviewed: no OIO awards recorded](https://www.kcrscca.org/results/solo/2023/2023ChampionshipPoints_points.htm) | [Reviewed](https://www.kcrscca.org/results/rallyx/2023/RallyCross_SeasonPoints.html) | [Final season source unlocated](https://www.ksscca.org/rallycross-schedule-and-results/) | [Final season source unlocated](https://www.ksscca.org/autocross-schedule-and-results/) |
| 2024 | [Reviewed: no OIO awards recorded](https://kcrscca.org/results/solo/2024/2024%20kcr%20solo%20championship__yep.htm) | [Non-final October snapshot; final awards unverified](https://www.kcrscca.org/results/rallyx/2024/kcr_rallyx_championship_points.htm) | [Final season source unlocated](https://www.ksscca.org/rallycross-schedule-and-results/) | [Final season source unlocated](https://www.ksscca.org/autocross-schedule-and-results/) |
| 2025 | Not represented | [Reviewed](https://www.kcrscca.org/results/rallyx/2025/2025_kcr_rally_championship_yep.htm) | [Reviewed](https://www.ksscca.org/wp-content/uploads/2025/12/kansas-rallycross-championship-2025__points.htm) | Not represented |
| 2026 | Awards unconfirmed | Awards unconfirmed | Awards unconfirmed | Awards unconfirmed |

Unavailable cells should be checked against the regional indexes above before
release. The roster gate remains in force; any newly discovered driver also
requires independent membership confirmation.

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
