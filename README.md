# Manhattan · City in Motion

[**Download the interactive city**](https://github.com/vbingole/interactive_NYC_3D_model/raw/refs/heads/main/manhattan/Manhattan.html) · [**Watch the 30-second trailer**](https://github.com/vbingole/interactive_NYC_3D_model/raw/refs/heads/main/media/Manhattan-City-in-Motion.mp4) · [Controls and technical notes](manhattan/README.md) · [Source](manhattan/src) · [Accuracy checks](manhattan/accuracy.json)

Explore Manhattan from the harbor to Inwood, with neighboring waterfronts, changing light, street traffic and a simulated subway ride. Download the 29 MB HTML file and open it in a WebGL 2 browser. It works offline.

[![Manhattan at night from New York Harbor](media/Manhattan-City-in-Motion.jpg)](https://github.com/vbingole/interactive_NYC_3D_model/raw/refs/heads/main/media/Manhattan-City-in-Motion.mp4)

[Behind the film](manhattan/film/) · 11 shots rendered from the model with an original stereo score.

Drag to rotate and tilt, scroll to zoom, or select **Pan** to move across the map. Press **D** for daylight, **S** for Spring Street, **M** for the subway and **T** for the guided tour. The 3D city uses mapped footprints, individually modeled landmarks and generated details. Traffic and transit are simulations.

The Manhattan project is in [manhattan/](manhattan/). The original SoHo project remains at the repository root.

---

# SoHo After Dark

[**Explore the interactive scene**](https://soho-after-dark.greyblanket32.chatgpt.site/) · [**Download the 1080p tour**](https://github.com/vbingole/interactive_NYC_3D_model/raw/refs/heads/main/media/SoHo-After-Dark.mp4) (MP4, 22 MB)

Watch a 6 train pull into Spring Street beneath a moving slice of Manhattan. Follow a yellow cab through the intersection, drop down to the platform, or play the 28.5-second camera tour and take over the view at any point.

[![Nighttime cutaway of SoHo and the Spring Street subway platform](media/SoHo-After-Dark.jpg)](https://soho-after-dark.greyblanket32.chatgpt.site/)

## Try it locally

Download or clone this repository and open `index.html` in a browser with WebGL 2 and hardware acceleration enabled. The page contains all 64 textures and the audio synthesizer. It works offline without a server or package installation. Sound starts muted.

| Action | Mouse, touch or keyboard |
| --- | --- |
| Rotate | Drag with one finger or use the arrow keys |
| Pan | Shift-drag, right-drag or drag with two fingers |
| Zoom | Scroll, pinch or press `+` / `-` |
| Overview, street, subway | `1`, `2`, `3` |
| Start or end the tour | `T` |
| Pause or resume | Space |
| Sound and automatic orbit | `M` and `A` |
| Hide controls and fullscreen | `H` and `F` |
| Reset the current view | Double-click or press `R` |

## How it works

The scene uses JavaScript, WebGL 2 shaders and the Web Audio API. The train brakes, dwells for nine seconds, then accelerates out of the station. Traffic follows a repeating signal cycle. The scene is an artistic interpretation of SoHo with scripted motion.

| Path | Contents |
| --- | --- |
| `index.html` | Self-contained interactive edition |
| `src/page.html` | Layout, interface and styles |
| `src/scene.js` | Geometry, shaders, lighting, motion and camera |
| `src/tour-controls.js` | Input, tour keyframes and synthesized sound |
| `src/textures.py` | Procedural texture generator |
| `tests/` | Control, motion, sound and camera regression tests |
| `film/` | Offline rendering, sound mixing and encoding scripts |

## Edit and test

With Node.js 18 or newer, edit the files in `src/` and run these commands from the repository root.

```sh
node build.cjs
node build.cjs --check
node tests/run.cjs
```

The default build reuses the embedded textures. To regenerate them from scratch, run `python3 src/textures.py` followed by `node build.cjs --textures`. This optional step uses Pillow, NumPy and macOS system fonts. The tests run with mocked browser and graphics APIs and compare the tour against 685 recorded camera positions. Open the page in a browser for a visual check.

## Render the film

The optional production scripts target Apple silicon macOS. They use Node.js, Python 3 with Pillow and NumPy, FFmpeg with libx264, ffprobe, macOS fonts and the ANGLE libraries bundled with Playwright Chromium Headless Shell. Set `ANGLE_DIR` if the libraries live outside the usual Playwright cache.

Run `bash film/render.sh` to generate a 1920 × 1080 H.264 film with stereo AAC audio at 24 fps. The script writes the video and intermediate files under `film/build/`. Allow at least 1 GB of free space. The scene and camera path are shared with the interactive edition.
