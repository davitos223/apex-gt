# APEX GT

A browser time-trial game with three GT3 cars: the Lamborghini Temerario GT3, the Porsche 911 GT3 R (992) and the Ferrari 296 GT3. Pick a braking point, ease the car into the corner, then see how early you can get back on the throttle. Chase your ghost, beat your sectors and climb your own leaderboard.

**[Play APEX GT in your browser](https://davitos223.github.io/apex-gt/)** · [Car viewer](https://davitos223.github.io/apex-gt/lab.html)

## Circuits

| Circuit | Length | Character |
| --- | --- | --- |
| Glenmore Park | 2.36 km | Parkland circuit: downhill Mill Bend, a dip and kink, the long uphill Larches, a hilltop hairpin, a long downhill left, the Chase chicane and Lodge |
| Ridgeway Ring | 3.63 km | Ardennes-style circuit in Spa's order: La Source in a dip, the Eau Rouge plunge and Raidillon climb, Kemmel to Les Combes at the summit, Malmedy, Rivage, Pouhon, Fagnes, Stavelot at the low point, Blanchimont and the Bus Stop |
| Koyama Speedway | 4.25 km | After Fuji: a 1.1 km straight, TGR hairpin, 100R, Advan, 300R, Dunlop and the twisty climb to Panasonic, with a volcano on the horizon |
| Les Pins Endurance | 7.16 km | After Le Mans: Dunlop, the Esses, Tertre Rouge, the Mulsanne and its chicanes, Indianapolis, Arnage, the Porsche Curves and the Ford chicanes |
| Autodromo del Santerno | 4.89 km | Traced from Imola (anticlockwise) |
| Autódromo da Lagoa | 4.29 km | Traced from Interlagos (anticlockwise) |
| Hill Country Circuit | 5.47 km | Traced from COTA (anticlockwise) |
| Al Rimal International | 5.39 km | Traced from Bahrain, desert scenery |
| Pearl Coast Circuit | 5.42 km | Traced from Lusail, desert scenery |

Every circuit runs in its real direction (reverse is optional), in clear, golden-hour, overcast or damp conditions (damp has less grip and its own leaderboard).

The track is simulated live. A green track gains grip as rubber goes down over the first few laps. Slicks work best on a track around 35 °C, so a cold overcast surface or a scorching one gives a little less. **Changeable** conditions let cloud and rain come and go through the session. Rain soaks the track in seconds, and it takes minutes to dry, faster when the sun is out. The sky, rain and wet sheen on the road follow along, and a line under the lap timer shows the state, the track temperature and the current grip. Changeable runs keep their own leaderboard.

![Ridgeway Ring layout](docs/ridgeway-sketch.svg)

## Controls

| Input | Action |
| --- | --- |
| W / S | Throttle / brake (hold brake at a stop for reverse) |
| A / D | Steer left / right |
| Q / E | Shift down / up (M toggles auto / manual) |
| C | Change view: chase, far chase, bonnet, cockpit |
| T | Restart on a flying lap |
| R | Recover the car |
| G | Ghost on / off |
| Esc | Pause and settings |

Gamepads use the standard layout. Wheels and pedals can be bound in **Settings → Controls**, with sensitivity, dead zone and linearity. Phones get touch buttons and optional tilt steering.

## Cars

| Car | Engine | Character |
| --- | --- | --- |
| Lamborghini Temerario GT3 | Twin-turbo V8, 8,000 rpm | Big mid-range torque, neutral balance |
| Porsche 911 GT3 R (992) | Flat-six, 9,400 rpm | Rear weight bias: strong traction, light nose |
| Ferrari 296 GT3 | Twin-turbo 120° V6, 7,600 rpm | Mid-engine, short wheelbase: sharp turn-in, strong on the brakes |

Both are balanced to the same power at the wheels. Pick the car in the menu; best laps and ghosts are kept per car.

## Settings

- **Audio:** master volume.
- **Car:** rear wing low / medium / high (top speed against downforce).
- **Assists:** ABS and traction control (off, low, high), steering assist, braking hints, ghost.
- **Graphics:** low, medium, high (bloom), ultra (4K shadows).

## Development

Requires Node 22.

```sh
npm install
npm run dev        # http://127.0.0.1:5173/
npm run build      # production build in dist/
npm run sim        # headless autopilot laps on every track and direction
```

GitHub Actions builds and deploys `dist/` to GitHub Pages on every push to `main`.

### Project layout

- `src/handling.js`: track state, vehicle physics, collisions, run-off surfaces, braking reference.
- `src/dynamics.js`: engine, gearing, tyre slip curve, ABS, suspension.
- `src/layout.js`, `src/tracks.js`: circuit definitions (Ridgeway is built from straights and arcs that close automatically).
- `src/track.js`: procedural world (road, kerbs, gravel, barriers, trees, signage).
- `src/circuit.js`: renderer, sky, lighting, conditions and live weather, ghost, skidmarks, smoke, post-processing.
- `src/weather.js`: track rubber, temperature, rain and water simulation (grip multiplier for the physics).
- `src/race.js`: game loop, input, HUD, sectors, delta, leaderboard, settings.
- `tools/blender/build_ridgeway.py`: Blender script that models the Ridgeway scenery (pits, tower, grandstands, bridges, marshal posts, farms, wind turbines) into `public/ridgeway-props.glb`. Rebuild with `npm run build-props` (needs `blender` on PATH).
- `tools/design-track.mjs`: checks a layout (clearances, gradients) and draws the sketch.
- `tools/fit-layout.mjs`: nudges a draft layout's lengths, angles and radii until it closes cleanly.

The car model is compressed with meshopt and WebP (36 MB → 9 MB). Run `npm run compress-model` against the original GLB to rebuild it.

## Asset permissions

Porsche 911 GT3 R model: [MattDoesBlender on Sketchfab](https://sketchfab.com/3d-models/porsche-992-gt3-r-03ea07f7972648aa9350853b2a1a942a), CC BY-NC-SA 4.0 (non-commercial; derivatives under the same licence). Its engine sound is cut from onboard recordings supplied for this game (`tools/porsche_samples.py`). Rebuild the model with `npm run porsche-model` from the download unpacked in `porsche-src/`.

Ferrari 296 GT3 model: downloaded from vecarz.com (licence not stated in the download). Rebuild it with `npm run ferrari-model` from the zip unpacked in `ferrari-src/zip/`. Its engine sound and gearing come from a Paul Ricard onboard supplied for this game: dash speed and gear against engine pitch (`ferrari-src/truerpm.py`, `tools/ferrari_ricard.py`, `tools/ferrari_clean.py`).

Traced circuit outlines come from [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (MIT).


The car model, audio and artwork are used with permission for this game. Model: [BMW'S Lost Proxy on Sketchfab](https://sketchfab.com/3d-models/lamborghini-temerario-gt3-f2ef014ab11f4f33b27042a2abcde5f8), CC BY 4.0.
