#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
node prepare.cjs
cd build
node clock.cjs
python3 ../title.py
python3 ../sound.py
python3 ../replay.py 0 684 1920 1080 24
bash ../encode.sh 684 SoHo-After-Dark.mp4
python3 ../qc.py SoHo-After-Dark.mp4
