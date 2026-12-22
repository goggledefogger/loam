# Contributing

Thanks for helping make Loam better. Keep changes small, focused, and zero-build.

## Local setup

No `npm install` is needed. Start the local server:

```bash
node server.cjs
```

Open http://127.0.0.1:27583/ and reload after edits (`Cache-Control: no-cache` is already set).

## Guidelines

- **Keep it zero-build and offline:** Do not add runtime CDN requests, bundlers, or external API calls.
- **Check the file allowlist:** If you add a new served asset, add its exact filename to the `files` set in `server.cjs`.
- **Preserve the coordinate system:** See [DESIGN.md](DESIGN.md) for the exact `+X` forward / `+Y` up / `+Z` right and Euler-order invariants.
- **Keep `simulate()` deterministic:** Run physics inside the fixed `dt = 1/100` loop in `ride.js` so 30 Hz and 60 Hz frame rates match.
- **Keep `localStorage` backward compatible:** New build keys must merge safely onto `fresh()` inside `mergeBuild()` in `main.js`.
- **Do not overwrite `rides.json` casually:** Only regenerate it with `uv run --with pillow pack.py` when intentionally adding or changing trails.

## Before opening a PR

1. Run `node check.mjs` (verifies lean/steer vectors, 30/60 Hz trail determinism, presets, save migration, and the `server.cjs` allowlist).
2. Test steering and lean visually in Chase and Rider cameras (pressing right leans right and steers right, pressing left leans left and steers left).
3. Confirm zero console errors or warnings in the browser across Start, Ride, Bike lab (Parts, Finish, Gear), Focus mode, and Trail atlas.
4. Verify all 4 trails still complete with matching elapsed times at 30 Hz and 60 Hz input intervals.
5. Keep changes easy to read and avoid unrelated rewrites.
