# Phone review over Tailscale

Use this for every OIO site PR that needs visual or visitor-flow review. It serves a local production build from the checkout being reviewed to devices on Ian's tailnet. The URL stays the same; the commit shown by `status` tells you which version is behind it. It does not deploy to the public site.

On Ian's Mac, in the worktree for the PR:

```sh
./scripts/review-tailnet.sh start
./scripts/review-tailnet.sh status
```

Open the printed HTTPS URL on a phone with Tailscale connected to the same tailnet. Review the homepage, `/merch/`, the changed route, and the actual product or checkout handoff without buying. Compare desktop and phone widths. For Pitware, check the index and each approved post after it exists. A build with no published posts cannot show a draft in this normal preview.

When the review is over:

```sh
./scripts/review-tailnet.sh stop
```

The script builds the current checkout, runs Astro preview under this Mac's user `launchd` session on `127.0.0.1:4321`, and uses tailnet-only Tailscale Serve on HTTPS port `8444`. It allows only this Mac's exact Tailscale hostname in Vite. It refuses to take over an occupied port or a Funnel route and never resets other Tailscale services. `stop` removes only the OIO route and its managed local preview service. The Mac must be awake and Tailscale connected while reviewing. After a Mac restart, run `start` again.

The current PR's generated site is distinct from local sample fixtures. Fixture content can demonstrate layouts, but does not establish that Sanity draft authoring or publishing works. Keep sample URLs clearly labeled and outside the public launch checklist.
