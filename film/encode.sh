#!/bin/bash
set -euo pipefail
n=${1:-684}
movie=${2:-SoHo-After-Dark.mp4}
ffmpeg -y -loglevel error -framerate 24 -start_number 0 -i reel/%05d.jpg -loop 1 -framerate 24 -t 3.25 -i type.png -i soho.wav \
 -filter_complex "[0:v]scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,eq=gamma=1.035:saturation=1.025[city];[1:v]format=rgba,fade=in:st=0.15:d=0.55:alpha=1,fade=out:st=2.31:d=0.72:alpha=1[sign];[city][sign]overlay=90:86:eof_action=pass:repeatlast=0,fade=out:st=27.92:d=0.58,format=yuv420p[film]" \
 -map "[film]" -map 2:a -frames:v "$n" -fps_mode cfr -c:v libx264 -preset medium -threads 5 -profile:v high -level:v 4.1 -pix_fmt yuv420p -crf 17.5 -maxrate 15M -bufsize 24M -g 48 -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
 -c:a aac -ar 48000 -b:a 192k -af volume=2.8dB -t 28.5 -movflags +faststart -metadata title="SoHo After Dark | Spring St" -metadata comment="An original, real-time 3D diorama of Manhattan, rendered as a continuous camera move." "$movie"
