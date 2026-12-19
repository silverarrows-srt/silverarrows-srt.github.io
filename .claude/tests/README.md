# Site checks (Playwright, run with Node)

Serve the repo first: `python3 -m http.server 8790` from the repo root. Then run any script with `node .claude/tests/<name>.js`.

- `t5.js`: axe accessibility on all pages, no sideways scroll, no console errors, no failed requests. Needs `npm i axe-core`.
- `buttons.js`: every link and button works (the sponsorship PDF 404 is expected until the team sends it).
- `hm.js`: hero layout shift (CLS) under normal, reduced motion, no-JS and print.
- `modes.js`: reduced motion, no-JS, print and normal states.
- `old.js`: old iOS simulation (no IntersectionObserver, no sticky).
- `gal.js`: phone gallery swipe counter (old; the strip was replaced by the camera stage on 19 Dec).
- `car-seq.js`: screenshots of the car drawing, assembly and develop sequence at 1440 and 390 (`node car-seq.js <outdir>`).

The car line drawing (`images/sa-x-lines.svg`) is made by `python3 .claude/tools/car-lines/draw.py` (needs opencv-python-headless, scipy, shapely and svgpathtools). The outline comes from the side render's alpha edge; the inside lines (wheels, sidepod box, wing and halo edges) are placed by hand in that script, in image pixels.

- `winsb.js`: Windows-style scrollbars forced on; checks for sideways scroll at 1024 to 1920.
- `touch.js`: taps on phone and tablet emulation (menu, links, copy, photo viewer, car moments).
- `lanep.js`: the season road moves date by date on every screen height.
- `xeng.js`: every page in WebKit (Safari) and Firefox, desktop widths plus iPhone and iPad.
- `herop.js`: the hero car is home at rest and drives off the same way in Chromium, WebKit and Firefox.
- `camshot.js`: screenshots of the four camera stops (side, rear three-quarter, top, front wing) at 1440, 820 and 390.
- `cammid.js`: the camera pin through scroll (opacity of each view and the counter), and the step row staying on one line at 320 and 390.
- `camswipe.js`: phone swipe on the camera stage with real touch events (drag, flick, past the end, vertical scroll), plus the reduced-motion grid.
- `camx.js`: the camera stage in WebKit and Firefox at 1440, 820 and 390.

The car touch-up (sticker box filled from the black sidepod, helmet toned to dark silver, top view cut out of its white background) is made by `python3 .claude/tools/touchup/touchup.py` from the team's untouched renders in `.claude/tools/touchup/src/`. It stops if any pixel outside the edit masks changes, so partner logos stay identical.
