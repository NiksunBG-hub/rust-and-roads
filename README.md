# Rust & Roads

Browser driving and transport-management game. Official site: https://rust-and-roads.vercel.app/

## Build

Node.js 22+; run `npm install` and `npm run build`, then serve `dist/` with an HTTP static server. The build downloads three CC0 sound recordings credited in `credits.txt`. Three.js and all sound files are local at runtime. `dist/portals/` contains the separate CrazyGames, Poki and Playgama ZIP packages, with SDK adapters. These must pass official platform testing before submission. The standalone version preserves the `rust_roads_hustle_v3` local save key and existing Firebase login. No secrets should be added to this public repository.

## v1.3.1

Responsive desktop/portrait/landscape layout, stable traffic colors, synchronized swept lane collision at each obstacle crossing, visible hazard warning requirement, road encounters, 23 cars, daily rewards, 2D and 3D views. Warning exposure resets on reload or pause; a hazard without prior visible warning cannot cause damage. Automated collision and delivery tests passed; visual GPU/audio/device and official portal tests remain necessary.

## v1.3.2

Stable vehicle height, camera and field of view; no collision screen shake. Wheel dimensions compensate for vehicle body scale. Distinct pothole geometry and brighter cones; red road rings reserved for potholes, no missing models when obstacle pool fills. QA: 768 simulated scene frames, 17,600 hazard model checks and a real headless Chromium software WebGL test with 24 obstacles, three viewport sizes, two cameras and 2D switching. Physical-device and official portal validation remain necessary.
