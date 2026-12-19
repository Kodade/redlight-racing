# M3 · Race night

Choose Race night for Heads-up or select Bracket in the garage. The red car is yours. The blue car uses the same local 240 Hz drivetrain with stock settings, full throttle, brake release on the first tick boundary at least 50 ms after its green and shifts at 6,100 RPM. It runs about 11.828 s against an 11.790 s dial. This fixed opponent gives a repeatable target. Double fouls and CPU breakouts are covered with synthetic results.

## At the strip

1. Stage setup. Hold Space and ↑ or Brake and Throttle together. Watch the right column and release the brake at GO. Tap either Shift or the Shift pedal at each cue. In Heads-up, try beating the CPU with a quick launch and 18 psi tires.
2. From Garage & slips choose Bracket. Enter 10–20 seconds to three decimals. Try 11.850 for a 0.060 s head start or 11.400 to give the CPU 0.390 s. Watch both columns. Your reaction starts at your own green.
3. After halfway, check the gap in feet. Gas and Lift project ET by running copies of your current car in its current gear for up to 15 s. A dash means no finish in that window. A down arrow marks an estimate under dial. Release ↑ or lift the throttle thumb to coast. Get back on the gas if the other car closes. Later shifts and pedal changes alter the forecast.
4. Run again preserves event, dial and setup. Escape, Pause or focus loss freezes both lanes. Resume and reapply pedals. If holding the brake at pause, reapply it to restart both clocks. Try this after the other lane has launched.
5. Reload and compare in Garage & slips. Version 1 solo slips remain readable. Race slips add both dials (null in Heads-up) and the CPU timing record. Comparison uses the stored dials. Use A setup copies only the car settings.

## Game rules

These are house rules for this game. Apply rows from top to bottom. RT runs from lane green to beam exit. ET runs from exit to the stripe. Each crossing is interpolated. Compare unrounded values and treat winning margins below one nanosecond as ties.

| Situation | Decision |
| --- | --- |
| Both RTs negative | Less negative RT wins. Equal RTs tie. |
| One negative RT | Red loses even against a breakout. Missing splits show dashes. On a player red, simulate the CPU to completion immediately for retry. |
| Both ETs below dial | Smaller amount under dial wins. Equal amounts tie. |
| One ET below dial | That lane loses. Exact dial is clean. |
| Neither under, or Heads-up | First absolute finish wins. Equal finishes tie. |

Heads-up and equal dials share green. Otherwise the larger dial leaves first. Each lane's delay is the larger dial minus its own. Finish order compares delay + RT + ET, including the full handicap even when a green falls between ticks.

## Reproduce

Run `npm ci` and `scripts/accept.sh` on Node 24. The race tests replay the [M2 trace](../grip-garage/README.md) relative to the player's green at 30 and 144 Hz. They compare simulated finishes and check the forecast against continuing or lifting nine seconds after release.

Use the [temporary Chrome profile and production preview](../timed-pass/README.md#chrome-control-regressions). Run sequentially in the same profile.

```sh
mkdir -p .evidence.local
node tests/controls.chrome.mjs
EVIDENCE=.evidence.local node tests/garage.chrome.mjs
EVIDENCE=.evidence.local node tests/race.chrome.mjs
```

## Verification on Air

The stock Node replay with an 11.850 s dial demonstrates three outcomes. Stay on the gas and the 11.793 s ET breaks out. Lift nine seconds after release and 12.144 s loses at the stripe. Wait until 10.500 s to lift and 11.873 s wins by about 0.068 s. The same +0.238 s RT applies to all three.

Headless Chrome 159 used the production build with muted audio and reduced motion. The tests use keyboard or emulated multitouch for driving and DOM actions for menus. The existing controls and garage scripts passed, including focus, simulated blur, rearm, late starts, setup retry and reload. Browser input timing varies.

| Input | Event | Player RT / ET (s) | Result |
| --- | --- | --- | --- |
| Keyboard 1280 × 720 | Heads-up | +0.275 / 11.816 | Player first |
| Keyboard | 11.850, lift after halfway | +0.425 / 12.477 | CPU first |
| Keyboard | 11.850, stay in | +0.263 / 11.805 | Player breakout |
| Touch 360 × 800 | Heads-up | +0.325 / 11.799 | CPU first despite slower ET |
| Touch | 11.400, lift after halfway | +0.285 / 12.455 | CPU first |

Both viewports showed the blue car, retry with the same dial, a red-light loss and saved results after reload. On touch, pausing after the CPU left kept the gap and lamps frozen until brake rearm. The full tree partly obscured the leading CPU on the phone, so the tree now keeps only active rows after both beam exits.

Physical phone controls, human keyboard feel, sound balance, real app switching and hardware frame pacing remain unverified. No human playtest or FPS measurement is claimed.
