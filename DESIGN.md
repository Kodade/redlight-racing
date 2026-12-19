# Redlight Racing

![Redlight Racing. A red, twin-striped coupe lifts its front wheels at a local drag strip.](assets/brand/repo-header.png)

The setting is a small-town drag strip just after sundown. Warm floodlights hit the chrome, the rear tires wrinkle and the timing booth hands back a strip of cream paper. Use this guide for the game and landing page. The M0 scene is a development preview.

## Identity

- [Lamp mark](assets/brand/mark.svg) — One red lens with a cream rim and three speed lines. Leave half a lens radius of clear space. Keep the trailing stripes on the left.
- [Wordmark](assets/brand/wordmark.svg) — Forward-leaning red lettering, cream pinstriping, dark red shadow and a checkered finish. Preserve the rising baseline and both lines. Below 180 CSS px, use the lamp and a plain text name.
- [Green light illustration](assets/brand/green-light.png) — Keep the starting tree, front wheels and headlights in frame. Set type against the dark smoke on the left. Use the painted car for promotional art and as a reference for an original 3D coupe. Keep real brand names, badges and sponsors off the car.
- The wide Ködade Arcade imprint ties the game to the collection. Use checkers sparingly at the finish or beside a completed pass. Keep the staging view free of decorative lamps.

| Surface | Asset | Application |
| --- | --- | --- |
| README | [Header](assets/brand/repo-header.png) | 1600 × 500 at full column width |
| Link preview | [Social card](public/redlight-racing-social.png) | 1200 × 630 for large social previews |
| Browser | [SVG](public/icons/favicon.svg) · [16](public/icons/icon-16.png) · [32](public/icons/icon-32.png) | Small tiles omit the lens reflection |
| Home screen | [180](public/icons/icon-180.png) · [192](public/icons/icon-192.png) · [512](public/icons/icon-512.png) · [1024](public/icons/icon-1024.png) | Opaque square artwork for platform masks |
| Race instruments | [SVG symbols](public/icons/instruments.svg) | tree, rpm, shift, grip, timer, finish, slip |
| Common controls | [SVG symbols](public/icons/controls.svg) | play, pause, restart, sound, muted, expand, close |

## Color

| Token | sRGB | Use | Contrast on asphalt |
| --- | --- | --- | --- |
| Asphalt | `#131418` | Page, race HUD and ink on paper | — |
| Dash | `#24262C` | Instrument panels and dialogs | — |
| Steel | `#838793` | Gauge ticks, dividers and control outlines | 5.1∶1 |
| Smoke | `#BFC4CE` | Secondary text, inactive labels and units | 10.5∶1 |
| Slip | `#FFF0D6` | Headlights, type, dial face markings and paper | 16.4∶1 |
| Lacquer | `#FF392F` | Logo, body paint, tach needle and foul lamp | 5.2∶1 |
| Foul | `#FF7267` | False-start message and redline numerals | 6.9∶1 |
| Amber | `#FFB33E` | Countdown lamps and shift cue | 10.3∶1 |
| Go | `#82E38D` | Launch signal and valid status | 11.7∶1 |
| Focus | `#9DDAFF` | Keyboard focus and selected setup value | 12.2∶1 |

Use opaque backing for all timing data. Put asphalt text on cream, amber or red actions. Use the lighter foul color for small error text on dash panels. Keep the brand mark out of the driver's sightline during staging so its red lens cannot suggest a foul.

## Type and layout

| Role | Target family and fallback | Size / line height |
| --- | --- | --- |
| Section titles | Barlow Condensed 800, system-ui, sans-serif | 32 / 34 px |
| Buttons and imprint | Barlow 700, system-ui, sans-serif | 18 / 22 px and 12 / 16 px |
| Guidance and help | Inter 400 or 600, system-ui, sans-serif | 16 / 24 px |
| Gear and live RPM | Roboto Mono 700, ui-monospace, monospace | 32 / 36 px |
| Timing slip | Roboto Mono 600, ui-monospace, monospace | 16 / 22 px, elapsed time 24 / 30 px |

Use tabular figures and reserve room for signs, separators and units. Italics belong to the logo. Keep the timing slip upright. The title uses paths. No live font files are bundled. Until local fonts and license notices are in place, use the system fallbacks.

Use a 4 px grid, 8 px between an icon and its label, 16 px inside panels and 24 px between instrument groups. Put a single thin red pinstripe along section breaks. Use circular geometry for lenses and dials, straight edges for paper and controls.

## First timed pass

![Concept for the launch tree, 3200 RPM tachometer and an example quarter-mile time slip.](assets/brand/race-instruments.png)

This illustration compares two moments in one run. The values are examples. Build the live instruments from simulation state and render the finished slip as selectable text.

1. **Stage** — Hold the camera steady at the line. Show both lanes and mark the player's column with a persistent pointer. The small pre-stage and stage indicators respond to beam occupancy. Keep the tree sharply visible through smoke.
2. **Launch** — Keep three amber rows above green and red. Pair each active row with a position cue and label. Show “GO” on green and “FOUL” with a signed reaction time after an early exit. Time the lamps from the simulation clock. Avoid fades or display delays on the active edge.
3. **Shift** — Keep a high-contrast needle, digital RPM, current gear and a short “SHIFT” prompt in one glance. Read the redline and shift point from the current engine setup. Show wheelspin through a tire symbol and sound. Keep the next shift readable with audio muted.
4. **Finish** — Present reaction time, 60-foot split, trap speed and quarter-mile elapsed time on cream paper. Right-align numbers and keep units visible. Show seconds to three decimals and mph to two. Round for display only. Measure reaction from green to beam exit and elapsed time from exit to finish.
5. **Retry** — Keep the same setup for “Run again”. A failed pass should explain what happened. Show a dash for any split the car never reached. Later bracket slips add the dial-in and breakout result separately from reaction time.

Use engine pitch and tire slip for feedback. Give the driver independent mute and reduced-motion settings. Reduced motion removes camera shake, zoom and decorative smoke bursts. Retain the tree and tach information. Pause on focus loss and require explicit resume.

## Landing page

- **Desktop** — Center a hero up to 1200 px wide with 32 px gutters. Use the left side for the imprint, wordmark, premise and one action. Keep both the grille and the tree visible on the right. Replace the poster with the playable track when the driver enters the lanes.
- **Phone** — Below 720 px, stack title, art and action with 16 px gutters. Use a dedicated crop of the car and tree. Reserve a clear area for the tach and avoid placing controls over the next signal. Show supported inputs before launch.
- **Actions** — During development show progress and a source link. Once M1 is playable, use “Go to staging” as the primary action. Explain brake, throttle and upshift using the actual mappings. Below the hero, show a sample slip and explain why reaction and elapsed time differ.
- **Access** — Use semantic buttons, 24 px icons, 48 × 48 px minimum targets and visible action names. Draw a 2 px blue focus outline with a 3 px dark gap. Support keyboard navigation through settings, retry and exit. Restore focus after closing dialogs.

## Visual checks

Review the 16 px tab icon, social feed thumbnail and narrow README crop. Test the first timed pass at 360 × 800 and 1280 × 720 with muted audio, reduced motion and grayscale. Compare clean, early and late launches. Replay identical inputs at two render rates and confirm the slip values agree. These gameplay checks belong to M1.
