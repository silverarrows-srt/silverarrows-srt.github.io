# Silver Arrows: project memory

Claude reads this file at the start of every session. Keep it short and up to date.
When something changes (a decision, a status, a filled-in detail), update this file in the same commit.

## TRIAL 2 (22 Dec 2026): a separate design in `trial/`. PARKED: the user chose the silver and black site (v45 below)
- Trial 1 (silver, black and green, "the page is the 20 m track") was turned down: "remove the colour scheme and all, make it look good, design it how you would design it". It is in git history at `7597f85`.
- It does NOT replace the site above (v44), and earlier design tastes do not bind it. Facts and hard rules still do.
- Idea: a racing poster that moves. One hot red `#f4431c` lit like a studio, the team's real black car seen from above and very big, giant white condensed type, warm black `#160805`. No silver, no grey, no second accent.
- Font: Special Gothic (Condensed One for headlines and numbers, the plain cut for text), OFL, self-hosted.
- One car picture; the camera moves over it in 8 pinned scenes: front, lap ("Race it" runs the real 1.371 s), numbers, four partners (the car goes dark except that partner's logos), "Want your name here?". Then Team, Season, contact form, footer. Direct links: `trial/#signatric`, `#bringcad`, `#colossum`, `#tempest`.
- Camera positions: the `poses` list in `trial/app.js`, worked out from where the words really sit. Words only show when the camera has nearly landed, so two scenes never overlap.
- Files: `index.html`, `style.css`, `app.js`, `img/`, `fonts/`. No libraries, no WebGL. `noindex`. No legal pages yet. Bump `?v=` on every change.
- `trial/img/car-*` and `dim-*` are three of the team's own renders lined up and cut out by `.claude/tools/trial-car/`. Nothing is redrawn.
- Test: `.claude/tests/trial.js <engine> <first size> <last size>` (server on port 8790; run two or three sizes at a time, two runs at once).

## CURRENT DIRECTION: the ChatGPT showroom site (22 Dec 2026). Read this first
- The user compared both and said the ChatGPT site is better, then picked "ChatGPT's site as base". It is on branch `claude/eager-allen-gq3t9w`, built from `chatgpt/sa-x-3d` (their PR #6, "review-6"). MERGED to `main` on 22 Dec 2026 (v48) with the user's yes, so this is the live site. Later changes need a new yes before they go live. `_config.yml` keeps `trial/` and the `.md` notes off the public site.
- The council v2 to v15 design (PR #5, `claude/laughing-curie-1nayu5`) is kept there, untouched. The design sections below describe THAT site, not this one. The facts, hard rules and working style below still apply to both.
- What this site is: `index.html` + `sax/` (style.css, app.js, studio.js = the 3D showroom, model.js = the car, gpu.js = graphics-chip renderer, unfold.js = the scroll story, charts.js = the small drawings). Archivo font. The legal pages and 404 still use `css/style.css`.
- The hero car is a made-up 3D model. The user accepted that for the hero only ("it's just a design in the front page"). The Team section uses the team's real photo and renders only.
- Changes made on top of review-6:
  - `gpu.js`: the same car, lights and materials drawn with WebGL, so it is sharp and smooth (about 1.4 ms of script a frame, was 11.6 ms). The old software renderer stays as the fallback, back at the first site's sharpness. Sharpness drops only while moving, and only on slow devices.
  - Arrival effect from the first site is back (car swings in from the side, light particles, 36 streaks). The still image shows only if the car takes over 1.4 s.
  - Real rear render, email is a link, "Sent" holds 1 s, more space between words, print rules, `llms.txt`.
- The car carries the page (22 Dec 2026, user: likes animejs.com and 17 other sites, but "keep it simple and usual for a students team", like racing team and driver sites but "lowkey", "remove what you think is too much"). Second round the same day, after the user's iPad recording: "laggy", "feels rushed", "too short", "I like the camera work to show the sponsors but it feels way too short", "I like how every time you scroll something happens":
  - `.ride` holds a sticky `.pin` (the 3D car, stays on screen) and ordinary sections that scroll over it. Order: black front page, parts open, paper line drawing with six names, closes, five number scenes (race number, weight, drag, top speed, lap), four partner scenes, then "All four are on the car." and the car drives off.
  - In each partner scene the camera travels between that partner's real logo spots (sidepods, front wing, rear wing, nose) and a small list lights the one on show.
  - After the partners: Team and Season on real pictures (fifth round), then Contact.
  - `sax/unfold.js` is the whole timeline as plain functions of one number: 0 to 1 the car opens and closes, then scene k arrives at 2+2k and holds until 3+2k. The camera poses are the `scenes` list there. `studio.js` works that number out from where the sections really are, so menu links just work. It runs backwards on scroll up.
  - `sax/charts.js`: the rulers (one line for every gram, 0.01 N, km/h and hundredth of a second), the part timeline under the opening car (drawn from the same numbers that move the parts), and the studio light, grain and streaks, painted once. The big numbers never count through wrong values.
  - Speed: the lag was mostly stacked see-through layers, masks, blurs and a blend mode, not the car. Do not bring those back over the 3D canvas. Same story moments in Safari's engine: 1.5 to 3 times faster than before.
  - Third round (22 Dec, user: the sponsor zooms "look unprofessional", "make it look real", "add motion blur", "incorporate these design tips"; their iPad recording showed about 40 updates a second, was 20):
    - The lens: a last pass in `gpu.js` (`optics`). Motion blur along the camera's real path (`wayBack`/`lensFor` in studio.js, 26 ms shutter) and, at each logo, only that logo is sharp and lit (`focus(t)` in unfold.js). Very slow devices lose the motion blur by themselves.
    - Words come up as the camera arrives and leave before it does, so they never pass over logos. Only the last card stays.
    - Camera stops reordered to travel one way: bringCAD and Tempest front wing, nose, rear wing; Colossum nose, front wing. The `<li>` order in index.html must match the `eyes` order.
    - Design tips used: type scale (16px, x1.5 up, /1.2 down), scrims that fade out with no line, one shared second column for team, season and contact, no orphans (`text-wrap`), fewer hairlines, bigger closing "Sponsor us", silver paper, button words swap with a slide, the front-page car leans toward the mouse (this lifts the old cursor ban for that one thing).
    - Tips skipped: colours (user: silver and white instead of blue), venom button, particle portrait, spiral gallery, dither, ASCII, rounded-corner rules (added in v44).
    - A blend mode on a photo slowed the whole page in Safari, so there are none left. Paint big gradients once on a canvas, never as live CSS over the car.
  - Fourth round (22 Dec, v43, user: the jump from black to white after the sponsors "doesn't look good", "fix anything buggy", more design tips, plus a council on 15 effect libraries):
    - (Replaced in v44: the page now ends on silver.) The whole page is dark now. White is kept for the line drawing only (council 5 of 5 against a fade to white). No `.light` sections any more. The studio light melts into the page black at its foot (`charts.js`).
    - Words, headings, the drawing and the season lines now change in time (`away` class, `develop()` in studio.js), not with the scroll, so nothing rests half done. Digits roll first, then the unit.
    - Each partner has a direct link: `/#signatric`, `/#bringcad`, `/#colossum`, `/#tempest`. The line under each logo spot fills while the camera is there.
    - Form: filled dark fields, right phone keyboards, 20 s limit, "Try again" and a small shake on an error.
    - Libraries: council said none (most need React, three.js or WebGPU, break old iPads, or are gimmicks). Spark (Gaussian splats) only if the team ever makes a real 3D scan of the car.
    - Not done, needs the team: a "your logo here" shot on a free spot of the car.
  - Fifth round (22 Dec, v44, user: the team part "just looks bland", "do the same camera motion blur thing for about the team", "just black as a background looks so bland", wants rounded corners and the 60-30-10 rule; deep research run):
    - Colour balance, counted over the whole page: about 60% near-black, 30% silver and graphite, 10% white (headlines, key numbers, main button). No hue. Report: `reports/Colour balance for Silver Arrows.md` (local only).
    - Team and Season are now inside `.ride` (13 scenes in all). `sax/film.js` is a second small camera: it flies over three real pictures (mat photo, front wing, car from above), whips between them with motion blur (640 ms, in time, not tied to the scroll) and slides over the 3D car, which then rests. Its stops are the `shots` list. Without WebGL: same moves, no blur.
    - The whip lands the page on silver (`--silver` #ced1d7) for Season, Contact and the footer. This replaces "the whole page is dark" from v43. Without motion, black fades to silver over empty space above Season.
    - The three dates light up in turn. Words over a picture wait until the camera has landed (`landed` in studio.js).
    - Rounded corners are IN (user asked): 10px buttons, 12px fields, 20px pictures, 28px contact panel. Not pills. This replaces every "sharp corners" note in this file.
    - Pictures: `images/film-*`, made by `.claude/tools/film.py` from the team's real photo and renders (grey tone and crop only, logos untouched).
    - Still skipped, with the reason given to the user: carousels (hide partners), dashboards (no live data), limited-time offers (no real deadline, a pressure trick).
  - Sixth round (22 Dec, v45, user chose the silver and black site over trial 2 and said "otherwise, everything's good", only the change from the car to the team was wrong). Touch nothing else without asking:
    - Was: the car crept off with the scroll, got cut in half, and two pictures slid past each other with an edge between them.
    - Now, in 1.15 s and in time, not tied to the scroll: the words go, the car drives off with motion blur, its light goes out behind it, and the lights come up on the team mat with the whole car in view (`LIGHTS`, `EARLY`, `dawn` in film.js, `reel.gone` in studio.js). Scrolling back plays it in reverse, and the words wait for the car (`parked`).
    - `#about` overlaps the section above by 40vh, so there is less empty scrolling before the team words. The other whips (team to front wing, front wing to season) are unchanged.
    - Seen in the user's recording but NOT confirmed by them, so not touched: the season camera crops the car on the last date and moves again on every scroll back; black space under the team pictures on phones.
  - Seventh round (22 Dec, v46, user: "liquid glass is so good", "different lightings, saturation, opacity", Season "just goes to white", "the font is irregular"):
    - Glass is for things that float over the page, never for logos and never glass on glass: the top bar and phone menu (CSS blur, `header:before`), and the logo-spot buttons (painted only, no live blur). The contact panel is painted smoked glass.
    - The top bar turns light with dark text when silver or the white drawing is behind it (`tone()` in studio.js). Without blur, with "reduce transparency", or on very slow devices (`plain`) it is nearly solid.
    - The logo spots are real buttons: a press takes the camera there.
    - Light: `mood(t)` (studio light per scene) and `lamp(t)` (a strip light that slides over the car) in unfold.js. Metal bands in the silver. Upright screens show a soft reflection of the team picture where it was flat black (`fold`).
    - Season: the camera lands in the dark, then the light comes up from the right in 1.5 s (`RISE`, `lit` in film.js), then the words. Going back, the light drops during the whip. Menu jumps land already lit.
    - Type rule, all pages: Archivo at normal width, 900 capitals for headings and big numbers, 700 for titles, dates and buttons, 400 for the rest. One h3 size. `font-display:block`, so no other font flashes first. The font file has no arrows: do not type them.
  - Eighth round (22 Dec, v47, user: "don't make the text bubble liquid glass because it looks off", "just don't use liquid glass" for the team; the rest "is fine"):
    - No glass, box or plate of any kind on the two team captions. The words sit straight on the picture, which gets darker behind them. The season dates followed in v48 (user: "remove the glass from the season dates too"); the glass drawing code in `film.js` is deleted. Glass is left only on the top bar, phone menu, logo-spot buttons and contact panel.
    - The front wing shot keeps the Colossum and Tempest logos whole from first frame to last (they were cut off by the screen edge in the user's screenshot).
    - Research, not built (needs facts from the team): sponsor levels and what each gets, what past sponsors got back, team faces and roles, results, next season, community work, WhatsApp. The World Finals 2026 rules score sponsorship and return on investment out of 20, community impact out of 20 and team identity out of 20 (scorecards on pages 49 and 50). Malaysia's own rules not checked.
  - The line drawing is a second pass in `gpu.js`. Parts and sheets are tagged in `model.js`. Without WebGL the car stays solid but still opens up. Reduced motion, no JS and print: a normal page with the still car.
  - No gears: the real car has none. The inside is the gas cartridge, axles and body. The cartridge's hidden half is a plain cylinder.
  - Removed as too much: full view, zoom, the 5 view buttons, the airflow button (it now runs by itself with the numbers), partner pop-ups and "View on car" buttons, the nose render, the old flat exploded drawing.
  - The top bar must never be fully solid: Chrome then drops a strip of the 3D car (seen in headless Chromium).
- Test: `.claude/tests/glass.js <w> <h>` (words on glass, logo buttons) and `.claude/tests/site.js <chromium|webkit|firefox>` (needs a local server on port 8790; run one browser at a time, or slow frames look like failures).
- Bump `?v=48` everywhere (index.html, app.js, studio.js, unfold.js, film.js, and css/style.css in the legal pages) on every change.

## What this is
- The website is for a friend's team, **Silver Arrows STEM Racing Team** (Instagram @silverarrows_srt).
- The team is 5 students from The International School @ ParkCity, Kuala Lumpur, **Malaysia**, competing in STEM Racing Malaysia (formerly called F1 in Schools).
- The site exists to win sponsors and impress brand/marketing judges. The audience is Malaysian companies plus a global one.
- Live site: https://silverarrows-srt.github.io/ (GitHub Pages, `main` branch, `/ (root)`).
- Repo: `silverarrows-srt/silverarrows-srt.github.io`, in the team GitHub organization. It moved there on 1 Dec 2026 so the address does not show the owner's name. The old `siddharthvinod12-bit.github.io/Silver-Arrows/` address no longer works.
- Prices are in **MYR (RM)** only.

## Real facts (from the team's Instagram)
- Slogan: "Greatness Engineered". Logo: a split arrowhead that stands for speed and aerodynamics.
- Car: SA-X, glossy black, race number 1 (confirmed by the user, 4 Dec 2026), drag force 0.33 N (including all variables), weight 64 g, best lap time 1.371 s, top speed 80 km/h.
- Contact: silverarrows.contact@gmail.com (from the team, 30 Nov 2026). Do not use the other address the team mentioned (silverarrows.srt@gmail.com).
- Results: not known yet.
- Partners:
  - Signatric: main sponsor, funding and part manufacturing.
  - bringCAD: funding and CAD support.
  - TR Colossum Motorsport: paying sponsor, funding and parts.
  - Tempest Racing: media partner.
- Timeline (year assumed 2026):
  - 26 Jul: partners announced.
  - 20 Aug: SA-X revealed.
  - 26–27 Aug: Central Regional Finals.

## Hard rules
- Never use "F1", "Formula 1" or "Formula One" in the site name, URL, title or handles. Competition rules ban it.
- Never use the official STEM Racing logo as site branding.
- Only confirmed facts go on the site. The user set this rule on 30 Nov 2026, replacing the earlier "realistic sample text" choice.
  - No sample text, and no invented prices, roles, goals, promises, processes or results.
  - Anything unknown stays off the site and goes in `PLACEHOLDERS.md` as a question for the team captain.
  - Ask before adding anything extra.
- No `[BRACKETS]` on the site.
- Never invent results, reach numbers or people's names. Leave them out and list them in `PLACEHOLDERS.md`.
- Keep text short and plain.

## Tech
- Plain HTML, CSS and ES5 JS. No build step, no frameworks.
- Must work on every device, including old iPads (iOS 12+), Android, Safari, Chrome, Firefox. In CSS, avoid:
  - `color-mix`, `oklch`, `inset`, `:has` and flexbox `gap` (use grid gap or margins).
  - `clamp()` without a plain fallback line before it.
- Font: Mona Sans variable (wdth 75–125, wght 200–900), self-hosted as `fonts/mona-sans-var.woff2` (98 KB, Latin, from Google Fonts). Archivo and Newsreader were removed on 19 Dec 2026.
- Images: each photo is WebP plus a JPG/PNG fallback in `<picture>`, with width/height set. Lazy images must have a defined width so nothing shifts while loading.
- There is no `.nojekyll` file, on purpose, so Pages leaves the hidden `.claude/` folder off the public site.
- Test at 320, 390, 820, 1180 and 1440 px: no sideways scroll, no console errors, no layout shift.

## Design decisions (council verdict v2, Nov 2026)
- Style: the team's own Instagram identity, built on a Swiss grid.
  - Black (near-black, see UX rules below), white and silver only. Sharp corners.
  - Headlines in extended uppercase. Numbers in condensed.
  - Left-aligned layout with hairline rules.
- Background motifs: a giant faint arrowhead (hero only) and the black/white hazard-stripe bands. Nothing else.
- Effects kept: a subtle fade-up on scroll, button hover/press states, the photo viewer, and a fading footer wordmark.
- Rejected on purpose, so don't add them back without asking:
  - sounds, custom or spotlight cursors, text scramble, blur-in text
  - parallax, stacking cards, page transitions, word-by-word reveal
  - a logo marquee (4 partners show better as a static grid)
- Copper, rounded pill buttons, colour themes and the Apple-style look were all removed at the user's request ("looked like a kids website").
- Icons are custom, built from triangle geometry (inline SVG sprite in `index.html`).
- `images/og.jpg` is the share preview (1200×630). Regenerate it if the hero changes.

## Council v3 (Nov 2026, after the user's anti "vibe-coded" rules)
- Keep the Swiss-grid team identity. The ONE background is a faint dot grid in the hero only, alongside the existing arrowhead. Use at most 2 hazard bands.
- Added:
  - privacy, terms and 404 pages, and footer legal links
  - an FAQ (`details`/`summary`) and a copy button on the contact handle
  - package buttons that fill in the form (no modal)
  - a Formspree `_gotcha` spam trap, a back-to-top button and a print stylesheet
  - tiered partners (label on the left, greyscale logos), and corner brackets on the hero spec strip (from the getlayers Kimi template)
- Skipped on purpose:
  - Fake by nature: a cookie banner (the site sets no cookies), loading animations, and a password toggle (there are no passwords).
  - Pointless on one page: site search, confirmation modals and a floating contact button.
  - Breaks the brand: a dark mode toggle.
  - Banned or gimmicks: a scroll progress bar, cursor effects, sounds and parallax.
  - Needs analytics, which we don't run: UTM tracking.
- Research report: `reports/Silver Arrows website design research.md` (local only; `research_notes/` and `reports/` are git-excluded).
- The user's anti "vibe-coded" rules (always): no purple gradients, pill buttons, fake reviews/metrics/counters, emoji icons, em dashes, over-the-top or cursor animations, or AI-slop photos/copy.

## Research round 2 (F1 team and driver sites, Nov 2026)
- Report: `reports/F1 team and driver website design.md` (local only).
- Applied:
  - one easing `cubic-bezier(.4,0,.2,1)`, headlines at -0.02em, a grey ramp
  - an aligned spec list (key column), the "SA-X" ghost word positioned like the poster, and gallery captions "Title, year"
  - timeline category tags, tiered partner logo sizes, a numbered mobile menu, and a 4-column footer
  - a button wipe and hover effects on pointer devices only (no stuck hover on phones)
- Not applied: a ghost race "1" in the hero (needs the user's OK) and a "next event" line (no real upcoming date).
- Keep clear of Mercedes cues: no star, no teal, no AMG or Petronas wording.

## Research round 3 (Mercedes team and drivers, top teams and drivers, 30 Nov 2026)
- Report: `reports/F1 team driver website design 2.md` (local only).
- Applied:
  - one shared key column (`--key`: 200px, 240px at 1200px and wider) for the specs, partner tiers and timeline dates
  - two-tone headlines (second line weight 400, silver)
  - the latest timeline event inverted, and dates shown as "26–27 August" (the year sits in the section label)
  - the "Email us" link pre-fills the subject "Sponsorship enquiry"
- Needs the user's OK first:
  - a sponsor credit row in the footer of every page
  - a ghost "1" behind the hero car
  - a header that hides on scroll
- Needs facts from the team: "Since YEAR" and a website link for each partner, and one real quote from a named member.

## Premium tips applied (14 Dec 2026, from the user's pasted videos)
- The hero has one button only ("Sponsor us", same words as the nav). "Meet the SA-X" was removed; the menu covers it.
- A "Partners" row of the 4 real partner logos (not "Backed by": Tempest is a media partner) sits right under that button as proof, not promises.
- Not applied: scroll or mouse animations, orange accents, "most popular" packages and proof numbers (the team has no results or packages yet).

## Design tips round (14 Dec 2026, council v4 on the user's pasted videos)
- Applied:
  - Mixed aesthetics: blueprint shape + brushed-silver material. In the car section, leader lines run from the car to its real specs (drag, weight, top speed) over a datum line, and draw in when the car scrolls into view. Reduced motion, print and no-JS show them at once.
  - Hero copy says what the SA-X is: "a miniature race car".
  - `llms.txt`: a plain-text copy of the facts for AI search. **Any fact change must be made in both `index.html` and `llms.txt`.**
- Skipped on purpose (council, 5 of 5 or 4 of 5):
  - Fibonacci HSV colours (adds colour), iOS-style rounded corners (sharp corners rule), Fibonacci spacing (breaks the shared key column).
  - Motion blur on the car (a transparent render goes mushy), full-screen hero image (no photo exists).
  - One-question-at-a-time form (the 3-field form already works offline and blocks double sends; there is no WhatsApp number).
  - Parallax, cursor reveal, 3D fly-through and exploded view (banned, need WebGL, or need part renders that don't exist).
  - User-agent detection to serve AI a different page (GitHub Pages can't, and cloaking hurts search).

## Car-led hero (14 Dec 2026, council v5, user said "use the car")
- Phones: headline, car, specs on the first screen; the copy, button and partner row follow ("Sponsor us" is always in the top bar).
- Desktop: copy left, car right, up to its own 770px (never upscaled, so it stays sharp). No edge light on the car (removed 17 Dec). The car drives in once from the right (its nose points left, so it moves forward); no motion under reduced motion.
- Skipped on purpose: blurred speed streaks (template trope), scroll-linked car movement (parallax), Fibonacci colours, rounded corners, cursor effects, 3D. 60-30-10 is already the palette (black, white, silver for numbers and the button).
- Ask the team for a large render (3000px+) or a real photo of the car; only then can the car go bigger.

## Animation round (17 Dec 2026, council v6, user: "it looks the same, change it up")
- Removed the white edge light on the hero car (user disliked the outline).
- Added (all on real content, nothing invented):
  - headlines slide up out of a line mask (replaces the fade-up on headlines); "ENGINEERED." is brushed silver with one sheen after it lands, plus a hairline that draws under the hero headline
  - spec numbers roll like a timing board and stop on the real values
  - the car section pins while you scroll: the car drives in, then the datum line and the three spec lines draw in one by one
  - the season timeline runs oldest to newest; a line fills down it and the race inverts when the line reaches it
  - phone gallery is a swipe strip with a "01 / 04" counter and bar
  - the page lifts away to reveal the footer (only when the footer fits the screen)
- Rules kept: everything shows at once under reduced motion, without JS and in print. Old iOS (no IntersectionObserver or sticky) gets the static page.
- Skipped on purpose: start-light preloader (makes people wait, F1 cue), squircles, AI video, confetti, cursor effects, liquid metal, CRT, glows, 8-bit look, cover flow, stacking cards, pinned horizontal scroll (judders on iOS 12), turntable crossfade, middle truncation.
- CSS/JS links carry `?v=37` (og image `?v=10`; the car drawing `images/sa-x-lines.svg?v=37` in main.js). Bump it on every change so phones do not show the old file.

## Next round (planned 17 Dec 2026, waiting for the user's picks)
- Step 1 DONE (17 Dec): the cars drove in from the left while their noses point left, so they looked like they reversed. Both now arrive from the right, once, and nothing runs backwards on scroll up. Wind-tunnel airflow lines (traced from the car's outline with Python, animated with SVG/JS) sit behind the side-view car; pulses run nose to tail, paused off screen; static under reduced motion/no-JS, hidden in print. `.car-stage` clips its content.
- Asked for: wind-tunnel airflow lines over the car, better car image quality, a colour accent, more micro-interactions, testing on iPhone, iPad, Mac and Windows.
- Colour: the team likes black, white, silver and copper (copper was removed before because it looked "kids"; if it returns, accent only). The user also liked "aqua, ultramarine, black (space age)" but "make it look like silver". Plan: show both options in one preview, user picks.
- Micro-interaction shortlist (each needs the user's yes): send button turns into a progress bar, origin-aware mobile menu, sliding nav pill, dot-matrix reveal of the hero car, shimmer handoff on photos, magnetic "Sponsor us" on laptops (cursor effects were banned before).
- Skipped (no fit on a one-page sponsor site): hold or slide to confirm, search expand, liquid heart, toggle, velocity tilt, liquid distortion, particle morph, record wall, floral scramble (text scramble is banned).
- Car quality: best fix is full-size renders from the team (the current renders also show race number 7; the real number is 1). AI upscaling may warp small logos.
- Testing: add WebKit (Safari engine) and Firefox to the Playwright tests; emulate iPhone, iPad, Mac Safari, Windows Chrome/Edge/Firefox, Android. Real devices: the user checks.
- Credits are tight: one task per block, preview link after each.

## Council v7 (18 Dec 2026, user's new resources; step 1 approved, rebuilt after a rejected first try)
- Downloaded (scratchpad only, not in the repo): anime.js v5.1, react-bits, motion-primitives, watermelon-platform, ECharts, awesome-design-md, img2threejs, chrome-devtools-mcp, Republish fonts.
- Skills in `.claude/skills/`: ux-principles (user's own), web-design-guidelines (Vercel, MIT), make-interfaces-feel-better (Watermelon, MIT). impeccable is already an org plugin. img2threejs and the Chrome DevTools MCP are installed for the session only.
- Verdict:
  - Car "like animejs.com" = one pinned car as the instrument: gauge rings and tick marks for the real specs, synced to scroll. Use anime.js v3 (ES5, about 7 KB gzip) for it. v5 does not parse on iOS 12–13.3.
  - Step 1, first try REJECTED (18 Dec): a speedometer dial (arch, ticks, needle, lap timer) in copper or "space-age silver" around the car. The user: "looks like shit, have u learned nothing". Lessons: no colour accents (black, white, silver only), no gauge clip-art, no clutter over the car. Removed.
  - Step 1 REBUILT (18 Dec), after the animejs.com "engine reveal" (their render turns into a black-line technical drawing, label lines draw out): in pin mode the SA-X draws itself as a line drawing, nose to tail (anime.js v3 `js/vendor/anime.min.js`, `images/sa-x-lines.svg` loaded by main.js, traced from `sa-x-side.png` with the livery left out). As you scroll, the real render develops over it behind a thin scan line, then the airflow, datum and spec lines come in as before. Monochrome. Never runs back. Without JS, reduced motion, old iOS and print: the render as before. If the drawing cannot load, the old drive-in runs. Test scripts are in `.claude/tests/`, the drawing tool in `.claude/tools/car-lines/`.
  - Step 1 REDRAWN (18 Dec): the user sent the team's renders ("this is the car") and picked a clean redraw. The edge trace had wobbly, broken lines. Now: the outline from the render's alpha edge, smoothed, plus 20 hand-placed lines (wheels as ellipses, sidepod box, wing, halo, diffuser). Fewer lines, same reveal. `draw.py` makes it.
  - Step 1 REFINED (18 Dec, council v8: "is the drawing good?", user: "you choose"): kept the side view (brand look, reads as a car, fits phones). Lines now read off an edge map of the render, in three weights like the animejs.com engine drawing: outline, 12 main lines, 15 hairline details (wheel rims and centre marks, halo, deck). Drawn outline first, then main parts, then detail. Council caveat: hand-read lines are not CAD; asked the team for CAD line drawings and renders with number 1 (`PLACEHOLDERS.md` item 6). Top-down plan view rejected (thin strip on phones, breaks the Instagram side-on look). Airflow lines kept because the user asked for them.
  - Step 1 EXPLODED (18 Dec, user: "make a blueprint, as you scroll more the car comes together", after the animejs.com engine): the line drawing is cut into 6 parts (chassis, sidepod, front wheels, rear wheel, front wing, rear wing). They draw in apart, with dash-dot axis lines, then slide home as you scroll, and come apart again if you scroll back, until the render develops. Scroll-linked on purpose (the user asked; this replaces the earlier "no scroll-linked car" choice for this section only). Parts spread less sideways when the car fills the width. Pin is 2.1 screens long.
  - Step 1 MECHANICS + COLOUR (18 Dec, user: "add the gears and mechanics, and the colour gradually"): no gears (the SA-X runs on a CO2 cartridge, it has no gearbox), so only real parts were added: wheel hubs, the front axle, and the CO2 cartridge (seen at the back of the render) as a 7th part that slides in last. The scan-line wipe is gone: once whole, the render fills in under the lines in grey, its colour comes up, then the lines fade.
  - Step 1 LABELLED (18 Dec, council v9, user: "make it detailed, match the aesthetic"): like the animejs.com engine, a stack of the 7 real part names (01 Chassis to 07 CO2 cartridge) sits top right above the car; elbow leaders (flat, then 45 degrees) run down to a small square on each part, hollow while apart, filled once home; stack ordered so leaders do not cross; text 11px on every screen. Shown when the car is 700px+ wide and the stage has room above it; otherwise (phones, 820) one caption under the car names the part moving now. Dash-dot centre lines through the wheels and cartridge. Grey stage is now a separate grey image (`images/sa-x-side-grey.*`) crossfaded to colour, not a CSS filter (judders on old iPads). Skipped (council): title block, extra front/top views traced from 700px renders (guessed geometry, clutter), warm paper and coloured dots (break the palette), dimension numbers (none confirmed).
  - Step 1 TAGS (18 Dec, user: "ewww, doesn't match the aesthetic, make it more modern"): the top-right label stack with long crossing leaders is REMOVED. Now each floating part has a short tag beside it (square, a 45-degree tick, a flat tick, then "05 FRONT WING" in the site's label style), each pointing away from the others (direction set per part in draw.py), fading as that part lands. Phones keep the one caption under the car.
  - Step 2 DONE (18 Dec): the send button is the progress bar. A dark grey fill with a silver bottom edge sweeps across it while sending (fast, then slow, stops at 90% so it never claims to be done), fills to the end on success with "Sent", then the thank-you panel shows (after 0.7 s). On an error or offline it fades out and the button resets; the error note stays. Double tap still blocked. Reduced motion: a full static fill, no sweep.
  - Step 3 DONE (18 Dec): the two "Sponsor us" buttons (top bar and hero, not the menu one) lean up to 6px toward the cursor within 28px of them and settle back when it leaves. Only on hover/fine-pointer devices, off under reduced motion; uses CSS variables (old browsers just do nothing).
  - Council v10 (18 Dec, team sent 5 real photos: top-down on the team mat, workbench 3/4, jersey mockup, 2 on the event track): do NOT let ChatGPT (or any image model) make car pictures or a 3D model. Image models redraw every pixel, so sponsor logos warp and the number gets guessed; a 3D model from photos is invented geometry. Real photos beat renders: top-down = hero/poster candidate, workbench = proof the sponsor logos are on the car, track = proof they compete (crop out the other team's car and the official banner). Jersey is a mockup: leave off. Cut-outs and crops done locally so pixels stay real; strip EXIF before publishing. ChatGPT only for text (a phone shot list). The real fix is CAD exports from the team. The nose number is a stylised 1 (reads like 7 at some angles; the top-view render shows a clear 1), so the site keeps 1. Gallery leads with the real team-mat photo (user: "make it with what they have", 18 Dec; WebP + JPG, EXIF stripped). The workshop and track photos were tried and REMOVED at the user's request. Desktop: mat photo full width, the 3 renders in one row under it, rear view below; counter reads 05. Questions are in `PLACEHOLDERS.md`.
  - Keep Archivo. Necto Mono (Collletttivo, OFL, credit needed) is optional for labels only, shown in the preview.
  - Micro-interactions: yes to the send button turning into a progress bar (5 of 5) and to the magnetic "Sponsor us" (pointer devices only, 6px). The origin-aware menu is the chairman's call. The dot-matrix hero car reveal comes only after a sharper render. No sliding pill, no photo shimmer.
  - Inspiration used: era-residence (magazine spacing) and terminal-industries (trailer-paced hero). All 3D, WebGL, cloth and cursor sites are skipped.
  - Not used: ECharts, img2threejs, DESIGN.md copies (they break our own identity), Republish and Death of Typography fonts.
  - Gate before merge: impeccable audit, web-design-guidelines, Lighthouse (DevTools MCP), WebKit and Firefox runs.
    - 18 Dec: Lighthouse (npm, local) desktop 100/100/100/100, mobile 92/100/100/100 (left-over hints are gzip/caching, which GitHub Pages does). Partner logos now lossless WebP in `<picture>` (same pixels, about half the size). Web-design-guidelines review: the magnet reads all boxes before writing; the "Message sent" panel takes focus (tabindex -1) so screen readers read it. WebKit and Firefox: blocked, the network does not allow cdn.playwright.dev; the user checks on real devices. Impeccable audit (18 Dec, read by hand because its launcher is not executable here): 17/20 (a11y 4, performance 3, theming 3, responsive 4, integrity 3). Open: the hero and studio renders show a number that reads as 7 while the text says 1; mobile LCP waits for the hero car's drive-in (by design); 44 hard-coded hex colours (P3).

## Council v13: camera views and touch-up (19 Dec 2026, user: "instead of showing the different photos move the cam of the car to show the different views and touch up on the car, the car still had white parts")
- 5 advisors, chairman verdict written inline. The "white parts" were the white competition sticker box on the sidepod (white "A" panel plus the official STEM Racing Malaysia logo) and the white helmet.
- Touch-up (`.claude/tools/touchup/touchup.py`, local pixel edits only, no image model): the sticker box is filled from the black sidepod around it (side and rear renders, and the grey blueprint stage); the helmet is toned to dark silver; the top render is cut out of its white background. A check stops the script if any pixel outside the edit masks changes, so partner logos are byte-identical. Untouched originals: `.claude/tools/touchup/src/`. This also takes the official STEM Racing logo off the site.
- Views: the 4-photo gallery is now one camera stage (`.cam`). Same car, lined up on one ground line: 01 side, 02 rear three-quarter (camera swings round), 03 top (camera rises, clear race number 1), 04 front wing (push-in on the same top render, capped at about 1.25x its real pixels so logos stay sharp). Shots cut through a short fade, never a double car. A tiny plan view with a square shows where the camera is; step buttons jump to each view; a hairline fills with progress.
  - 640px and up: the stage pins and scroll moves the camera (1.5 screens). Phones: no second pin; a swipe moves the camera with the finger and settles on the nearest view (a flick goes to the next).
  - No JS, reduced motion, old browsers and print: the three views side by side with captions.
  - The real team-mat photo stays under the stage (photo viewer, grows in on tablets and up). The front wing close-up photo and the 3/4 front render (shows a 7) are no longer used.
- Rejected: a 3D model or AI turntable frames (invented geometry), mirroring a render to fake the other side (reverses logos), repainting the 7.

## Council v14/v15: "is it too much?" (21 Dec 2026, user: "remove what you think is too much")
- The user showed two ChatGPT-made sites with a drag-to-rotate 3D car and asked for a "flyover" using the car itself. Council v15 (5 advisors, 5 reviews): the page is already too busy.
  - CUT: the ChatGPT 3D hero car (made-up geometry next to the real renders, about 800 KB gzipped, 4x all page code; the light version looked laggy). Only on a separate test branch, if ever, and only if it runs smoothly on an old iPad.
  - CUT: the partners drive-by and the season road (`.lane`). Partner logos sit still; season keeps its stacking cards and split-flap dates.
  - CUT: the sliding indicator on view buttons; any new pinned scroll.
- Added (all real renders, no new pin):
  - Hero "flyover": as the first screen scrolls away the camera rises over the car. The side view tips away and the team's top-down render (`images/sa-x-plan.*`, rotated so the nose points left, loaded after the page) takes its place. It replaces the old "speeds off".
  - Partners "On the car" (`.oncar`): the front wing close-up (`images/sa-x-wing.*`, 2576px); four partner buttons zoom to that partner's logo and dim the rest, never past 1.25 screen px per photo px. Signatric uses the small nose logo because the big wing one is cut off at the photo edge.
  - The "Sent" button holds for 1 s before the thank-you panel.
- New renders from the team (21 Dec): a 2576px top view of the whole car, the same nose top view and wing close-up at 2576px. The camera stage's top view is now 889x1385. The 3/4 renders still show a 7 and the competition sticker: not used. All made by `touchup.py` (cut-outs, helmet tone, EXIF dropped).
- Car moments now: 01 hero camera rise, 02 exploded blueprint pin, views camera stage, 05 contact park.

## Council v12: font and colours (19 Dec 2026, user: "the font looks shit and the colour scheme is wrong")
- Council 5 of 5: the navy/ultramarine look read as crypto/SaaS, not the team; the extended caps copied the logo and fought it; the italic serif was a second voice nobody wanted; the chrome text looked like a game title.
- The user picked Option 2 "Machined" from a two-option preview (artifact 7CbEZi8wBMFr2Ja7fHX7iH). Option 1 (Instrument Sans, sentence case) was not chosen.
- Type: Mona Sans only. Headlines uppercase, wdth 112, wght 640, -0.015em; second lines wght 300 silver (`.tone`, replaces `.serif`). Labels wdth 112 wght 600. Numbers wdth 75 wght 640, tabular. Buttons wght 600.
- Palette: black `#0b0b0c`, raised `#151517`, cards `#1c1c1f`, white `#f2f2f0`, silver `#c4c7cc`, steel `#8c9096`; aluminium chapter `#e4e5e7`, ink `#0b0b0c`, muted `#55575c`; blueprint ink `#1d1f23`. No blue, no tint. `--ultra` / `--ultra-lift` keep their names but now point at white and silver.
- Removed: the horizon SVG and blue glows (now a soft white studio light behind and under the car), the dot grid and the blueprint paper grid, the chrome gradient (word and logo mark now flat), the gradient on the light button, Newsreader. The spec-card foil is a plain white sheen.
- Tried and removed: a floor reflection under the car (invisible on a black car).
- This replaces the Council v11 palette and type notes below; its layout and effects stay.
- The car on every scroll (19 Dec, user: "with every scroll make the car do something"; this lifts the old "no scroll-linked car" rule for these moments). Real render only, always nose first (leftwards), transform only:
  - 01 hero: the car speeds off as the hero scrolls away (REPLACED 21 Dec by the camera rise, council v15); the tracking box fades.
  - 02 the car: the exploded blueprint pin, as before.
  - 03 partners: `.drive-by` (REMOVED 21 Dec, council v15).
  - 04 season: `.lane` (REMOVED 21 Dec, council v15).
  - 05 contact: `.park`, the car rolls in and brakes beside the contact list; it drives off when a message is sent.
  - Without JS, reduced motion, old iOS and print: every car rests in its final place (the lane is not sticky).
  - No ChatGPT or other image model was used: the car pictures stay the team's real render.

## Council v11: recording redesign (19 Dec 2026, full rebuild from the user's saved reels)
- Brief: the user sent a 78 s recording of saved design reels and asked for a full redesign that feels premium and hand-made. 5 advisors + chairman, then a palette round after the user sent two palettes ("sea sparkle", "noctilucent") and asked for the best blend with silver, white and grey.
- Palette (replaces the flat black/grey/white): "Noctilucent", tuned to silver.
  - Night `#090d16` (raised `#0f1420`, cards `#161c2b`), soft white `#f0f0f0`, silver `#b4bac3`, steel `#8b919b`.
  - Ultramarine `#2e4ad1` only for glows, large shapes and blueprint ink on paper. Lifted `#6f86ff` for small accents and focus on dark (raw `#2e4ad1` fails contrast on night).
  - Aqua-ice only as the hot point of the hero horizon line, never a fill (aqua sits near Mercedes teal).
  - Cool paper `#e9ecf1`, ink `#0b1020`, muted `#4f5664`.
  - Rejected: "sea sparkle" (violet breaks the no-purple rule); copper (looked "kids" before).
- Material: liquid chrome on the headline word "Engineered." and the logo mark only (sweeps once, never loops). Foil sheen on ONE card only: the spec sheet.
- Type: Archivo stays. Newsreader Italic (`fonts/newsreader-italic.woff2`, OFL, 13 KB) only for the second voice of chapter headlines and the footer line. No mono face.
- Layout: 5 chapters labelled "01 / 05" to "05 / 05": hero (car lit on a glowing horizon, tracking box "SA-X / No. 1"), the car (paper chapter: exploded blueprint, the spec sheet once, 4 views), partners, season (3 stacking cards, split-flap dates), contact. Footer with chrome mark, faint horizon and a live Kuala Lumpur clock.
- Effects lifted from the ban list for this build: text roll on nav links and buttons (pointer and keyboard focus; touch gets a press state), split-flap on the spec values and season dates, chrome sweep, single-card foil, stacking (season only), shard wipes at the arrowhead angle between night and paper, magnet on "Sponsor us" only (6px).
- Still banned: preloader, image trail, image sequence, custom cursor, sound, parallax, scroll progress bar, logo marquee, WebGL, any effect on partner logos (shown untouched), mono face, ghost word, hazard stripes, loops longer than 5 s.
- From the Waterllama app the user pointed to: springy, tactile press states (scale .97, overshoot ease) on every button, and a liquid edge on the send progress bar.
- Removed: the grey sections, hazard bands, the ghost "SA-X" word, the separate specs and gallery sections (folded into the car chapter), the odometer and the timeline beam.

## UX rules applied (Nov 2026, from the user's pasted tips)
- Dark sections use near-black (now `#0b0b0c`) and soft white `#f2f2f0`, not pure `#000`/`#fff`, so text does not glow. Cards are one step lighter.
- Package bars are monochrome: grey, silver, white. No bronze or gold colours.
- "Sponsor us" stays top right on every screen size. Under 360px it moves into the menu.
- Form:
  - labels sit above inputs
  - each error says how to fix it
  - a double tap cannot send twice
  - a slow connection shows a note
  - when offline, the message is kept and sent once the connection is back
- The open mobile menu dims the page, and a tap outside closes it.
- "Back to site" on the legal pages goes back in history, so the visitor returns to the same scroll position.

## Status (update this)
- 22 Dec 2026: v48 (the showroom site) is live on `main`. The lines below are older.
- The redesign is live on `main` (PR #3, merged 1 Dec 2026). New work goes on branch `claude/laughing-curie-1nayu5`, then a pull request.
- PR #5 (car-led hero, blueprint lines, partners row, animation round) is open and NOT merged, so the live site still shows the older version. Merge only with the user's yes.
- PR #2 (Claude skills, `claude/add-claude-skills`) is open.
- 19 Dec 2026: the council v11 redesign, with the v12 font and colours, is on `claude/laughing-curie-1nayu5` (PR #5, still NOT merged). Preview: the private artifact VKHtk6ApcsurxkULrSM5Ry.
  - Apple-style touches: reading light on the two big intro paragraphs (dim words at 0.62 opacity so they still pass contrast), the team-mat photo grows into place, springy presses, headline reveal and link roll on the legal pages (`js/doc.js`), a short entrance on the 404.
  - Review agents (design, brand, QA) ran; QA fixes applied (focus rings, menu keyboard focus, tap targets 44px, small-screen sizes). The footer lift (`reveal-foot`) was removed: it caused layout shift.
  - Device check (19 Dec, user: "work on Mac, Windows, iPad and phone"): code read by hand for old Safari/Firefox (ES5 only, no newer CSS, inputs 16px so iOS does not zoom); Windows scrollbars forced on (`.claude/tests/winsb.js`): no sideways scroll at 1024 to 1920 on all pages; touch taps on iPhone SE/13, iPad 7, iPad Pro, Pixel 7, Galaxy S9+ (`touch.js`): menu, jump links, Sponsor us, copy, photo viewer and all car moments work; fixed the season road jumping to the end on tall iPad screens (`lanep.js`).
  - Real Safari (WebKit) and Firefox engines now run here (the user allowed the Playwright download hosts on 19 Dec; installed with `cli.js install webkit firefox` + `install-deps`). `.claude/tests/xeng.js`: all 4 pages at 9 widths plus iPhone SE/13 and iPad 7/Pro in WebKit: no overflow, no errors, font loads, all car moments move, road sticks. Fixed: on phones the hero car started shifted left at rest; the hero exit is now measured from the top of the page (`herop.js`, same in all 3 engines).
  - 19 Dec: camera views and car touch-up (council v13, above). Tested: axe 0, no overflow or errors, CLS 0, buttons 114/115 (only the missing PDF), camera stops and swipe in Chromium, WebKit and Firefox.
  - Tests: axe 0 on all 4 pages, no overflow or errors at 12 sizes and 19 devices, CLS 0, buttons 132/133 (the prospectus PDF does not exist yet), Lighthouse mobile 96/100/100/100, desktop 100s. WebKit and Firefox tested since 19 Dec (see above); real devices are still the user's final check.
- Contact form is live on Formspree `mrpqvndo` (own fetch code, no Formspree script, so no third-party load).
- Taken off on 30 Nov 2026 because the team had not confirmed them: the package prices and cards, the Team section and its roles, the season goals, the process steps, the FAQ, the reply promise and the "what happens next" steps.
  - Their CSS is kept ready for when the team confirms the details.
- Open questions for the team are in `PLACEHOLDERS.md`.

## Working style (saves credits)
- The user wants short, plain answers and low credit use.
- Run deep-research or the council only when the user asks. The style/background/effects question has already been counciled twice; reuse the verdict above.
- Ask before assuming facts about the team.
