# M2 · Grip and garage

## At the strip

1. Choose Go to staging for Warm, 24 psi and 3.73. Hold Space and ↑ together. Lift Space at GO and tap either Shift on each SHIFT cue. On touch, hold Brake and Throttle, lift Brake and tap Shift with that thumb.
2. Watch for the tire icon and Spin. Listen for tire noise with Mute off. Wheelspin on paper totals the 240 Hz ticks when wheel force exceeds grip, including rollout.
3. Open Garage & slips from the result. Change just tire pressure to 18 psi and choose Stage setup. Repeat the launch. Compare the two slips. Amber marks changed setup rows. Compare 60 ft for launch and trap speed for the top end.
4. Choose Run again and release the brake at the first amber. Expect a signed negative reaction, missing splits and the same setup. Reload, open Garage & slips from home and select two passes. Use A setup copies those settings for the next attempt. Back discards edits.
5. Repeat the [M1 focus, pause and control checks](../timed-pass/README.md). Settings and pedals still work independently of the garage.

## Model and deterministic evidence

Burnout is a pre-run tire state. Skip and Hot subtract 2,100 N and 900 N from the warm 12,600 N limit. Each psi below 24 adds 150 N of grip and 16 N of rolling resistance. Higher pressure reverses both. Final drive scales wheel torque and coupled RPM, so shorter gearing can reach the limiter earlier. These are game tuning values. There is no separate burnout driving phase or continuous temperature or tire wear model.

Run `scripts/accept.sh` after `npm ci` on Node 24. The replay stages at zero with full throttle, releases at 3.000 s and shifts 2.150, 3.950 and 6.950 s later. The same timestamped inputs at 30 and 144 Hz give identical simulation state. Each row changes only the named setting from stock. Figures are rounded for display.

| Setting | RT (s) | 60 ft (s) | Spin (s) | Trap (mph) | ET (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stock | +0.238 | 1.853 | 2.150 | 118.46 | 11.793 |
| Skip | +0.261 | 2.037 | 2.150 | 117.13 | 12.296 |
| Hot | +0.247 | 1.924 | 2.150 | 117.91 | 11.999 |
| 18 psi | +0.230 | 1.795 | 2.079 | 118.11 | 11.669 |
| 30 psi | +0.246 | 1.916 | 2.150 | 118.80 | 11.924 |
| 3.31 | +0.238 | 1.857 | 1.833 | 113.74 | 12.169 |
| 4.10 | +0.238 | 1.853 | 2.150 | 119.23 | 11.749 |

## Storage

Each completed pass gets a separate version 1 JSON record under `redlight.slip.` in origin-local storage. Results include the frozen setup, save time, signed reaction, split, trap speed in m/s, spin duration and elapsed time. A foul has null split, speed and ET. Loading skips malformed, older and unknown versions, leaves their bytes untouched and reports the count. M1 wrote no slips. There is no automatic eviction or migration. Blocked access or a full store leaves new results available in memory until reload. Other tabs' passes appear after reload. Gameplay and saves need no remote service. A cold launch still needs the static files served locally or otherwise available.

## Automated Chrome checks

Use the [M1 preview and temporary Chrome profile commands](../timed-pass/README.md#chrome-control-regressions) after building. Run both scripts in sequence against that profile. Set EVIDENCE to an existing directory to capture screenshots.

```sh
node tests/controls.chrome.mjs
mkdir -p .evidence.local
EVIDENCE=.evidence.local node tests/garage.chrome.mjs
```

Headless Chrome 159 on Air ran the production build with muted audio and reduced motion. The track was filtered to grayscale. The garage and slip dialogs retained their colors. The scripts drove pedals and shifts via keyboard or emulated multitouch and used DOM clicks for garage navigation. Both runs showed Spin, kept 18 psi on immediate retry, printed dashes on fouls, reloaded the prior slips, highlighted only pressure and copied the selected setup. The separate keyboard suite passed setting activation, Escape, simulated blur, repeated resume and brake rearm.

| Input | Stock RT / ET (s) | Late stock RT / ET (s) | 18 psi RT / ET (s) | Retry foul RT (s) |
| --- | --- | --- | --- | --- |
| Keyboard 1280 × 720 | +0.288 / 11.814 | +1.259 / 11.816 | +0.272 / 11.761 | −1.257 |
| Touch 360 × 800 | +0.271 / 11.801 | +1.271 / 11.807 | +0.280 / 11.746 | −1.236 |

Both stock launches at each size reached 60 ft in 1.853 s. The 18 psi passes took 1.795 s. Browser shift timing varies with input latency. Use the Node trace for exact comparisons.

## Human checks pending

Try a physical phone, keyboard navigation through setup choices, actual app switching, sound balance and frame pacing on hardware. No human playtest or hardware performance measurement is claimed.
