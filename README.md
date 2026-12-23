# Loam

A zero-build, offline-friendly 3D mountain bike simulator and bike lab built with Three.js, featuring real US trail geometry and elevation data.

Play it at **https://loam.roytown.net**

## Quick start

Requires Node.js (no install or build step needed).

```bash
node server.cjs
```

Open http://127.0.0.1:27583/ in a browser with WebGL enabled.

## Included trails

Real US Forest Service downhill sections paired with Mapzen / AWS Terrain Tiles elevation grids:

- **Corral Trail** — South Lake Tahoe, CA (Granite & pine)
- **Third Divide** — Downieville, CA (Deep forest)
- **Tiddlywinks** — Bend, OR (High desert)
- **Freund Canyon** — Leavenworth, WA (Canyon loam)

Vegetation, trail surface detail, dust, equipment visuals, and bike ratings are procedural. Not for navigation.

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Start / pause | `Enter` or `Space` | Bottom button / Menu |
| Pedal / brake | `W` / `S` or `↑` / `↓` | `RT` / `LT` |
| Steer | `A` / `D` or `←` / `→` | Left stick |
| Change camera | `C` or `1`–`4` | Bumpers |
| Preload / bunny-hop | `Shift` or `J` (hold & release) | `L3` |
| Brass bell / mute | `H` / `M` (or header buttons) | — |
| Cycle lighting | `L` | — |
| Look around | Drag | Right stick |
| Bike lab | `B` | Top button |
| Trail atlas | `T` | Left button |
| ¼× Focus mode | `F` | Select / View |
| Retry focus mark | `R` | Left button (in Focus) |
| Swap bike & retry | `G` | Right button (in Focus) |

## Bike lab

Compare how components change ride feel on the exact same corner using Focus mode (`F` to mark a spot, `B` to swap parts, `R` to retry, `G` to A/B against your previous bike):

- **12 part categories** (58 options): Frame, Fork, Shock, Wheels, Tires, Brakes, Gearing, Stem, Hubs, Bars, Saddle, Pedals
- **4 quick build presets**: Trail stock, Enduro shred, XC rocket, Bikepacker
- **14 visible accessories**: Water bottle, Bar roll, Trail light, Lucky duck, Mudguard, Front fender, Brass bell, Saddle bag, Frame bag, Tool strap, GPS unit, Rear rack, Handlebar basket, Race flag
- **Wrenching & tuning guides**: Expandable per-category how-to panel (difficulty, time, tools, swap steps, setup/torque notes, symptoms fixed) plus part-specific tips
- **Trail audio**: Zero-asset Web Audio API synth — hub-matched freehub buzz (36 / 48 / 120 POE / Silent clutch), dirt rolling rumble, skid scrape, brake bite, wind rush, hop/landing/bottom-out foley, and brass bell chime
- **Jumps, drops & airtime**: Deterministic procedural kickers, rollers, and cedar-lipped drops on every trail. The bike leaves the ground wherever the terrain falls away faster than gravity, launches at the real ground speed, and rebounds on its suspension after landing, with subtle tail whip, landing dust bursts, camera shake, and bottom-out feedback
- **Visual customization**: PBR frame finishes (Gloss, Satin, Matte, Metallic), 7 graphics patterns, fork finish, tire sidewalls, rim accents, rider jersey & helmet colors, and 5 live trail lighting moods (Morning, Midday, Golden, Overcast, Dusk)

## Regenerating trail data

`rides.json` is already bundled so the app runs completely offline. To rebuild it from USFS and AWS Terrain Tiles:

```bash
uv run --with pillow pack.py
```

Run it in an empty directory (it refuses to overwrite an existing `rides.json`).

## Checks

Run the zero-dependency sanity check (requires Node.js 22+):

```bash
node check.mjs
```

## Deploying

The live site is Firebase Hosting, project `loam-town` (also at https://loam-town.web.app). There is no build. The checks run first, and only the files listed in `firebase.json` go up:

```bash
firebase deploy --only hosting --account <personal-account>
```

A new file the game loads goes in both `server.cjs` and `firebase.json`.

## Credits & license

- Code: [MIT License](LICENSE)
- 3D engine: Three.js bundled locally ([THREE-LICENSE.txt](THREE-LICENSE.txt))
- Trail lines: US Forest Service National Forest System Trails
- Elevation grids: Mapzen / AWS Terrain Tiles (including USGS data)
