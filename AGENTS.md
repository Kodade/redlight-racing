# Redlight Racing

Stage, launch and chase a perfect time slip at a grassroots drag strip. M4 [Local career](docs/features/local-career/README.md) is playable offline after a production load. Start with [the handoff](docs/HANDOFF.md) and verify the [milestone plan](docs/PLAN.md) against current issues and source.

## Local workflow

Use Node.js 24 LTS and npm. Open the local URL printed by Vite.

```sh
npm ci
npm run dev
# In another terminal
scripts/accept.sh
```

`npm test` runs Node tests, `npm run lint` checks types and `npm run build` writes static files to `dist/`. Use `npm run preview` to inspect that build.

## Architecture

Follow [DESIGN.md](DESIGN.md) for the approved artwork, race instruments, timing slip and landing page.

`index.html` hosts the page. `src/main.ts` owns rendering. Keep rules in `src/game/` with no DOM dependency. Use `tests/` for repeatable input traces.

Use a one-axis drivetrain model with a fixed clock, torque curve, gear ratios and tire grip. Derive reaction time from green to beam exit and elapsed time from beam exit to finish. Interpolate crossing times within each tick. Convert SI units only at the display boundary.

## Review

- Replay a known launch at two render rates. Check an early red light, a late clean start, 60 ft and 1,320 ft crossings, and the independence of reaction and elapsed time.
- Extend `scripts/accept.sh` as behavior lands. Keep checks reproducible on a clean clone.
- Record actual devices, resolution, performance and playtest observations separately from automated results.
- Preserve single-player offline operation, local saves and MIT distribution. Keep runtime assets local and record their provenance.
- Work in this repository alone. Keep credentials, signing, hosting and releases out of gameplay changes.
