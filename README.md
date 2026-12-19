![Redlight Racing — a red coupe launches under the lights at a local drag strip](assets/brand/repo-header.png)

# Redlight Racing

Stage, launch and chase a perfect time slip at a grassroots drag strip.

**Single-player** · TypeScript · Vite · Three.js · [MIT](LICENSE)

**M4 · Local career** is playable locally. Win Race night, buy parts and race again offline. No published build yet.

## Run locally

Use Node.js 24 LTS and npm. Open the URL printed by Vite in a WebGL 2 browser.

```sh
npm ci
npm run dev
# In another terminal
scripts/accept.sh
```

Choose **Go to staging**. Hold Space for half a second to stage, then hold ↑ to build revs. Three ambers fall half a second apart. Release Space on GO and keep ↑ down. Tap either Shift key at each SHIFT cue (6,100 RPM). On a phone hold Brake and Throttle together, lift the brake thumb on GO and use it to tap Shift.

The right column is yours. Clearing the beam before green prints a negative reaction and ends the run. A clean slip measures elapsed time from beam exit, with trap speed averaged over the final 66 feet. Choose **Run again** to retry with the exact same setup.

Open **Garage & slips** from home or a finished slip. Pick a burnout, tire pressure and final drive, then **Stage setup**. Try 18 psi against the default 24 psi and watch Spin at launch. Compare two saved passes by their 60-foot splits, trap speeds and elapsed times. Changed settings appear in amber. **Use A setup** copies a previous setup into the garage. **Go to staging** always starts stock.

Choose **Race night** for Heads-up or switch the Event to **Bracket**. Pick a dial close to your usual ET. The slower dial gets the first green. Watch your right column even when the CPU leaves first. After halfway, compare Gas and Lift against your dial. Release ↑ or Throttle to coast. A ↓ marks a projected breakout. See the [rules and playtest](docs/features/race-night/README.md).

Each Heads-up or Bracket win earns 100 game credits. Try Heads-up at 18 psi. In **Garage & slips → Parts counter**, buy a part for 100 credits, then choose **Fit**. Fit, Remove, Restore stock and Stage setup save your garage. Restore stock keeps your purchases. See the [career guide](docs/features/local-career/README.md) for trade-offs and save behavior.

For offline play, run `npm run build` and `npm run preview`. Open the loopback URL and wait for **Ready for offline play** below the hero. Reopen the same URL in the same browser profile, even with the preview stopped.

Clean passes and fouls save automatically in this browser for the current site. When storage is unavailable, keep the tab open to compare runs. See the [garage test record](docs/features/grip-garage/README.md) for repeatable traces and storage limits.

Pause with Escape or Pause. Leaving the window also pauses. Choose Resume and reapply controls. If staged, hold the brake again to restart the clock. Mute and Reduce motion work independently and carry through retries.

See the [M1 test record](docs/features/timed-pass/README.md) and [design guide](DESIGN.md). `npm test` runs Node tests, `npm run lint` checks types and `npm run build` writes static files to `dist/`. Use `npm run preview` to inspect that build.

## Roadmap

- **M1** · One timed pass
- **M2** · Grip and garage
- **M3** · Race night
- **M4** · Local career

See the [build plan](docs/PLAN.md) for dependencies, the [issue tracker](https://github.com/Kodade/redlight-racing/issues) for active work and the [orchestrator handoff](docs/HANDOFF.md) to start development.

## Technical direction

Use a one-axis drivetrain model with a fixed clock, torque curve, gear ratios and tire grip. Derive reaction time from green to beam exit and elapsed time from beam exit to finish. Interpolate crossing times within each tick. Convert SI units only at the display boundary.

Planned browser home — `redlight.kodade.com`. The production build caches local assets for offline play. Keep saves and records on the player's device. No sign-in, multiplayer, telemetry or game server. Bundle runtime resources locally.

## Contributing and license

Read [AGENTS.md](AGENTS.md) for the project layout and checks. Include a repeatable test and describe the playtest in each gameplay PR.

Original project code and assets use the [MIT license](LICENSE). Use original designs, sounds and names. Document imported material, sources and redistribution terms in [credits](CREDITS.md).
