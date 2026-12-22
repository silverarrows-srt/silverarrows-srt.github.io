# Questions for the team

The site shows only facts the team has confirmed. Anything unknown is left off the site until the team answers.
Ask the team captain these questions, then send the answers to Claude.

## Needed before launch
1. **Team.** What are the first names and roles of the five members? Can we show them, and photos too (with their parents' permission)? The Team section comes back once we have this.
2. **Sponsorship.** Should the site show packages with prices? If yes, give each package's name, its price in RM, and what the sponsor gets.
3. **Central Regional Finals (26–27 Aug 2026).** What was the final placing? Did the team win any awards, or qualify for the next round?

## Nice to have
- **What sponsors got back (22 Dec).** What did the team do for each partner this season (posts, visits, parts on show)? The World Finals 2026 rules score this.
- **Community work (22 Dec).** Has the team taught or shown the car to younger students or the community? The same rules score it.
- **AI tools (22 Dec).** The website was built with AI help. The World Finals 2026 rules (C2.18) allow AI but every use must be written in the official AI log, and honest use does not lower the score. Check whether Malaysia asks for the same.
- **Next season (22 Dec).** Is the team racing again, and when? The last date on the site is August, so it can look as if the team has stopped.
4. A WhatsApp or phone number for sponsors (optional).
5. The next event and its date, if there is one.
6. The original logo files (SVG) and bigger car renders (3000 px wide or more, the 3/4 front view on a transparent background), or a real photo of the SA-X (for example in someone's hand, to show its size). The hero car can only get bigger once this exists. The current renders show race number 7 on the nose (the hero car too); the real number is 1, so new renders with 1 are needed. Also, if possible: the side view and top view exported from the team's CAD as line drawings (SVG, DXF or PDF), so the car drawing on the site uses the real geometry.
7. A sponsorship PDF. Upload it as `docs/silver-arrows-sponsorship.pdf`, then find `class="prospectus" hidden` in `index.html` and delete the word `hidden`.
8. Official sponsor logos (a white PNG or SVG from each sponsor).
9. A real team photo (all five, with the car if possible), with permission from everyone and their parents. Sponsors trust real faces more than renders.
10. Any real result, once there is one (placing, award, fastest lap). It goes right under the "Sponsor us" button as proof.

## Confirmed and on the site
- Car SA-X: drag force 0.33 N (including all variables), weight 64 g, best lap time 1.371 s. Top speed 80 km/h comes from Instagram. Race number 1 (confirmed 4 Dec 2026).
- Partners and their roles come from Instagram: Signatric, bringCAD, TR Colossum Motorsport and Tempest Racing.
- Dates: 26 Jul, 20 Aug and 26–27 Aug 2026.
- Contact: silverarrows.contact@gmail.com and Instagram @silverarrows_srt.

## Setup to check
- **Formspree** (form `mrpqvndo`):
  - In the Formspree dashboard, set the email that receives messages to silverarrows.contact@gmail.com.
  - Send one test message after launch.
  - Turn on reCAPTCHA if spam appears.
- **Privacy and terms.** Ask a teacher or a parent to read `privacy.html` and `terms.html`.

## Before launch (your own launch rules)
- [ ] Custom domain and HTTPS. The steps are in `README.md`.
- [x] Favicon.
- [x] No "made with AI" tag.
- [x] Privacy and terms pages.
- [x] Custom 404 page.
- [ ] Test on a real iPhone and a real Android phone after it goes live.

- Car mechanics for the drawing: does the SA-X have tether-line guides (eyelets) and wheel bearings? Where are they? The drawing shows only parts we know (wheels, front axle, hubs, CO2 cartridge).
- **Car touch-up (19 Dec).** On the site's renders, the white competition sticker box (white "A" plus the STEM Racing Malaysia logo) was filled in with the black sidepod around it, and the white helmet was toned to dark silver. Partner logos were not touched. Is the team happy with that, or do they want the sticker shown?
- **Race number (checked 18 Dec).** The nose number is a stylised 1 with a long top stroke, so in some photos it reads like a 7. The top-view render shows a clear 1, so the site keeps 1.
- **Real photos (sent 18 Dec).** The team-mat photo is now in the gallery (location data removed); the workshop and track photos were left out. Please send the original files (not WhatsApp copies) so they can be sharper. Who took the track photo? The jersey picture is a mockup: is the jersey printed yet?
- **Finish.** The site says "glossy black" (from Instagram), but the photos show a textured matte finish. Which is right?
- **CAD exports.** Can bringCAD export the SA-X from CAD: side, top and front 3/4 renders at 3000 px or wider on a transparent background, and a side line drawing (SVG or DXF)?
- **Car length.** How long is the SA-X in mm? (Only 64 g is confirmed.)
- **What a sponsor gets (19 Dec, redesign).** Where does a new sponsor's logo go on the car, and how big? Are there sponsor levels? The site only says "On the SA-X, at race events, Instagram, this website" until the team confirms more.
- **Partner logo rules.** Do Signatric, bringCAD, TR Colossum Motorsport or Tempest Racing have logo guidelines (colour, minimum size, clear space)? The site shows each logo untouched on a dark plate.
- **Tempest Racing's role.** The site only says "Media partner". What does the partnership cover (photos, video, posts)?
- **Bahasa Malaysia.** Would a Malay version of the page help with local sponsors?
- **Lap time (22 Dec, trial design).** Was the 1.371 s best lap run on the full 20 metre competition track? The trial design is built around that number.
