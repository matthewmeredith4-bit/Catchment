# Catchment: visual and interaction ideas

Section F of the overnight brief of 5 December 2026 (`docs/briefs/2026-12-05-overnight.md`), kept here as the standing reference for visual work, with what was built that night and what is left for Matt's visual run.

## Status after the design build (5 Dec 2026)

The look is now set by `docs/design/design-plan.md`, and the main theme is the 3D low-poly board (`v1/ui/board3d/`); the paper map below is the second theme and the fallback. Built from this list since the overnight run: touch gestures and a camera, motion with one curve and four timings, the bottom sheet, queues and ambulances as figures on the model, landmarks, the opening, grade stamps, memo cards and tints for Outbreak. Still open from this list: a true Belfast inset or cluster, the hospital cutaway in 3D, time of day, 3D vignettes on the menu. What was built and what was left is in `docs/reviews/2026-12-05-design-report.md`.

## Status after the overnight run (5 Dec 2026)

**Built**
- Map crowding (B3): built hospitals are nudged at least 36 screen units apart, with a thin leader line back to the true site; every mark, bar and label is sized in screen units, so nothing shrinks with the map; stations fade during a run.
- Queues as marks (B1): ambulances held are small vans (up to 6), people queueing in A&E are dots (up to 30); past the cap the label gives the count.
- Hospital cutaway (B2): tap a hospital during a run to see inside it for that day: A&E dots (ringed when waiting for a bed), ward beds in use, held by someone waiting for care, free, closed or escalation, intensive care, maternity and the vans outside. The numbers under it can be tapped.
- Restyle (B4): the menu is a map cover (teal band, the NI sheet, numbered rows); the decision round is a memo with a ruled kicker, a phone-call slip and a visible Choose on each option; headlines are a newspaper strip with a masthead rule; info cards carry a legend-style edge; the Daily has its own card hand, sparkline and move list.
- Quick wins: hatched amber health bars (texture as well as colour), one easing curve (`--ease`, 180 ms and 400 ms), buttons sink when pressed, the Daily's live number rolls to its new value, reduced-motion respected, Barlow served from `v1/fonts/` (no outside request).

**Left for Matt's visual run**
- A true Belfast inset and real Belfast geography (tonight: nudging and the trust-area zoom only).
- One slim phone header: it is still up to three rows (buttons, budgets, goal).
- A key for the map's marks and the three pressure states (comfortable, stretched, overflowing, plus the darker "running hot"); place names on the map.
- The figures table under the cutaway repeats it; put it behind "Show the figures".
- The Daily's hospital rings differ from the replay's squares and bars; pick one.
- The report-screen map is a thumbnail on a phone.
- COVID-19 measures are still nine drop-downs; the 1348 novelty and the mosquito-virus mode have no look of their own.
- Rolling numbers beyond the Daily, the undo eraser fade, a fold crease and scale bar on the menu cover.
- More themes (Mini Metro brights, data journalism, cosy toy model): colours, type and motion are all CSS variables in `v1/ui/style.css`, and nothing is styled inline.

**Learned tonight**
- Sizing marks in screen units (not map units) is what makes a phone map readable; do it for every new mark.
- Overlays over the map are the main thing that hides trouble on a phone. One at a time, and narrow.
- Amber and red leak into decoration easily (slips, live figures, chart bands). Keep them for pressure only.
- A fresh-eyes screenshot review after each visual change finds what the builder no longer sees; `node v1/tools/shots.js <outdir> [phone|tablet|desktop]` makes the set in about two minutes a viewport.

---

## F. Visual and interaction direction (for tonight's Part B and Matt's later visual run)

Overall feel: **a beautifully printed map that has come to life.** It should be calm, crafted and warm, not a dashboard or an "AI app". Restraint like Mini Metro, satisfaction like Dorfromantik, honesty like a good data graphic. Items marked ★ are quick wins to build tonight. The rest is for Matt's visual run.

### Look
- **Paper and ink.** Warm paper background with a very faint grain (SVG noise at about 3% opacity), ink-coloured line work, and colour used sparingly. Suggested starting palette, to be refined and colour-blind-checked:
  - paper `#F4EFE4`
  - ink `#2B2A28`
  - secondary ink `#6E6A62`
  - water `#A9CBDA` (deep `#5B8DB0`)
  - land tint `#E6E8D2`
  - roads `#D9A066`
  - calm / capacity `#2F7F7A`
  - amber pressure `#E0A019`
  - red pressure `#C2412D`
- **Type.** One serif for place names, lettered like a real map (small caps for counties, italics for water such as *Lough Neagh*), and one clean humanist sans for the interface with tabular numbers. Self-host free fonts (for example Source Serif and Inter, or IBM Plex Serif and Sans).
- **Marks.** Hospitals as simple geometric symbols sized by beds, like an OS symbol legend. Patient types keep their shapes (● ▲ ■ ◆ ▬). No clip art, emoji or 3D.
- **Pressure is drawn, not written.** Ring thickness, hatching density and queue length show strain. Colour reinforces them but is never the only signal (colour-blind safe).
- ★ **Health bars** as thin ruled bars under each hospital that fill with hatching, turning amber then red, with the exact figure on tap.

### Motion
- ★ **One easing curve everywhere** (ease-out cubic, 180–400 ms). The camera glides when focusing an area. No bounce except a single soft overshoot when placing.
- **Patients move along real road lines**, not straight lines, as small dots that bunch visibly when things back up.
- ★ **Numbers roll** like an odometer when they change, rather than jumping.
- When a hospital tips into red, give one slow pulse. Don't flash continuously.

### Interaction feel (the small things)
- ★ **Buttons:** on press, the button sinks 1–2 px and its ink edge thickens (about 80 ms), then springs back on release. Disabled buttons look printed in faded ink. No glow, gradient or heavy shadow.
- **Placing a hospital:** it snaps to the nearest allowed town with a slight magnetic pull. On drop, the symbol "stamps" down with a tiny ink spread, and its catchment floods out as a soft watercolour wash showing who it now covers. Before you drop, the live preview shows travel-time changes on nearby towns (like Islanders' score preview).
- ★ **Undo:** the last mark is "rubbed out" with a quick eraser fade.
- **Tap any number** to get a small paper tag folding out: value, source and grade stamp (A–D in a small circle, like an inspection stamp).
- **Optional sound, off by default:** pencil scratch on place, paper rustle on cards, a soft bell at year end. **Optional haptics** on Android: a light tick on snap.
- **Guided first minute:** a single hand-drawn pencil circle around the first thing to do, which disappears once it's done.

### Screens
- **Menu:** the cover of a folded OS map: title, a small NI outline, and four modes as legend entries. Not a grid of cards.
- **Decision rounds** (NI mode): two or three paper memos laid on the map ("From: Department of Health"), each showing cost, delay and an evidence-grade stamp. Choosing one stamps it APPROVED.
- **Headlines:** a newspaper strip sliding in from the edge, in a column rule and serif headline, never covering the controls. **Calls:** a small line-drawn handset that rings, with the call transcript as a note.
- **Report card:** a typed letter on Department letterhead (invented) with "Well done… however" and the four grades as rubber stamps.
- **Hospital close-up (B2):** a simple isometric or cutaway line drawing, like an architect's section: A&E, wards and car park with vans, filling with figures.
- **Daily:**
  - the zoomed area map as a "situation board", with the flood spreading turn by turn as a blue wash and closed roads as red dashes;
  - the coming threat shown as a faint outline before it lands (Into the Breach style);
  - cards as a hand of index cards at the bottom, played onto a 4-slot timeline strip;
  - the results screen as an annotated move list (!, ?, ??) next to the best line, with a replay toggle.

### Games worth studying (for feel, never to copy)
- Mini Metro and Mini Motorways: restraint and motion.
- Dorfromantik and Islanders: placement satisfaction and score preview.
- Into the Breach: fully telegraphed threats, which suit the Daily.
- Frostpunk: decisions under pressure and laws with real downsides.
- Two Point Hospital: readable queues.
- Plague Inc.: news ticker pacing.
- Townscaper: tactile joy.
- Wordle and the NYT games: daily ritual and share line.
- Chess.com puzzle review: move annotations and showing the best line.

### Accessibility
- Shapes as well as colours.
- WCAG AA contrast.
- 44 px tap targets.
- A "reduce motion" setting that turns off pulses and flow animation.
- Keyboard access for every control.
