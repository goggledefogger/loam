# Design

## Goal

Loam aims for the sweet spot between realistic mountain biking feel and approachable, fun play. Riders should be able to feel how tires, brakes, suspension, gearing, and cockpit changes alter the same real corner without needing a complex control scheme or a build pipeline.

## Principles

- **Real terrain first:** Downhill sections come from real USFS trail lines and USGS/Mapzen elevation grids (`rides.json`). Surface detail, boulders, logs, grass, trees, and dust are procedural so every ride stays lightweight and offline.
- **Zero build, zero external runtime dependencies:** Plain ES modules, a vendored `three.module.min.js`, and a tiny allowlisted Node static server (`server.cjs`). No bundler, no CDN calls, no API keys.
- **Earthy, stylized visuals:** ACES filmic tone mapping, directional shadows, soft radial dust puffs, and 5 live lighting moods (`Morning`, `Midday`, `Golden`, `Overcast`, `Dusk`) keep the scene cohesive and readable across desktop and mobile sizes.
- **Accessible physics with real tradeoffs:** Balance and trail following stay assisted by default so casual rides flow, while **Corner assist** can be toggled off in the Ride guide for manual entry-speed control. Skidding or running wide costs speed instead of abruptly ending the ride.
- **A/B feel via Focus mode:** Mark any section at quarter speed, swap parts in Bike lab, and bounce between the new build and the original bike on the same corner.

## Architecture

| File | Responsibility |
|---|---|
| `index.html` | App shell, HUD, Bike lab layout, Ride guide / Trail atlas dialogs |
| `style.css` | Container-query responsive styling, theme tokens, touch controls |
| `catalog.js` | Pure data (no Three.js): named-ID parts, wrenching guides & tips, trail feature curves, accessories, presets, lighting moods, shared physics constants, stats math, save migration |
| `input.js` | Keyboard, touch, and gamepad input polling |
| `main.js` | Renderer, cameras, Bike lab UI, dialogs, Focus mode, `localStorage` persistence |
| `bike.js` | Procedural 3D bike & rider rig, owned dynamic materials, shared headlight beam texture |
| `ride.js` | Fixed-step (`dt = 1/100`) physics, one spring-and-damper vertical model for ground and air, whip/preload/hop, berm support, steering & lean |
| `audio.js` | Procedural Web Audio API trail synthesizer (freehub POE buzz, dirt, skid, brake, wind, landings, brass bell) |
| `land.js` | Trail spline tracing, terrain/berm/kicker/drop mesh generation, foliage/log/rock instancing, lighting moods, dust pool |
| `pack.py` | Offline generator for `rides.json` from USFS ArcGIS + AWS Terrain Tiles |
| `server.cjs` | Minimal loopback static server (`127.0.0.1:27583`) with a strict file allowlist |

## Vertical model

`ride.js` keeps one chassis height `y` and vertical speed `vy` on a spring and damper, on every surface. Ground height is the smoothed trail plus kicker and drop features, and the wheels add the small bump noise on top. While the spring is compressed it pushes the bike up. Once the ground falls away faster than gravity and the spring can follow, the bike is simply in the air. There is no separate airborne flag to trigger.

- **Launch:** the bike leaves at whatever vertical speed the ground and spring give it, which is the real ground speed over the lip. Nothing is clamped. The old rule needed an impossible slope change between two steps before it would launch, so the bike felt glued to the trail.
- **Landing:** only the velocity into the landing slope is absorbed. The part along the slope carries on, and the rider's legs soak a share of the hit before the suspension sees it. A hard enough impact bottoms out the travel, which costs a little speed and fires the bottom-out feedback.
- **Rebound:** after touchdown the spring pushes back, so the bike visibly rebounds instead of stopping dead.
- **Bunny-hop:** holding the hop key sinks the bike into its travel, and releasing adds a pop on top of the spring's own rebound.
- **Cameras:** the chase and side views follow a lagged `run.lift`, so the camera rises late and the bike climbs in frame. The rider camera follows the bike's real height.

Tuning knobs, all in `ride.js` unless noted: static sag (a share of travel), damping ratio, hop push, the air time that counts as a landing, the closing speed that counts as a bottom-out, and in `catalog.js` the kicker height and lip curve. `check.mjs` has a kicker test that pins launch speed against the lip slope, air time, peak height and a visible rebound.

## Coordinate system & rotation invariants

Every visual and physics rotation follows one right-handed convention:

- **Bike local axes:** `+X` forward, `+Y` up, `+Z` right
- **Trail frame:** `dir` points along forward travel, `right = (-dir.z, 0, dir.x)` points to the rider's right
- **Bike body Euler order (`'YZX'`):**
  - `rotation.y = -Math.atan2(dir.z, dir.x) - run.yaw` — positive `run.yaw` turns the nose right (`+Z`)
  - `rotation.z = pitch` — positive `pitch` tilts the nose up (`+Y`)
  - `rotation.x = run.lean` — positive `run.lean` leans the top of the bike right (`+Z`)
- **Front wheel Euler order (`'YXZ'`):** spins around local `Z` (`-distance / radius`), then steers around vertical `Y` by `-steerAngle` (turns right for positive `steerAngle`)
- **Handlebar cockpit pivot:** centered at `[head.x, stemY, 0]` and rotated around `Y` by `-steerAngle`, with upper arms re-solved every frame onto the rotated elbow points so arms never detach
- **Rider camera roll (`eyes`):** `camera.up` leans toward `+right` by `+0.28 * run.lean` so the horizon tilts with the turn

## Optional host embedding

When framed inside another window (`parent !== window`), `main.js` listens for optional `postMessage` layout insets, theme tokens, and trail-navigation messages (`astrolabe:*`). Running standalone ignores them cleanly.
