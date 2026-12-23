# AGENTS.md

Operating instructions for coding agents working in this repository.

## Project snapshot

Loam is a zero-build, offline Three.js mountain bike simulator and bike lab using real US trail geometry (`rides.json`).

- Run locally: `node server.cjs` (serves `http://127.0.0.1:27583/` with `Cache-Control: no-cache`)
- Key modules: `catalog.js` (pure data, constants, named IDs, stats, save migration), `input.js` (keyboard/touch/gamepad), `main.js` (renderer/UI/cameras), `bike.js` (3D rig & owned materials), `ride.js` (fixed-step physics), `land.js` (terrain/scenery/lighting/dust), `pack.py` (offline trail pack builder), `check.mjs` (zero-dependency Node checks)
- Vendored dependency: `three.module.min.js` (do not edit)

## Hard invariants

1. **No build step, no external network calls at runtime.** Keep everything self-contained vanilla ES modules.
2. **`server.cjs` allowlists served files explicitly.** Any new static file must be added to `files` in `server.cjs` and to the list in `firebase.json`, which the live site publishes from.
3. **Coordinate & rotation signs (see [DESIGN.md](DESIGN.md)):**
   - Local axes: `+X` forward, `+Y` up, `+Z` right
   - Body Euler `'YZX'`: `rotation.x = +run.lean` (positive leans right), `rotation.y = -atan2(dir.z, dir.x) - run.yaw` (positive yaw steers right)
   - Front wheel Euler `'YXZ'`: `rotation.set(0, -steerAngle * 0.72, -m / rad, 'YXZ')`
   - Rider (`eyes`) camera roll: `camera.up.addScaledVector(right, +0.28 * run.lean)`
4. **Fixed-step physics determinism:** Keep integration in `ride.js` at `dt = 1/100`. Verify all 4 trails finish identically at 30 Hz and 60 Hz after physics edits.
5. **Backward-compatible saved builds:** Merge saved `localStorage` data via `mergeBuild()` in `main.js` so older saves never crash or reset unexpectedly.
6. **Clean disposal:** Dispose newly created Three.js geometries, materials, textures, and `InstancedMesh` buffers when switching trails or rebuilding the bike.
7. **Do not casually regenerate `rides.json`.** Leave trail packing separate from gameplay or UI edits.

## Verification checklist

- Run `node check.mjs` after any edit to `catalog.js`, `ride.js`, `bike.js`, `land.js`, `main.js`, or `server.cjs`.
- Smoke test in a browser against `http://127.0.0.1:27583/` with zero console errors/warnings.
- Keep commits minimal and descriptive.
