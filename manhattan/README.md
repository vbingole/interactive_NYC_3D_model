# Manhattan · City in Motion 5.1

Open Manhattan.html locally in a WebGL 2 browser. The 29 MB file includes all maps, 3D assets, the subway explorer and the original SoHo cutaway. Outgoing links are optional.

Drag left or right to rotate around the current target. Drag up or down to tilt. Use the Rotate and Pan buttons beneath the compass to switch modes. Option-drag (Alt on Windows) or middle-drag pans temporarily. Shift-drag or right-drag rotates in either mode. On a trackpad, swipe sideways to turn in Rotate mode or move horizontally in Pan mode. Scroll vertically, pinch or use + and − to zoom. Click a building to view available map details or orbit it. Click a label to fly to it.

| Key | Action |
| --- | --- |
| Q / E | Rotate left / right |
| Arrow keys | Pan |
| Shift + arrows | Rotate or tilt |
| N | Face north |
| S | Go to Spring Street and Lafayette Street |
| M | Open the subway network near the camera target |
| I | Nearby places and the closest suitable street view within 1 km |
| D | Day or night |
| P | Change traffic and pedestrian speed, including pause |
| 1 / R | Whole island / harbor |
| T / A | Tour / orbit |
| V / L | Saved views / layers |
| H / F | Hide controls / full screen |
| / | Search streets, places and named venues |
| Esc | Stop the camera and dismiss panels |

[Download the 30-second trailer](https://github.com/vbingole/interactive_NYC_3D_model/raw/refs/heads/main/media/Manhattan-City-in-Motion.mp4) or [rebuild the film](film/).

## Local verification for 5.1

The five automated suites passed. The control tests cover 34 saved views, mode switching, pitch limits, keyboard navigation, interrupted drags, pointer capture, and simulated pinch and twist events. The traffic test runs two simulated minutes at Spring and Lafayette.

In the local WebGL preview, a drag changed the arch bearing from 33° to 68° while the center stayed at 40.7312° N, 73.9971° W. Pan moved the center independently. The compass reset the bearing to 0°. The ride test followed the 6 from Spring St to Bleecker St and returned to the same street camera. Desktop and two phone orientations were checked in the preview. Physical touch hardware and other browsers still need device testing.

The help panel shows measured rendering speed. Samples at 1280 × 720 included 48 fps during a daylight orbit and 25 fps on the full island. Stationary city rendering is capped near 30 fps. Performance depends on the browser, GPU, view and display size.

## Landmark review

Press / and search for **Washington Square Arch**. Choose **Other side** to look through the opening toward the fountain. The Washington Square Park view has a **View arch** shortcut. For the tower close-up, search for **Brooklyn Bridge arches**. Also try Manhattan Bridge Arch, Seaman-Drake Arch, Grand Central Terminal, Saint Patrick’s Cathedral, Flatiron Building, Guggenheim Museum, The Oculus, 9/11 Memorial, Vessel and Yankee Stadium.

The model replaces selected map extrusions with original meshes. The Washington Square Arch model uses a 9.14 m clear width, 14.33 m opening height and 22.4 m overall height. Statues, ornament, fountain jets, trusses, flag details, stadium seating and the subway interior remain approximations. Architectural references include the [Washington Square Arch](https://en.wikipedia.org/wiki/Washington_Square_Arch), [Brooklyn Bridge engineering record](https://tile.loc.gov/storage-services/master/pnp/habshaer/ny/ny1200/ny1234/data/ny1234data.pdf), [Manhattan Bridge](https://www.nyc.gov/html/dot/html/infrastructure/manhattan-bridge.shtml) and [Seaman-Drake Arch](https://urbanarchive.org/city/ny/post/a566e895-e663-4274-8d88-1b09d4be67f1).

## Interpreting the checks

- `accuracy.json` summarizes the source comparisons. The model contains 177,035 outlines including parts. For 93,947, the overlap with one [NYC Building Footprints](https://data.cityofnewyork.us/d/5zhs-2jue) polygon was at least 72% of the combined area. The municipal extract covers six overlapping areas, excluding New Jersey and portions of the outer boroughs. This comparison evaluates the source outlines, before landmark replacements.
- The model uses city roof measurements for 585 previous estimates with at least 84% overlap. The building inspector shows the source. The remaining data includes 42,668 fallback estimates and 1,487 floor-count estimates. `height-review.csv` lists 478 height differences exceeding both 8 m and 24% of the city roof height. The map tag was retained for these cases. A roof and a spire can have different heights.
- `street-review.csv` compares 19,890 named surface road paths with the [NYC Street Centerline](https://data.cityofnewyork.us/d/inkn-q76z). For 14,262 paths, points at 15%, 50% and 85% of the path were all within 12 m of a city segment with the same normalized name. The 5,628 others include roads outside NYC, name variants, divided roads and possible map errors. Blank offsets indicate no name match. This test does not check lane counts, sign placement or missing streets.
- The map parser recovered 1,374 interior rings from map relations. The repaired plans include 1,378 interior rings in total. Roof triangulation uses [Earcut](https://github.com/mapbox/earcut) under the ISC license in EARCUT-LICENSE.txt.
- `tests/landmarks.cjs` checks duplicate geometry, probes openings in the generated triangles, compares triangulated roof area with polygon area, and tests the center sightline of 18 selected views at two camera distances. A clear sightline does not establish photographic accuracy.

## Subway

Press S and wait for Spring & Lafayette, then press M. Select the 6 at Spring St, choose the direction toward Pelham Bay Park and enter the platform. Select Ride train to see Bleecker St and Astor Pl. Drag to look around and scroll to zoom. Trackside and Platform return to fixed station cameras. Network returns to the map. Manhattan restores the previous city view.

The map lets you search by station, select a colored line, pan and zoom, select a stop, switch between services at a complex and reverse direction where possible. Pause freezes the subway simulation independently of the city. The original SoHo cutaway is available through Views, Spring Street, Enter SoHo.

## Rebuild

With the bundled assets, run `python3 build.py` in this directory. For automated checks, run `node tests/check.cjs`, `node tests/controls.cjs`, `node tests/landmarks.cjs`, `node tests/detail.cjs` and `node tests/traffic.cjs`. The latter exercises the real road graph, motion, signal cycle, geometry picking and instance generation with stubbed GL calls. Open the file in Chrome for a graphics check.

To refresh from the existing local cache, run these in order with Python 3, Pillow, NumPy and Shapely 2.

```
python3 tools/prepare.py ../../work/cache/city.tsv
python3 tools/shops.py ../../work/cache/city.tsv
python3 tools/signs.py ../../work/cache/qt6m-xctn.csv
python3 tools/city_sources.py
python3 tools/accuracy.py
python3 build.py
```

## Map and simulation limits

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via the [BBBike New York extract](https://download.bbbike.org/osm/bbbike/NewYork/), December 2026. Map database under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Building shapes include parts. Heights may come from tags, floor counts or fallback values. Some outlines are adjusted to accommodate building parts. Custom landmark meshes do not have the standard building inspector.
- [NYC DOT Street Sign Work Orders](https://data.cityofnewyork.us/d/qt6m-xctn), Manhattan records marked Current, December 2026. The optional DOT layer displays grouped records. Pole positions, crossings and lettering in the scene are illustrative. Check actual posted signs for current restrictions.
- Horizontal coordinates use a local metres approximation. Ground elevation is sampled at 32 m intervals and smoothed. Streets, bridge approaches and building bases can show small gaps or distortions on slopes. Façades, interior lighting, figures, shopfronts and many structural details are generated. Named venues are mapped points with approximate sign placement. Listings can be out of date.
- The local traffic simulation runs at 30 steps per simulated second, using straightest available continuations, speed-dependent headway and braking. It streams nearby road segments and swaps distant traffic for lights. Crossings use generated 48-second cycles. Pedestrians follow simplified paths and repeat. Intersection conflicts, temporary regulations and collisions are not fully simulated. Vehicle counts, lighting and signal timing are illustrative.

- MTA [station inventory](https://data.ny.gov/d/39hk-dx4f) and [NYCT static GTFS](https://www.mta.info/developers), downloaded December 2026. This build includes 496 station records including Staten Island Railway, 29 feed route IDs including shuttles and express variants, and 45 selected trip patterns. A station complex can have several records. The data is a snapshot. Service directions and trips are simplified, including reverse journeys along the same path. This is an independent visualization. Train positions, dwell times, signals, crowds and boarding are simulated. All stops, including elevated stations, share a representative underground platform and car interior. The subway map covers a larger region than the 3D surface.
- [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/) in Terrarium format, zoom 12. [Elevation source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) include USGS 3DEP and National Elevation Dataset. Elevation is an approximation.
- [Poly Haven](https://polyhaven.com/textures) CC0 photographs and normal maps for asphalt, pavement, masonry, concrete, grass and metal. Texture scale and façade materials are illustrative.
- [tevy.dev](https://tevy.dev/models) CC0-1.0 models, version 1, LOD 1. Yellow Taxi, City Taxi, Family Sedan, SUV, Delivery Van and Casual Walker. Near-field meshes use material colors, a decoded clothing texture, wheel pivots and sampled walk poses. The crowd reuses the same underlying character with variations. More distant actors use simpler models.
- [Three.js](https://threejs.org/) r160 is embedded for the subway scene under the MIT license. See THREE-LICENSE.txt. The WebGL 2 city renderer and station renderer run one at a time.

## Optional asset refresh

The bundled assets are sufficient to rebuild the reviewed file offline. To regenerate the new assets, use the project directory as your working directory. Run `python3 tools/download.py` to populate the shared cache. The downloader leaves existing downloads intact. Install the Three.js 0.160.0 npm package in `../../work/cache/v4/staging` for the offline mesh conversion. Run `python3 tools/geography.py`, then `node tools/actors.mjs`, then `python3 build.py`. Refreshing from newer feeds can change the station count, geometry and tests. Verify in a fresh Chrome tab with graphics acceleration enabled.
