# M1 · One timed pass

## Reproduce

Run `npm ci` and `scripts/accept.sh` on Node 24. Start `npm run dev` and choose Go to staging.

1. Hold Space and ↑ together. Pre-stage lights first, then stage after half a second. Release Space at the first amber. Expect FOUL, a negative reaction and dashes for missing results.
2. Choose Run again. Stage and switch windows. Return, choose Resume and wait. The tree should stay frozen until you hold the brake again. Reapply throttle.
3. Release Space on GO, keep ↑ down and tap Shift on each prompt. Select the slip text. Repeat with an extra second of brake after green.
4. Repeat with Brake and Throttle held together on a touch screen. Lift the brake thumb and use it to tap Shift. Check Mute and Reduce motion separately and together.

## Automated evidence on Air

The 240 Hz simulation interpolates the start, 60 ft, trap entrance and 1,320 ft crossings. The Node replay holds both pedals from zero, releases at 3.000 s and shifts 2.150, 3.950 and 6.950 s after release. At both 30 and 144 render updates per second it prints +0.238 s reaction, 1.853 s at 60 ft, 118.46 mph over the last 66 ft and 11.793 s elapsed. Moving the release and shifts one second later adds one second to reaction alone.

Local headless Chrome automation used muted audio, reduced motion and a grayscale filter. Both sizes showed the signed foul and missing splits, accepted immediate retry, paused on a simulated window blur, required Resume and brake reapplication, and finished after three shifts. These are observed runs with browser input latency. The phone-sized run included an extra 600 ms wait after GO.

| CSS viewport | Input | Foul | Clean reaction | 60 ft | Trap | Elapsed |
| --- | --- | --- | --- | --- | --- | --- |
| 360 × 800 | Emulated multitouch | −1.396 s | +1.371 s | 1.853 s | 118.87 mph | 11.708 s |
| 1280 × 720 | Keyboard | −1.496 s | +0.729 s | 1.853 s | 118.69 mph | 11.735 s |

The desktop check initially found Space reactivating a pointer-clicked setting. Returning focus to the lane after a pointer toggle fixed the replay.

## Human checks pending

Check physical phone controls, keyboard feel, audio balance, real app switching, focus navigation and frame pacing on hardware. No human playtest or FPS measurement is claimed.
