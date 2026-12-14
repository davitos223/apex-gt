# APEX GT

A browser time-trial game with the Lamborghini Temerario GT3. Pick a braking point, ease the car into the corner, then see how early you can get back on the throttle. Chase your ghost, beat your sectors and climb your own leaderboard.

**[Play APEX GT in your browser](https://davitos223.github.io/apex-gt/)** · [Car viewer](https://davitos223.github.io/apex-gt/lab.html)

## Circuits

| Circuit | Length | Character |
| --- | --- | --- |
| Glenmore Park | 2.36 km | Parkland circuit: downhill Mill Bend, a dip and kink, the long uphill Larches, a hilltop hairpin, a long downhill left, the Chase chicane and Lodge |
| Ridgeway Ring | 3.63 km | Ardennes-style circuit in Spa's order: La Source in a dip, the Eau Rouge plunge and Raidillon climb, Kemmel to Les Combes at the summit, Malmedy, Rivage, Pouhon, Fagnes, Stavelot at the low point, Blanchimont and the Bus Stop |

Both run forward or reversed, in clear, golden-hour, overcast or damp conditions (damp has less grip and its own leaderboard).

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
- `src/circuit.js`: renderer, sky, lighting, conditions, ghost, skidmarks, smoke, post-processing.
- `src/race.js`: game loop, input, HUD, sectors, delta, leaderboard, settings.
- `tools/blender/build_ridgeway.py`: Blender script that models the Ridgeway scenery (pits, tower, grandstands, bridges, marshal posts, farms, wind turbines) into `public/ridgeway-props.glb`. Rebuild with `npm run build-props` (needs `blender` on PATH).
- `tools/design-track.mjs`: checks a layout (clearances, gradients) and draws the sketch.
- `tools/fit-layout.mjs`: nudges a draft layout's lengths, angles and radii until it closes cleanly.

The car model is compressed with meshopt and WebP (36 MB → 9 MB). Run `npm run compress-model` against the original GLB to rebuild it.

## Asset permissions

The car model, audio and artwork are used with permission for this game. Model: [BMW'S Lost Proxy on Sketchfab](https://sketchfab.com/3d-models/lamborghini-temerario-gt3-f2ef014ab11f4f33b27042a2abcde5f8), CC BY 4.0.
