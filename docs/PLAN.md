# Redlight Racing build plan

[Game design](../README.md) · [Milestones](https://github.com/Kodade/redlight-racing/milestones) · [Contributor guide](../AGENTS.md)

## First decision to test

Dial in at 12.40 seconds. You are ahead by half a hood at the finish, but your best launch of the night might put you under your dial. Stay in it or lift?

**M4 is playable locally.** See the [career and offline checks](features/local-career/README.md). See the [race rules and test record](features/race-night/README.md). See the [garage comparisons](features/grip-garage/README.md) and [M1 test record](features/timed-pass/README.md).

## Delivery order

| ID | Deliverable | Depends on | Done when |
| --- | --- | --- | --- |
| M0 | Scaffold and acceptance checks | — | Launch the project and run scripts/accept.sh from a clean checkout. |
| M1 | One timed pass | M0 | Stage one car, launch from a working tree, shift and print a repeatable quarter-mile slip. Detect a red light and retry immediately. |
| M2 | Grip and garage | M1 | Compare burnout, tire pressure and gearing on the same strip. Demonstrate wheelspin and record the setup with each saved slip. |
| M3 | Race night | M2 | Finish a heads-up race and a bracket against local AI. Test staggered lights, red lights, single and double breakouts and ties with a written rule table. |
| M4 | Local career | M3 | Win an event, spend earnings and reload the garage offline. Expand tuning to cams, heads, induction, nitrous, suspension and weight with measurable trade-offs. |

Use one issue and PR per gameplay milestone. Parallelize independent work inside a milestone after agreeing on shared data and ownership. Update the checklist and README as features become playable.

## Implementation

TypeScript · Vite · Three.js

`index.html` hosts the page. `src/main.ts` owns rendering. Keep rules in `src/game/` with no DOM dependency. Use `tests/` for repeatable input traces.

Use a one-axis drivetrain model with a fixed clock, torque curve, gear ratios and tire grip. Derive reaction time from green to beam exit and elapsed time from beam exit to finish. Interpolate crossing times within each tick. Convert SI units only at the display boundary.

Save versioned records locally. Verify empty, corrupt and older saves without overwriting recoverable data. Pause safely on lost focus. Use original assets and maintain [credits](../CREDITS.md).

## Acceptance

Run `scripts/accept.sh` in CI and locally. M0 checks project integrity. Expand coverage alongside each feature.

**M1 regression cases** — Replay a known launch at two render rates. Check an early red light, a late clean start, 60 ft and 1,320 ft crossings, and the independence of reaction and elapsed time.

**M2 regression cases** — Change one setting per replay. Check spin time, pressure versus trap speed, gear ratios, cold and overheated launches, immutable clean and foul records, reload and failed storage.

**M3 regression cases** — Replay both lanes with simultaneous and staggered greens. Compare absolute finishes, red lights, breakouts, exact dials, ties, lift estimates and old and new saves. Try a pause with the CPU moving before your green.

**M4 regression cases** — Check payouts, purchases, ownership, stale tabs, bad saves and six single-part traces. Stop the preview and disable networking before reloading and racing again.

**Playtest** — Hold the brake to stage, build RPM with throttle, release to launch and tap to upshift. Support a quick return to the lanes with the same setup. Try a fresh start, pause and resume, failure and immediate retry. Record what felt controllable, what failed and the precise steps to reproduce it. Check frame pacing on real hardware before expanding visual effects.

Planned browser home — `redlight.kodade.com`. Serve a static build and cache local assets for offline play. Release packaging, public deployment and DNS are separate decisions.
