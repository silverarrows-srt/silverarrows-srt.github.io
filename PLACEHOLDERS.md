# Questions for the team

The site shows only facts the team has confirmed. Anything unknown is left off the site until the team answers.
Ask the team captain these questions, then send the answers to Claude.

## Needed before launch
1. **Team.** What are the first names and roles of the five members? Can we show them, and photos too (with their parents' permission)? The Team section comes back once we have this.
2. **Sponsorship.** Should the site show packages with prices? If yes, give each package's name, its price in RM, and what the sponsor gets.
3. **Central Regional Finals (26–27 Aug 2026).** What was the final placing? Did the team win any awards, or qualify for the next round?

## Nice to have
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
- **Race number (urgent, 18 Dec).** The team's new track photos and the renders show **7** on the nose. The site and `llms.txt` say **1** (from the user, 4 Dec). Which is right? If 7, change it in `index.html`, `llms.txt` and `CLAUDE.md`.
- **Real photos (sent 18 Dec, not on the site yet).** Can we use them? Please send the original files (not WhatsApp/Instagram copies). Track photos show another team's car (#02) and the official STEM Racing banner: OK to use cropped? Who took them? The jersey picture is a mockup: is the jersey printed yet?
- **CAD exports.** Can bringCAD export the SA-X from CAD: side, top and front 3/4 renders at 3000 px or wider on a transparent background with the right number, and a side line drawing (SVG or DXF)?
- **Car length.** How long is the SA-X in mm? (Only 64 g is confirmed.)
- **TR Colossum Motorsport** logo is not visible on the car in the photos. Is it on the car somewhere?
