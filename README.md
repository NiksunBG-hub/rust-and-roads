# Rust & Roads — Playgama edition v1.4.3 (candidate)

This isolated release preserves the existing Playgama game, Bridge SaaS `total_xp` leaderboard and `rust_roads_portal_playgama_v1` progress key. This source branch is isolated from the default branch. The candidate archive is ready for an authorized qualification update.

## Build and test

Node.js 22+: `npm install`, `npm test`, `npm run build`. The validated upload file is `dist/rust-and-roads-playgama.zip`. Its index loads the Bridge before game assets, uses the original loader/config and local CC0 music and sound recordings. It keeps the original ad placement and gameplay lifecycle, plus the continuous deliveries and independent pedal/steering changes from v1.4.1.

## Optional Playgama profile

The sign-in button is shown only when supported and available, and never interrupts a delivery. Guests can play as before. Registered players see their Playgama profile name when the platform provides one; the standings display returned names rather than synthetic driver numbers and use a guest label when no name is returned. The existing leaderboard is Best mode; submit total accumulated XP (not deltas).

Authorization runs directly from a click, after pending guest saves finish. Guest progress is migrated when no independent account progress exists. Existing profile progress is never overwritten by another guest's save; a distinct guest save is backed up under the Bridge storage key `rust_roads_portal_playgama_v1_guest_backup_<timestamp>` plus a latest-backup pointer, and the account save is then loaded. A read or sync failure prevents writes into an unknown account until the user retries. Cancellation leaves guest play available; a stuck authorization releases the gameplay block after 20 seconds while leaving progression writes paused until identity is resolved. No guest names are fabricated and no historic leaderboard entry is renamed by the game. Existing guest results may remain anonymous.

## QA

Unit tests exercise guest authorization, cancellation, provider name and XP submission, existing account conflict, save backup, a failed read/retry, pending writes, unsupported authorization and a stuck authorization. Continuous-drive tests cover 12,800 seeded courses and checkpoint migration. Control tests exercise independent keyboard and multi-touch inputs. Chromium tests using a mocked Bridge verified the real loader, saved XP, profile name, standings name/guest display and starting a drive at 1280×720, 390×844, and 844×390. Real Playgama identity/leaderboard/storage integration, device/browser coverage, browser rotation, ad behaviour and official QA remain to be verified before replacing the qualifying archive.

## v1.4.3 — Continuous guardrails

- Continuous galvanized guardrails follow the mountain and coast road mesh; posts and reflectors use fixed spacing and instanced geometry. The 2D fallback matches. All prior gameplay and profile/save code is retained.
- Bridge version is tagged before initialization. The existing active v1.4.2 archive was repacked with only road3d.js, game.html and portal.js changed; no audio or other assets changed.
- 144 curve/position combinations, existing profile, controls and 12,800 seeded continuous route tests passed. Playgama archive build check PASSED. The QA browser reached the menu and started a delivery in 2D fallback; live 3D rendering, device-specific checks, ads and official full certification were not verified.
