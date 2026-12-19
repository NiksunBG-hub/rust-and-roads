# Rust & Roads

Browser driving and transport-management game. Official site: https://rust-and-roads.vercel.app/

## Build

Node.js 22+; run `npm install` and `npm run build`, then serve `dist/` with an HTTP static server. The build downloads three CC0 sound recordings credited in `credits.txt`. Three.js and all sound files are local at runtime. `dist/portals/` contains the separate CrazyGames, Poki and Playgama ZIP packages, with SDK adapters. These must pass official platform testing before submission. The standalone version preserves the `rust_roads_hustle_v3` local save key and existing Firebase login. No secrets should be added to this public repository.

## v1.3.1

Responsive desktop/portrait/landscape layout, stable traffic colors, synchronized swept lane collision at each obstacle crossing, visible hazard warning requirement, road encounters, 23 cars, daily rewards, 2D and 3D views. Warning exposure resets on reload or pause; a hazard without prior visible warning cannot cause damage. Automated collision and delivery tests passed; visual GPU/audio/device and official portal tests remain necessary.

## v1.3.2

Stable vehicle height, camera and field of view; no collision screen shake. Wheel dimensions compensate for vehicle body scale. Distinct pothole geometry and brighter cones; red road rings reserved for potholes, no missing models when obstacle pool fills. QA: 768 simulated scene frames, 17,600 hazard model checks and a real headless Chromium software WebGL test with 24 obstacles, three viewport sizes, two cameras and 2D switching. Physical-device and official portal validation remain necessary.

## v1.4.0 — Continuous deliveries

- Twice the previous nominal driving duration (50–152 seconds before engine upgrades, gas, braking, nitro and road speed modifiers).
- No route-choice or roadside encounter popups during the drive. The route has three progressively more demanding sections, and finishes at the destination (or fails at 0% condition).
- Existing base payout, vehicle multipliers, delivery fuel cost, pickup payout, parts, contract and other bonus formulas are unchanged. Extra distance adds hazards, not extra collectible rows. Automatic progress bonuses replace route choices (+12% at the second section, +22% at the final section).
- Optional roadside discoveries are saved in the road journal for review after driving, including the rare-car restoration opportunities. Existing in-progress saves keep their original length and resume without route-choice dialogs.

QA: `npm test` exercises 12,800 seeded courses across all routes and engine levels, including pickup-budget preservation, passable obstacle rows, collision warning rules, progress bonuses, save migration and deferred encounter handling. The full delivery and journal flow was exercised in headless Chromium at 1280×720, 390×844, and 844×390, plus the Playgama build using a mocked SDK. Physical-device and official SDK validation remain necessary.

## v1.4.1 — Simultaneous controls

- Keyboard inputs (physical W/A/S/D and arrow keys) and individual touch pointers are tracked separately. Releasing one control never releases another. Gas and brake can be held while steering either direction; brake has priority if both pedals are held.
- Steering responds on pointer-down, then repeats while held. Opposite directions use the latest press. Pointer cancellation, pause, visibility changes and SDK blocks clear controls.
- QA: `npm test` checks independent sources and resets in addition to the continuous delivery suite. Headless Chromium keyboard chord testing passed at 1280×720. Native multi-touch events passed at 390×844, 844×390 and in the Playgama build using a mocked SDK. Physical devices and official SDK qualification remain separate checks.

## v1.4.3 — Continuous guardrails

- One continuous galvanized W-beam follows the road shoulder on mountain and coastal roads. Instanced posts and reflectors stay attached as the road scrolls; the 2D fallback draws matching continuous rails.
- The original game rules, economy, controls, obstacles and save format are unchanged.
- QA: 144 combinations of curve phase and travel distance validate geometric continuity, road alignment, support spacing, normals, visibility and constant draw-object count. Existing control and delivery tests still pass.

## Progress persistence maintenance (web 1.5.0-save.1)

- Keep the existing web and portal storage keys. Save the selected camera and flush the full state when hidden or exiting. Preserve the existing eight-hour passive business income limit.
- Treat a player with a business, purchased upgrades, parts, cars, rewards, or other meaningful state as an existing player for cloud login; show the driver/depot/balance and car counts in the conflict selector. Do not overwrite an invalid/unread cloud save. Save a local recovery copy before loading account progress.
- The generic portal adapter confirms successful storage writes, retries failed Bridge writes, and does not overwrite unknown SDK data following a failed read.
- Browser tests with mock portal SDKs exercised business hire, depot expansion, claim, garage, purchases, missions, achievements, settings, immediate reload, and checkpoint restoration. Physical platform accounts and actual cloud connections must still be verified.
