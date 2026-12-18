# Site checks (Playwright, run with Node)

Serve the repo first: `python3 -m http.server 8790` from the repo root. Then run any script with `node .claude/tests/<name>.js`.

- `t5.js`: axe accessibility on all pages, no sideways scroll, no console errors, no failed requests. Needs `npm i axe-core`.
- `buttons.js`: every link and button works (the sponsorship PDF 404 is expected until the team sends it).
- `hm.js`: hero layout shift (CLS) under normal, reduced motion, no-JS and print.
- `modes.js`: reduced motion, no-JS, print and normal states.
- `old.js`: old iOS simulation (no IntersectionObserver, no sticky).
- `gal.js`: phone gallery swipe counter. `ft.js`: footer reveal.
- `car-seq.js`: screenshots of the car drawing and develop sequence at 1440 and 390.

The car line drawing (`images/sa-x-lines.svg`) is made by `.claude/tools/car-lines/`:
`python3 .claude/tools/car-lines/trace.py 15 45 30 120 5` then `python3 .claude/tools/car-lines/build_svg.py` (needs opencv-python-headless, scikit-image, scipy).
