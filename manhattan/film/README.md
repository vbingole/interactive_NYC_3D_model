# Manhattan · City in Motion

[Download the film](https://github.com/vbingole/interactive_NYC_3D_model/raw/refs/heads/main/media/Manhattan-City-in-Motion.mp4) · 30 seconds · 1920 × 1080 · 24 fps · stereo

The camera starts over New York Harbor at night. In daylight it passes the Statue of Liberty, Brooklyn Bridge and Washington Square Arch before dropping to Spring Street as the streetlights come on. A zoom into the subway network leads to the uptown 6 platform and a ride toward Bleecker Street. The camera returns above Central Park, circles the Empire State Building as night falls and pulls away across the East River.

## Rebuild the film on macOS

Use Python 3.9 or later with NumPy and Pillow, a WebGL 2 browser, the Helvetica Neue and Baskerville system fonts, and FFmpeg with libx264. Run these commands from this directory.

1. Run `python3 render.py` and open the printed local URL once. Leave the tab open until the page reports 720 frames complete. Stop the server with Control-C. For a quick framing check, `python3 render.py --proof` writes three samples per shot to `build/proof`.
2. Run `python3 score.py` to synthesize the music and train sounds.
3. Run `python3 encode.py` to export the MP4 and cover frame to `../../media`. This replaces the existing film and cover.

The loopback server adapts the checked-in HTML in memory. It adjusts render resolution, draws more of the distant skyline for the Liberty Island shot and exposes the subway cameras. The interactive file stays unchanged. The shot list in `film.js` uses frame numbers with exclusive end points. The 96 BPM score advances one beat every 15 frames. Timings for the location titles are in `encode.py`.

The city, passengers, traffic and transit are simulations. See the [model notes and credits](../README.md#map-and-simulation-limits) for the map, terrain and asset sources.
