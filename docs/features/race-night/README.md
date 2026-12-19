# M3 · Race night

Choose Race night for Heads-up or select Bracket in the garage. The red car is yours. The blue car uses the same local 240 Hz drivetrain with stock settings, full throttle, brake release on the first tick boundary at least 50 ms after its green and shifts at 6,100 RPM. It runs about 11.828 s against an 11.790 s dial. This fixed opponent gives a repeatable target. Double fouls and CPU breakouts are covered with synthetic results.

## At the strip

1. Stage setup. Hold Space and ↑ or Brake and Throttle together. Watch the right column and release the brake at GO. Tap either Shift or the Shift pedal at each cue. In Heads-up, try beating the CPU with a quick launch and 18 psi tires.
2. From Garage & slips choose Bracket. Enter 10–20 seconds to three decimals. Try 11.850 for a 0.060 s head start or 11.400 to give the CPU 0.390 s. Watch both columns. Your reaction starts at your own green.
3. After halfway, check the gap in feet. Gas and Lift project ET by running copies of your current car in its current gear for up to 15 s. A dash means no finish in that window. A down arrow marks an estimate under dial. Release ↑ or lift the throttle thumb to coast. Get back on the gas if the other car closes. Later shifts and pedal changes alter the forecast.
4. Run again preserves event, dial and setup. Back and Escape discard garage edits. Reopen from a slip to recover the active dial. From home, Race night opens Heads-up and Garage opens Solo. Both offer 11.800 s when you switch to Bracket. Escape, Pause or focus loss freezes both lanes. Resume and reapply pedals. If holding the brake at pause, reapply it to restart both clocks. Try this after the other lane has launched.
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

The lamp regression checks the tick before and the first tick at or after each of three ambers and green in both lanes. All 80,008 transitions passed across 10,001 legal dials. At 11.840 the CPU turns green at 3.050 s. Only the displayed lamps compensate for floating-point noise. A separate full-throttle replay against `7013835` matched both green timestamps, RTs, ETs and verdicts exactly for every dial.

The stock Node replay with an 11.850 s dial demonstrates three outcomes. Stay on the gas and the 11.793 s ET breaks out. Lift nine seconds after release and 12.144 s loses at the stripe. Wait until 10.500 s to lift and 11.873 s wins by about 0.068 s. The same +0.238 s RT applies to all three.

Headless Chrome 159 used the production build with muted audio and reduced motion. The tests use keyboard or emulated multitouch for driving and DOM actions for menus. The existing controls and garage scripts passed, including focus, simulated blur, rearm, late starts, setup retry and reload. Browser input timing varies.

| Input | Event | Player RT / ET (s) | Result |
| --- | --- | --- | --- |
| Keyboard 1280 × 720 | Heads-up | +0.279 / 11.810 | Player first |
| Keyboard | 11.850, lift after halfway | +0.263 / 12.515 | CPU first |
| Keyboard | 11.850, stay in | +0.288 / 11.812 | Player breakout |
| Touch 360 × 800 | Heads-up | +0.284 / 11.802 | Player first |
| Touch | 11.400, lift after halfway | +0.281 / 12.500 | CPU first |

From a completed bracket slip, the Chrome test entered `1` and chose Back, then tried `12.345` and pressed Escape. Reopening after each cancellation restored a valid 11.850 on desktop and 11.400 on emulated touch. Both home entry points reset the dial to 11.800. A separate check used Tab and Enter at 1280 × 720 and emulated taps at 360 × 800 to reopen a foul slip’s garage and stage again at 11.840 after canceling invalid edits with Back and Escape.

Both viewports showed the blue car, retry with the same dial, a red-light loss and saved results after reload. On touch, pausing after the CPU left kept the gap and lamps frozen until brake rearm. The full tree partly obscured the leading CPU on the phone, so the tree now keeps only active rows after both beam exits.

Physical phone controls, human keyboard feel, sound balance, real app switching and hardware frame pacing remain unverified. No human playtest or FPS measurement is claimed.
