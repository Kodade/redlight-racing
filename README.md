![Redlight Racing — a red coupe launches under the lights at a local drag strip](assets/brand/repo-header.png)

# Redlight Racing

Stage, launch and chase a perfect time slip at a grassroots drag strip.

**Single-player** · TypeScript · Vite · Three.js · [MIT](LICENSE)

> **Development status — M0**
> The starter scene and automated checks are ready. Gameplay below is the design for upcoming milestones. There is no published build yet.

Dial in at 12.40 seconds. You are ahead by half a hood at the finish, but your best launch of the night might put you under your dial. Stay in it or lift?

## How a session plays

1. Warm up the tires, roll into the beams and stage a fictional street car under the lights.
2. Watch the tree, pick launch RPM and balance grip against wheelspin. Shift through the quarter mile.
3. Read a time slip with reaction time, 60-foot split, elapsed time and trap speed. Compare runs after changing one setup variable.
4. Practice in test and tune, race heads-up or enter a staggered bracket against a local computer opponent. A pass quicker than the dial-in is a breakout.

## Feel and controls

See the [design guide](DESIGN.md) for the [staging lights, tachometer and timing slip](assets/brand/race-instruments.png), landing page and [share image](public/redlight-racing-social.png).

Capture dusk at a small-town strip. Frame the tree against concrete barriers and tire smoke, then let the engine note, timing boards and printed slip tell the story. Keep the lights readable without relying on color alone.

**Proposed controls** — Hold the brake to stage, build RPM with throttle, release to launch and tap to upshift. Support a quick return to the lanes with the same setup.

## Run the scaffold

Use Node.js 24 LTS and npm. Open the local URL printed by Vite. From the repository root run

```sh
npm ci
npm run dev
# In another terminal
scripts/accept.sh
```

`npm test` runs Node tests, `npm run lint` checks types and `npm run build` writes static files to `dist/`. Use `npm run preview` to inspect that build.

## First playable build

Stage one car, launch from a working tree, shift and print a repeatable quarter-mile slip. Detect a red light and retry immediately.

## Roadmap

- **M1** · One timed pass
- **M2** · Grip and garage
- **M3** · Race night
- **M4** · Local career

See the [build plan](docs/PLAN.md) for dependencies, the [issue tracker](https://github.com/Kodade/redlight-racing/issues) for active work and the [orchestrator handoff](docs/HANDOFF.md) to start development.

## Technical direction

Use a one-axis drivetrain model with a fixed clock, torque curve, gear ratios and tire grip. Derive reaction time from green to beam exit and elapsed time from beam exit to finish. Interpolate crossing times within each tick. Convert SI units only at the display boundary.

Planned browser home — `redlight.kodade.com`. Serve a static build and cache local assets for offline play. Keep saves and records on the player's device. No sign-in, multiplayer, telemetry or game server. Bundle runtime resources locally.

## Contributing and license

Read [AGENTS.md](AGENTS.md) for the project layout and checks. Include a repeatable test and describe the playtest in each gameplay PR.

Original project code and assets use the [MIT license](LICENSE). Use original designs, sounds and names. Document imported material, sources and redistribution terms in [credits](CREDITS.md).
