# M4 · Local career

## First purchase

1. Choose Race night, Heads-up, Warm, 18 psi and 3.73. Stage setup saves the car. Hold Space and ↑ together. Release Space at your GO and tap either Shift at each 6,100 RPM cue. On touch, hold Brake and Throttle, lift Brake at GO and tap Shift with that thumb.
2. Finish ahead of the blue car for 100 game credits. Bracket wins pay the same under the [race rules](../race-night/README.md). Solo runs, losses and ties pay zero. There are no entry fees, consumables or real payments.
3. Open Garage & slips → Parts counter. Buy any part for 100 credits, then Fit. Multiple parts can run together. Fit and Remove save the whole setup immediately. Restore stock saves Warm, 24 psi, 3.73 and no fitted parts. Ownership stays. Back and Escape discard unsaved edits.
4. Reload and open Race night or Garage & slips for the saved car. Event and dial still follow M3 defaults. Go to staging always runs stock without changing the garage. Run again repeats the slip setup, even after a purchase. Use A setup copies a slip only when you own every fitted part.
5. Escape, Pause or focus loss freezes the lanes. Resume and reapply pedals. If paused on the brake, hold it again to restart the countdown.

## One change at a time

Run `scripts/accept.sh` with Node 24 after `npm ci`. The [M2 input trace](../grip-garage/README.md) at 30 and 144 Hz gives identical simulation state per setup. The tests also measure acceleration at fixed gear and RPM points to catch a missing upside or drawback. These are game tuning values.

| Part | Change from stock | 60 ft (s) | Spin (s) | Trap (mph) | ET (s) |
| --- | --- | ---: | ---: | ---: | ---: |
| Stock | Warm, 24 psi, 3.73 | 1.853 | 2.150 | 118.46 | 11.793 |
| Cams | +40 Nm from 4,800 RPM, −35 below | 1.853 | 2.150 | 121.65 | 11.654 |
| Heads | +35 Nm through 5,600 RPM, −30 above | 1.853 | 2.150 | 118.89 | 11.695 |
| Induction | −40 Nm in first and second, +55 after | 1.853 | 2.096 | 122.71 | 11.674 |
| Nitrous | Automatic +115 Nm in second, +35 kg throughout | 1.875 | 2.150 | 119.04 | 11.607 |
| Suspension | +1,100 N grip, +155 N rolling resistance | 1.786 | 2.021 | 117.68 | 11.672 |
| Weight | −110 kg, −1,300 N grip | 1.883 | 2.150 | 121.38 | 11.640 |

## Saves and offline play

Version 1 of `redlight.career` stores wins, owned parts and the garage in one localStorage write. Credits equal winnings less purchases. Only a completed live race can pay once. Loading slips never pays. Existing solo and race records stay separate. Missing parts on an older slip mean stock equipment.

Web Locks serialize writes. A stale garage action refreshes before retry. Wins merge into the latest compatible career. Missing data starts fresh. Unsupported versions, malformed saves, missing locking support, blocked access or failed writes leave the career in memory with a warning. Reload loses session-only changes. Existing unreadable bytes stay intact. Browser data clearing or eviction can remove local progress and cached files.

Use `npm run build` and `npm run preview` on loopback or a secure origin. Wait for Ready for offline play and reuse the same origin and profile. The production worker caches the entry page, built assets and runtime icons. It checks the network first, falls back only for those files and retires earlier game caches after installing a complete replacement. Each install checks every response against its build-time SHA-256 digest before committing the files together. A stale page or missing asset leaves the previous build available offline. The page shows Ready only when the controlling worker confirms the same build ID. Development builds do not install a worker.

## Offline upgrade regression

With the [temporary Chrome profile](../timed-pass/README.md#chrome-control-regressions) open, use a disposable archive to build two different JavaScript bundles. Set `CHROME_PORT` if using a different debugging port.

```sh
scratch=$(mktemp -d)
git archive HEAD | tar -x -C "$scratch"
(
  set -e
  cd "$scratch"
  npm ci
  npm run build
  mv dist build-a
  echo 'console.log("offline upgrade test")' >> src/main.ts
  npm run build
  node tests/offline.chrome.mjs build-a
)
rm -rf "$scratch"
```

The test uses three loopback origins. Serve B at the root with A’s HTML at `/index.html`, return 404 for B’s 180 px icon, then serve B intact. Only the last update should report ready. With each server stopped, networking off and HTTP cache disabled, expect A, A and B respectively. Check the running script, the sole remaining game cache and all nine offline responses.

## Chrome verification on Air

Use the [M1 production preview and temporary profile](../timed-pass/README.md#chrome-control-regressions). From the repo root run the scripts in order.

```sh
mkdir -p .evidence.local
export EVIDENCE=.evidence.local
node tests/controls.chrome.mjs
node tests/garage.chrome.mjs
node tests/race.chrome.mjs
node tests/career.chrome.mjs
```

Chrome 159 headless used keyboard at 1280 × 720 and emulated multitouch at 360 × 800. Menus used DOM actions. Each career started on its own temporary Vite preview origin. Both won Heads-up at 18 psi, bought and fitted cams, then reloaded with that preview stopped, Chrome offline and HTTP cache disabled. Both retained the first slip, zero credits and fitted cams, won again and restored stock while keeping ownership. Screenshots cover setup, payout, offline garage and second slip.

| Input | First RT / ET (s) | Offline RT / ET (s) |
| --- | --- | --- |
| Keyboard | +0.272 / 11.721 | +0.276 / 11.684 |
| Touch | +0.322 / 11.732 | +0.309 / 11.653 |

Browser timings vary with input latency. Physical phone use, human keyboard feel, audio balance, actual app switching and hardware frame pacing remain unverified. No human playtest or FPS measurement is claimed.
