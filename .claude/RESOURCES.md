# Resources the user gave (18 Dec 2026) and how each is used

Council v7 decided where each one fits. Full verdict in CLAUDE.md, section "Council v7".

## Code libraries (GitHub)
- anime.js: https://github.com/juliangarnier/anime (site: https://animejs.com). USED: v3.2.2 in `js/vendor/anime.min.js` for the car line-drawing reveal. v4/v5 do not run on iOS 12 to 13.3.
- Watermelon platform: https://github.com/WatermelonCorp/watermelon-platform. USED as the skill `make-interfaces-feel-better` (MIT) in `.claude/skills/`.
- React Bits: https://github.com/DavidHDev/react-bits. Not used (React; ideas only).
- Motion Primitives: https://github.com/ibelick/motion-primitives. Not used (React; ideas only).
- Apache ECharts: https://github.com/apache/echarts. Not used (no data charts on the site).

## Design skills (GitHub)
- impeccable: https://github.com/pbakaus/impeccable. Already an org plugin; run its audit before merge.
- Vercel web design guidelines: https://github.com/vercel-labs/agent-skills. USED as `.claude/skills/web-design-guidelines`.
- Chrome DevTools MCP: https://github.com/ChromeDevTools/chrome-devtools-mcp. For Lighthouse and performance traces. Installed per session only; add it again with
  `claude mcp add chrome-devtools --scope user -- npx -y chrome-devtools-mcp@latest --headless --isolated --executablePath=<chromium path>`
- awesome-design-md: https://github.com/VoltAgent/awesome-design-md. Not used (copies of other brands break our identity).
- img2threejs: https://github.com/img2threejs/img2threejs. Not used (no 3D on the site).
- The user's own `ux-principles` skill (58 principles) is in `.claude/skills/ux-principles`.

## Inspiration sites
1. Immersive Garden: https://immersive-g.com
2. Why Zero: https://why.zero.university
3. Outpace Studios: https://outpacestudios.com
4. Era Residence: https://era-residence.com (USED: magazine-like spacing)
5. Terminal Industries: https://terminal-industries.com (USED: hero paced like a trailer)
6. The Line: https://thelinestudio.com
7. Garcy Studio: https://garcy.studio
8. 6G Studio: https://6g-studio.com
9. Mecha Corporation: https://mechacorp.ai
10. Igloo: https://igloo.inc
11. Active Theory: https://activetheory.net
12. Premotio: https://premotio.com
13. Vibe Studio: https://hellovibe.co
14. SLSH Studio: https://slsh.studio
15. Quang Studio: https://quang.studio
16. First Frame: https://firstframe.fr
17. Shopify Editions: https://www.shopify.com/editions

The 3D, WebGL, cloth and cursor effects on these sites were skipped on purpose (banned or break on old iPads).

## Font foundries
- Death of Typography: https://deathoftypography.com. Not used (licence unclear).
- Collletttivo: https://www.collletttivo.it. Optional: Necto Mono for small labels only (OFL, credit needed). Downloads need the host collletttivo-directus.luigigorlero.com allowed.
- Republish: https://republi.sh. Not used.

The site keeps Archivo.
