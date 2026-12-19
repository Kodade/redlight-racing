# M1 · One timed pass

## Reproduce

Run `npm ci` and `scripts/accept.sh` on Node 24. Start `npm run dev` and choose Go to staging.

1. Hold Space and ↑ together. Pre-stage lights first, then stage after half a second. Release Space at the first amber. Expect FOUL, a negative reaction and dashes for missing results.
2. Choose Run again. Stage and switch windows. Return, choose Resume and wait. The tree should stay frozen until you hold the brake again. Reapply throttle.
3. Release Space on GO, keep ↑ down and tap Shift on each prompt. Select the slip text. Repeat with an extra second of brake after green.
4. Repeat with Brake and Throttle held together on a touch screen. Lift the brake thumb and use it to tap Shift. Check Mute and Reduce motion separately and together.

## Automated evidence on Air

The 240 Hz simulation interpolates the start, 60 ft, trap entrance and 1,320 ft crossings. The Node replay holds both pedals from zero, releases at 3.000 s and shifts 2.150, 3.950 and 6.950 s after release. At both 30 and 144 render updates per second it prints +0.238 s reaction, 1.853 s at 60 ft, 118.46 mph over the last 66 ft and 11.793 s elapsed. Moving the release and shifts one second later adds one second to reaction alone.

Headless Chrome 159 on Air ran the production build with muted audio, reduced motion and grayscale. Both viewports showed a negative reaction and dashes on the foul slip and HUD clock, accepted immediate retry, paused on simulated blur and finished clean and late runs after three shifts. The late runs held the brake one extra second after GO. Browser input latency affects these observations.

| CSS viewport | Input | Foul RT | Clean RT | Late RT | Clean 60 ft | Clean trap | Clean ET |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 360 × 800 | Emulated multitouch | −1.200 s | +0.259 s | +1.284 s | 1.853 s | 118.28 mph | 11.806 s |
| 1280 × 720 | Keyboard | −1.258 s | +0.242 s | +1.250 s | 1.853 s | 118.25 mph | 11.805 s |

## Chrome control regressions

After the build, run these commands in separate terminals on macOS with Node 24 and Chrome. The browser test is separate from the Node acceptance suite and uses a temporary Chrome profile.

```sh
npm run preview -- --host 127.0.0.1 --port 49176 --strictPort

"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --enable-unsafe-swiftshader --user-data-dir="$(mktemp -d)" --remote-debugging-port=49177 http://127.0.0.1:49176/

node tests/controls.chrome.mjs
```

At 1280 × 720, Tab followed by Enter or Space activated each setting and returned focus to the lane. Space then staged the car without changing Mute. The test paused and resumed twice before reapplying the brake, first with Escape and then in a separate run with simulated window blur. In both runs the lamps stayed frozen through 1.8 seconds of throttle alone. Holding Space restarted the countdown. Releasing it at the first amber produced FOUL with `— s` in both the underlying HUD clock and the slip’s quarter-mile field.

## Human checks pending

Check physical phone controls, keyboard feel, audio balance, real app switching, focus navigation and frame pacing on hardware. No human playtest or FPS measurement is claimed.
