# Homepage hero loop edit record

Updated 2026-12-03. This is the edit used by the OIO homepage. The final export is `public/preview/assets/loop-720.mp4`, an 8.43-second silent, looping H.264 video at 1280 × 720 and 30 fps. It is about 2.8 MB. The prior 960 × 540 proxy remains in the repository for comparison.

## Source and sequence

All source files are 3840 × 2160 HEVC at 59.94 fps on `/Volumes/LaCie/working/kcrx-e6/DRONE/`. Times below are approximate frame matched in points in seconds; the export script specifies the exact values used.

| Order | Source relative to DRONE | Source in | Duration | Timeline in |
| --- | --- | ---: | ---: | ---: |
| 1 | `Ryan/MG_001.mov` | 15.500 | 2.233 | 0.000 |
| 2 | `Ian/Fit_grey_001.mov` | 26.733 | 2.000 | 2.233 |
| 3 | `Ryan/MG_003.mov` | 17.983 | 2.200 | 4.233 |
| 4 | `Ian/Fit_grey_002.mov` | 25.750 | 2.000 | 6.433 |

The shots play at normal speed. Each is scaled to 1280 × 720 with Lanczos, no crop, and audio is removed. The final pass applies light temporal and spatial denoising (`hqdn3d=2.5:2:4:3`) before H.264 encoding at CRF 31 with a 2600 kb/s cap and fast start. The site darkens the video with a CSS overlay; the export itself is not darkened.

Run `bash scripts/render-hero-loop.sh` from the repository root while the LaCie drive is mounted. The script produces the final file. The source footage should also be backed up separately; no backup location was verified in this pass.

Verification: compared frames from all four shots and the cut order against the previous proxy; the new render closely matches but is not frame identical. Confirmed 1280 × 720, 30 fps, 8.43 seconds, H.264, and silent playback. Published location: `oioracing.com` homepage when the site deployment and domain certificate complete.
