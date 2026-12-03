#!/usr/bin/env bash
set -euo pipefail

# OIO homepage loop. Source footage lives on the LaCie event drive.
# See docs/video-edits/hero-loop.md for the shot list and verification notes.
source_root=/Volumes/LaCie/working/kcrx-e6/DRONE
work_dir=$(mktemp -d)
trap 'rm -rf "$work_dir"' EXIT

render_segment() {
  local source_file=$1 start=$2 duration=$3 number=$4
  ffmpeg -hide_banner -loglevel error -ss "$start" -i "$source_file" \
    -t "$duration" -vf 'fps=30,scale=1280:720:flags=lanczos' -an \
    -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p \
    -y "$work_dir/$number.mp4"
}

render_segment "$source_root/Ryan/MG_001.mov" 15.5 2.233333 01
render_segment "$source_root/Ian/Fit_grey_001.mov" 26.733 2.0 02
render_segment "$source_root/Ryan/MG_003.mov" 17.983 2.2 03
render_segment "$source_root/Ian/Fit_grey_002.mov" 25.75 2.0 04

for number in 01 02 03 04; do
  printf "file '%s.mp4'\n" "$number"
done > "$work_dir/segments.txt"

ffmpeg -hide_banner -loglevel error -f concat -safe 0 \
  -i "$work_dir/segments.txt" -c copy -movflags +faststart \
  -y "$work_dir/loop-720-master.mp4"

ffmpeg -hide_banner -loglevel error -i "$work_dir/loop-720-master.mp4" \
  -vf 'hqdn3d=2.5:2:4:3' -an -c:v libx264 -preset slow -crf 31 \
  -maxrate 2600k -bufsize 5200k -pix_fmt yuv420p -movflags +faststart \
  -y public/preview/assets/loop-720.mp4
