# Catchment design plan: look, feel and polish

5 Dec 2026 · Matt. A copy of the Claude doc "Catchment design plan: look, feel and polish" (https://claude.ai/artifact/Mn6pFvjiaJiaFJGKrgU33M). If the two differ, the doc is newer.

**Updated 6 Dec 2026 (playtest run 3).** The "raised tile on a paper table" is dropped. Northern Ireland's own outline now fills the screen as an interactive 3D map: no board, no table, the sea fading out with distance. The sections below are rewritten where that changes them; the frames for this direction are in `docs/design/style-frames/run3/`.

## Direction

Catchment is a **tilted, low-poly model of Northern Ireland that fills the screen**: a crafted map you can spin, pinch and tap, where hospitals rise as blocks sized by their beds and pressure shows as queues, light and colour on the model itself. It should feel like a toy you want to touch, built on real data, never like a dashboard or an "AI app".

Three ideas carry everything else in this plan:

1. **The model is the interface.** You act on the map, not on panels. Tap a hospital to open it, drag to build, pinch to zoom into a trust. Text appears only when you ask for it.
2. **Everything responds.** Every touch gets an answer within 100 ms: a press, a sound, a small movement. Nothing on screen ever just snaps.
3. **Restraint makes it premium.** A few colours, one typeface family, one way of moving. Quality comes from getting the small details right, not from adding effects.

### Why low poly over the other styles

| Style | What it looks like | Fit for Catchment |
| --- | --- | --- |
| **Low-poly diorama** (chosen) | Chunky faceted shapes, flat colours, soft light, slight tilt | Reads well at phone size, cheap to build in 3D, height can carry data (beds, pressure), easy to add NI landmarks |
| Paper cut-out | Layered paper with soft shadows, pop-up book | Lovely, but layering is flat, so beds and queues are harder to show |
| Clay or toy model | Rounded plasticine shapes | Charming but heavier to render, and can feel childish for a serious subject |
| Flat minimal (Mini Metro) | Clean 2D shapes, bright colours | Easiest, but it is where the game already is, and Matt wants more depth |
| Hand-drawn watercolour | Illustrated travel map | Beautiful, but needs real illustration skills and is hard to animate |

The current Ordnance Survey paper look carries over as a **theme detail**, not the style: the place-name lettering keeps its map feel, and the paper map itself stays as the second theme and the 2D fallback.

**What stays out:** realistic 3D, dark night-time heat maps, glowing neon, gradients for decoration, emoji, stock icons, and anything that looks generated.

## The world

Northern Ireland's outline fills the screen, with the real coastline, stepped hills and Lough Neagh cut into the middle. There is no tile and no table: the sea runs to every edge of the screen and fades to a pale haze with distance. It is recognisably NI at a glance, without being a satellite map.

### The terrain

- **No board edge.** The land meets the sea at a pale shore, and the sea fades from water blue to haze (`--water` to `--haze`) so nothing ever shows a corner or a rim. The camera is framed on NI's own outline, not on a rectangle around it.
- **Height from real elevation data, exaggerated and stepped** into ten terraces on a 0.75 km grid (`v1/terrain.json`, made by `v1/tools/make_terrain.js`), with a slightly darker green for each band, so the Mournes, Sperrins, Antrim Plateau and the glens read as low-poly hills. The coast comes from the same grid, so there are no blank patches where the outline and the heights disagree.
- **Lough Neagh, Lough Erne and Strangford Lough** cut into the land as water, the same colour as the sea.
- **Towns as small clusters of 3–10 pale blocks**, more blocks for bigger towns. Belfast is a denser block cluster.
- **Roads as thin raised strips** along the real main routes (M1, M2, A1, A5, A6 and so on). Patients travel along them.
- **The Irish border is a dashed line on the ground.** The land does not stop at it: it carries on for about 16 km and fades softly into the haze, so the North West and South Armagh do not look like islands and nothing is greyed out.

### Northern Ireland nods (subtle, never kitsch)

| Landmark | Where | How it looks |
| --- | --- | --- |
| Harland & Wolff cranes (Samson and Goliath) | Belfast docks | Two small yellow gantries, the most recognisable shape on the board |
| Giant's Causeway | North Coast | A cluster of hexagonal columns stepping into the sea |
| Mourne Mountains | South Down | The tallest peaks, with a faint thin line for the Mourne Wall |
| Lough Neagh | Centre | Largest water shape; a couple of tiny fishing boats |
| Peace Bridge and city walls | Derry/Londonderry | The curved bridge over the Foyle and a ring of wall |
| Dark Hedges | North Antrim | A short avenue of bent beeches leaning over a road |
| Puffin and Rathlin West Light | Rathlin Island | One oversized puffin and the upside-down lighthouse on the cliff |
| Dunluce Castle | North Coast | A broken keep and gable on the cliff edge |
| Lighthouses (St John's Point, Mew Island) | Coast | A few lighthouses that blink slowly at night-time speeds |
| Strangford ferry | Strangford Lough | A tiny boat crossing when the clock runs |

Rule: landmarks are scenery only. They never cover a hospital or a label and stay modest. The Giant's Causeway is always shown. The others grow in only once you zoom in (below about 0.8 of the home view); on the menu they are all there, and a tap names one. A landmark steps aside when a hospital stands within about 40 px of it.

### Hospitals

- **A hospital is a stack of blocks whose height is set by staffed beds.** A 900-bed site like the Royal is clearly taller than a 100-bed site like the South West Acute. Use a stepped scale (one storey per 100 beds, rounded) so heights are easy to compare.
- **Departments are coloured blocks on the roof or beside the base**, matching the patient shapes: A&E, stroke, heart, trauma, mental health. You can see at a glance what each hospital has.
- **Pressure shows on the building itself:** windows light up warmer as occupancy rises, the roof outline turns amber then red, and a slow pulse starts at the top when it overflows.
- **Queues form outside:** tiny figures lining up at the A&E door, ambulances parked in a row in front (one van per held ambulance, then a count once it overflows).
- **GP surgeries, care homes and crisis teams** are small single-block markers, so hospitals stay the focus.

### Light and colour

- **One soft key light from the top left** and a gentle ambient fill. Shadows are soft and short, falling onto the paper table.
- **Palette:** a small set of muted, warm colours for the land and the town, so the pressure colours stand out.

| Role | Colour | Hex |
| --- | --- | --- |
| Table (paper) | warm off-white | #F3EEE3 |
| Land, low | sage | #CBD5B4 |
| Land, high | moss | #9DAE86 |
| Water | soft blue | #9EC3D3 |
| Town blocks | stone | #E9E3D6 |
| Roads | sand | #D8B98A |
| Ink (text, outlines) | charcoal | #2A2A28 |
| Capacity (calm) | teal | #2F7F7A |
| Pressure, amber | amber | #E0A019 |
| Pressure, red | brick red | #C2412D |
| Landmark accent (cranes) | H&W yellow | #F2C230 |

Amber and red are used only for pressure. Patient types keep their shapes as well as their colours, so the game still works for colour-blind players.

### Time of day (optional, later)

The light slowly shifts through the day during a run: a warm morning, a bright midday and a dusk where windows glow. It shows time passing without a clock, and makes overnight queues feel real. It is never the dark heat-map style; dusk stays light and readable.

## Layout and navigation

The model fills the whole screen. Everything else sits in two places: a slim top bar and a **bottom sheet** that you swipe, the same pattern as Google Maps and Apple Maps.

### The screen

- **Top bar (one line, about 44 px):** the mode name, the date or turn, the one headline score, and pause. Nothing else. On a phone it hides when you drag the map and comes back when you stop.
- **Bottom sheet:** everything you read or choose lives here: hospital details, info cards, decision rounds, the report card.
- **Action tray:** the build tools (hospital, GP, care, crisis team) as a row of round buttons that sits on top of the sheet's slim state. During a run it turns into the speed control.
- **Alerts** (headlines, calls) appear as small slips at the top edge under the bar, never over the controls, and stack at most two.

### The bottom sheet

The sheet has three heights, and it always snaps to one of them:

| State | Height on phone | What it shows | How you get there |
| --- | --- | --- | --- |
| Peek | about 72 px | One line: the selected thing and its key number, or the tray | Swipe down, or tap the map |
| Half | about 45% of the screen | The main details, with the map still visible above | Tap the peek, or swipe up once |
| Full | about 92% | Everything: sources, history, long cards | Swipe up again |

How it behaves:

- **Follows your finger 1:1** while dragging, with a small grab handle (36 × 4 px) at the top.
- **Snaps by velocity, not just position:** a quick flick goes to the next state even on a short drag.
- **Rubber-bands** if you pull past the top or bottom, then springs back.
- **The map dims slightly** (about 8%) when the sheet is full, and tapping the dimmed map drops the sheet to peek.
- **Content scrolls inside the sheet** only when it is at full height; otherwise a drag moves the sheet.
- **Swipe down from peek** dismisses it completely (the tray stays).
- **On desktop,** the sheet becomes a side panel on the right (about 380 px) that can collapse to a thin strip, with the same three states.

### Gestures on the map

| Gesture | Phone | Desktop |
| --- | --- | --- |
| Pan | One-finger drag | Click and drag, or arrow keys |
| Zoom | Pinch | Scroll wheel or trackpad pinch, + and − keys |
| Rotate | Two-finger twist, or the two turn buttons beside the compass | Right-click drag, Ctrl and drag, Q and E keys, or the turn buttons |
| Tilt | Two-finger drag up or down | Shift and drag |
| Select | Tap | Click |
| Focus a trust area | Double-tap it | Double-click |
| Back to all of NI | Tap the small compass, or pinch out | Click the compass, or Escape |

### The camera

- **Default view:** tilted about 35° from above, NI's outline filling the free part of the screen, north at the top. Every mode starts north-up, framed on the area in play.
- **Limits:** you can rotate freely but tilt only between 20° and 60°, so you never lose the map. Zoom stops at a sensible closest view of one hospital.
- **Momentum:** a flicked pan glides and slows down naturally.
- **Focusing glides:** tapping a hospital or trust moves the camera smoothly to frame it (about 500 ms), rather than jumping.
- **The compass** is always on screen in play, with a turn button either side (30° a tap). Tap the compass to ease back to north-up; tap again for the home view.
- **Markers and groups:** a hospital's marker is a fixed size on screen, 14 to 28 px in five bands by beds, and always sits on its true position. Labels move to find room; markers never do. At the home view, hospitals whose markers would touch become one marker with a count; the first step of zoom splits every group, and a tap on a count zooms in. Possible sites are hidden until the Hospital tool is on, then drawn as small flat rings with the one nearest your finger picked out; one tap on a ring builds.

## Premium feel, down to the smallest detail

What makes an interface feel premium is mostly invisible: every touch answers instantly, nothing jumps, states change smoothly, and the same small rules apply everywhere.

### Buttons

| Moment | What happens | Detail |
| --- | --- | --- |
| Rest | Flat fill, 1 px inner edge slightly darker than the fill, no shadow or a very soft one | Corner radius 12 px for buttons, 999 px (pill) for chips and the tray |
| Hover (desktop) | Fill lightens about 4%, cursor becomes a pointer | 120 ms; nothing moves or grows |
| Press | Shrinks to 97% and darkens about 6%, shadow tightens | Starts on **pointer down**, not on release, so it feels instant (under 50 ms) |
| Release | Springs back with a tiny overshoot | Spring, about 250 ms; the action fires on release |
| Drag off while pressed | Cancels without firing, springs back | Like iOS: you can change your mind |
| Focus (keyboard) | A 2 px ring in the accent colour, 2 px out from the edge | Only for keyboard use (`:focus-visible`), never after a tap |
| Disabled | 40% opacity, no press response | A tap still gives a short shake and the reason as a tooltip ("Not enough budget: £12m short") |
| Loading | The label stays, a small spinner replaces the icon | The button keeps its width, so nothing jumps |
| Success | A brief tick replaces the icon, then returns | About 900 ms |

Other button rules:

- **Tap targets at least 44 × 44 px,** even when the visible button is smaller.
- **One primary button per screen** (filled), everything else secondary (outlined) or quiet (text only).
- **Icons from one custom set,** drawn on the same 24 px grid with the same stroke weight, never stock icons or emoji.
- **Labels are verbs** ("Build hospital", "Run 10 years"), never "OK" or "Submit".

### Cards, chips and toggles

- **Cards lift slightly** when touched (shadow grows a touch) and can be dragged or swiped where it makes sense.
- **Choice chips** (decision options, crisis cards) have a clear selected state: filled, with a small tick, plus a light press. Only one moves at a time.
- **Toggles slide** with a spring, and the track colour fades between states rather than switching.
- **Sliders** (bed numbers, budgets) show the value in a bubble above your thumb while dragging and tick lightly at round numbers.

### Numbers

- **Tabular figures everywhere,** so numbers do not shift sideways as they change.
- **Numbers roll** to their new value over about 400 ms, digit by digit, like an odometer.
- **A change flashes its direction once:** green-teal for good, amber for bad, a small ▲ or ▼ beside it, fading after a second.
- **Big numbers are formatted for people:** "£1.2bn", "14,300", "4 h 12 min", never "1200000000".
- **Every number can be tapped** for its source and evidence grade, with a faint dotted underline as the only hint.

### Placing and building

- **A ghost preview follows your finger** with the coverage it would add, shown as a soft wash over the towns it would serve.
- **Snap to allowed sites** with a gentle magnetic pull and a light haptic tick when it locks on.
- **Invalid spots** show the ghost in grey with a short reason, and it slides back on release.
- **Building animates:** the blocks rise from the ground floor up, one storey at a time (about 600 ms in total), with a small puff of dust.
- **Removing** sinks the building back into the ground, and the budget number rolls back up.
- **Undo** is always one tap away and reverses the animation.

### Haptics (phones that support it)

- Light tick: snapping to a site, slider round numbers, sheet snapping to a state.
- Medium bump: confirming a build or decision.
- Warning buzz: a hospital going into the red, a call coming in.
- Never on every tap; haptics are for moments that matter. On iPhone the web cannot trigger haptics, so this is Android only unless the game is wrapped as an app later.

### Sound (off by default, one tap to turn on)

- Soft, wooden, tactile sounds rather than beeps: a click for buttons, a gentle thunk when a building lands, a paper slide for the sheet, a quiet phone ring for calls, a low swell when a hospital overflows.
- All sounds under half a second, quiet, and never for deaths or bad outcomes as "points".
- A calm background ambience (wind, distant traffic, sea) that rises slightly as pressure builds.

### Loading and empty states

- **No blank screens:** the board fades up from the paper table while data loads; skeleton shapes stand in for anything slow.
- **First launch** shows the model assembling itself: the tile rises, water fills the loughs, towns pop up, landmarks appear last. About 2 seconds, skippable with a tap.
- **Empty states say what to do next** ("Tap a town to build your first hospital"), with the town itself gently pulsing.

### Small touches that add up

- Text cannot be accidentally selected while dragging; long-press is reserved for the game.
- The page never zooms or bounces like a website on a phone.
- The game remembers your camera view, sound setting and sheet height between sessions.
- Tooltips appear after a short pause (about 400 ms) on desktop, and as a long-press on phones.
- Every screen can be closed the same way: swipe down, tap outside, or Escape.

## Motion system

Every animation in the game uses one of four timings and two kinds of movement, so the whole game moves with one personality. Motion always explains something: where a thing came from, where it went, or what changed.

### Timings

| Name | Duration | Used for |
| --- | --- | --- |
| Instant | 80–120 ms | Press states, hover, toggles, small colour changes |
| Quick | 180–250 ms | Chips, tooltips, number flashes, small cards appearing |
| Standard | 300–400 ms | Bottom sheet snaps, number rolls, cards entering |
| Scene | 500–800 ms | Camera moves, buildings rising, screen changes |
| Flight | 1,100 ms | The one long camera move: from the menu into a mode. Eases in and out (`--glide`), and the map answers your hand throughout |

All of these are tokens in `v1/ui/tokens.css` (`--instant`, `--quick`, `--standard`, `--scene`, `--flight`, `--ease`, `--spring`, `--glide`) and the same numbers in `v1/ui/motion.js`; nothing in the game sets a duration of its own. Apart from the flight, nothing the player waits on lasts longer than 800 ms. Longer sequences (the opening, the report card) can always be skipped with a tap.

### Two kinds of movement

- **Springs for anything you touch:** the sheet, buttons, dragged items, cards. They follow your finger and settle naturally, with a small overshoot and no visible bounce loop. Suggested settings: stiffness about 400, damping about 30 (snappy), or 200 and 24 for the sheet (softer).
- **Ease-out curves for anything the game does by itself:** camera moves, numbers, fades. Start fast, end gently. One curve for all of them: `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Never linear** (looks mechanical) and **never ease-in** on things entering the screen (feels slow to start).

### Choreography

- **Things enter from where they come from.** The sheet rises from the bottom, a headline slides in from the top edge, a hospital's details grow out of the hospital you tapped.
- **Stagger lists by about 30 ms per item** so they flow in rather than appearing as a block. Cap the stagger at 8 items.
- **One focus at a time.** When the camera moves, the interface holds still; when the sheet opens, the map slows its animations.
- **Exits are faster than entrances** (about two thirds of the time), so nothing lingers.
- **Simulation motion is separate:** patients flowing along roads, queues growing and ambulances arriving run at the game's own speed, and speed up with the 1×, 2×, 4× control. Interface motion never speeds up.

### Feel: one scene, linked

- **One scene, never a page swap.** The menu, planning, the run and the report card are the same map. Moving between them is a camera move and a panel arriving, never a cut.
- **The camera tells the story.** Choosing a mode flies from the menu's slow turn to north-up over the area in play; a group of hospitals zooms until it separates; the compass eases home.
- **Hands on the map.** The menu's map can be dragged, turned and zoomed before any mode is chosen.
- **Everything linked** (`v1/ui/link.js`). Point at anything that names a hospital (a headline, a marked name in the panel, a problem, a mark on the timeline, the hospital itself) and that hospital is picked out everywhere else: an ink ring on the map, an ink edge on the text, a thicker mark on the timeline. Names are marked with their hospital at the source, never guessed from the words, so a place name such as "County Antrim" lights nothing. One quiet treatment, in ink: amber and red stay for pressure.
- **Things arrive in the world.** The mode buttons leave towards their edge as the camera sets off; the top bar and tray arrive as it lands.

### Moments that deserve a little more

| Moment | Motion |
| --- | --- |
| A hospital tips into the red | One slow pulse of its roof outline, a short camera nudge towards it if it is off screen, then a steady red edge. No continuous flashing |
| A year ends | The light dims gently, a soft chime, and the year's report card slides up as a sheet |
| A decision is made | The chosen card stamps down (scale 1.05 → 1.0 with a soft thud), the others fall away |
| A crisis arrives (Daily, events) | The affected area is outlined first, then the flood, closure or surge spreads across it over about 1.5 s |
| A good result | A small burst of confetti-like paper flecks from the score, once. Never for anything to do with deaths |

### Reduced motion

If the player's device asks for reduced motion (or they turn it on in settings), camera moves become fades, springs settle without overshoot, pulses stop, and patient flow shows as steady arrows. Everything still works and still explains itself.

## Screen by screen

Every screen uses the model as its background and the bottom sheet for anything to read. There are no separate pages.

### Opening menu

- There is no menu card. The whole screen is the live model, turning slowly until you touch it; you can drag, turn and zoom it, and tap a landmark to see its name.
- The title sits top-left in large serif lettering with no subheading. Tapping or hovering it shows one line: "Run Northern Ireland's health system on its real map, and see what your choices change."
- The four modes are **plain buttons on the map**: along the bottom on a phone, down the left on a wide screen. Each has an icon and a name; its one-line description shows on hover or long press. Daily and Outbreak carry a small Beta tag.
- Settings is one icon, top-right.
- Nothing from a game shows here: no headlines, slips or banners.
- Choosing a mode is one camera flight (1,100 ms) to north-up over the area in play, as the buttons leave and the top bar and tray arrive.

### Planning (Design mode)

- The build tray sits on the sheet: hospital, GP surgery, care, crisis team, each showing its cost.
- **Drag a piece onto the map** to place it, with the ghost preview, coverage wash and snapping.
- **Tap a placed hospital** to open its sheet: a bed slider, department toggles (each with a cost and what it treats), and remove.
- Budget is a single bar in the top bar that shrinks as you build and goes amber near the limit, red if over.
- **Run** is the one primary button. Pressing it tilts the camera back slightly and the clock starts.

### The run and replay

- Patients flow as small shapes along the roads; queues grow outside hospitals; held ambulances line up.
- The top bar shows the date, the headline score and speed controls. The sheet is at peek, showing the biggest problem right now (for example, the hospital with the most people waiting over 12 hours, and how many).
- **Scrubbing:** a thin timeline along the top of the sheet. Dragging it rewinds the model, and the buildings and queues animate to match.
- **Pause** freezes the flow but keeps the camera live, so you can look around.

### Hospital close-up

- Tap a struggling hospital and the camera swoops in; the roof lifts off (a cutaway) to show its inside: A&E with figures waiting, wards with beds filled or held by people waiting for care, and ambulances outside.
- The sheet shows its numbers with sources, and the health bars for each department.
- Swipe the sheet down or pinch out to fly back.

### Decision rounds (Northern Ireland mode)

- The year's report slides up as a sheet, then the options appear as **3–5 memo cards** you swipe through sideways.
- Each card: a title, one line on what it does, the cost, how long until it works, and an evidence stamp (A–D).
- **Previewing an option shows it on the model** before you commit: a ghost of the new ward, staff icons arriving, care packages appearing.
- Choosing stamps the card APPROVED and the change animates onto the map.

### Headlines and calls

- **Headlines:** a newspaper slip slides down under the top bar, with a serif headline and an invented paper's name, then tucks away after about 5 seconds into a small news icon with a count.
- **Calls:** a phone icon rings in the corner with a gentle vibration. Tapping it opens the call as a short transcript in the sheet, with 2–3 reply choices where the call wants a decision.
- At most two at a time, more frequent as things get worse.

### Info cards

- Open from any "i" or tapped number, in the sheet. Three layers, each one swipe further: what it does in the game, why it matters in real life (a real NI figure), and the evidence (source link and grade).
- A small 3D icon of the thing (a GP surgery, a crisis team van) sits at the top of each card.

### Report card

- Ends a run: the camera pulls back to all of NI, the light softens, and the report slides up as a typed letter ("Well done… however") on invented Department letterhead.
- The four grades (lives, waits, cost, fairness) land one at a time as rubber stamps, with a soft thud each.
- Below, the "compared with what really happened" line and a replay button.

### Outbreak modes (Beta)

- The model tints slightly cooler, and cases show as soft spreading colour over towns (never as death counts).
- Measures are toggle cards in the sheet; turning one on shows its effect range and cost immediately.
- The 1348 Black Death scenario restyles the board as an old manuscript map: parchment, ink lines, no modern hospitals, monasteries as the care sites.

### Daily (Beta, redesign later)

- Marked Beta until the separate design session. When rebuilt, it uses the same model zoomed into one area, a hand of crisis cards in the sheet, a four-slot timeline, and a results screen that compares your moves with the best line, chess-style.

### Settings and help

- One small sheet: sound, haptics, reduced motion, theme (low poly, paper map, later more) and a "how to play" replay of the guided first minute.

## Typography, colour and accessibility

### Type

- **Two typefaces with one family feel:** a characterful serif for titles, place names and the report letter, and a clean sans for everything you read in the interface. Suggested free pairs, self-hosted so nothing depends on another site:
    - Fraunces (serif) with Inter (sans)
    - Source Serif 4 with Source Sans 3
    - IBM Plex Serif with IBM Plex Sans
- **Sizes on a short scale:** 12, 14, 16, 20, 28, 40 px. Body text 16 px on phones, never below 12.
- **Tabular numbers** in every figure, score and table.
- **Place names lettered like a map:** counties in spaced small capitals, water in italics (*Lough Neagh*), towns in regular weight, sized by population. Labels sit flat on the screen (always facing you) even when the model rotates.
- **Sentence case everywhere.** No uppercase micro-labels.

### Colour rules

- Colours come from named variables per theme (the palette in The world), so a second theme is a swap of one file.
- **Pressure always has a second signal** besides colour: a ring getting thicker, a queue getting longer, a ▲ beside a number.
- **Patient types keep their shapes** (● emergency, ▲ stroke, ■ heart, ◆ trauma, ▬ planned) as well as their colours.
- Check every screen in simulations of the three common types of colour blindness before it ships.

### Accessibility

- Text contrast meets WCAG AA (4.5:1 for body text, 3:1 for large text and icons).
- Tap targets at least 44 × 44 px.
- Everything works by keyboard on desktop, with a visible focus ring.
- The model has a screen-reader summary ("Belfast Trust: 3 hospitals, 2 over capacity") and every sheet is readable as text.
- Reduced motion respected (see Motion system).
- Sound is never the only signal for anything.

## How it gets built

The engine and data stay exactly as they are. The redesign is a new display layer that reads the same event log, so no figure or result changes.

### Tech choices

- **Three.js** for the 3D model: the standard free library for 3D in a web page. A copy is kept in the repo, so there is still no build step and nothing to pay for.
- **The NI tile is generated once** from open elevation data and the coastline already in `v1/geo.json`, then saved as a small file the game loads. Landmarks and hospital blocks are built from simple shapes in code, not imported models.
- **The bottom sheet, buttons and motion** are plain HTML, CSS and JavaScript with pointer events and a small spring helper. No framework.
- **Sound** through the browser's built-in audio, with small files under 50 KB each.
- **Themes as files:** the low-poly theme and the current paper-map theme can both be kept, and a third added later.

### Performance on phones

- Target 60 fps on a mid-range phone, never below 30.
- Patients, figures and ambulances drawn as one batch each (instancing), so thousands of moving pieces stay cheap.
- Detail drops automatically when zoomed out or on slow devices (fewer figures, landmarks simplified).
- Screen sharpness capped at 2× to save battery.
- **A 2D fallback:** if a device cannot run 3D, the game opens the current paper-map view instead, with the same controls and sheet.
- Total download kept under about 3 MB.

### Order of work

1. **Feel first, in the current 2D game:** the bottom sheet, button states, number rolls, motion timings, haptics and sound.
2. **Style frames:** three still images of the low-poly model (all of NI, Belfast close up, a hospital cutaway).
3. **The 3D board:** the NI tile, water, towns, roads and camera controls, with hospitals as blocks sized by beds.
4. **Pressure on the model:** queues, ambulances, window glow, roof colour, patient flow on roads.
5. **Landmarks and polish:** the NI nods, light, the opening animation, the hospital close-up.
6. **Screens restyled:** menu, decision rounds, headlines and calls, report card, info cards.
7. **Checks:** frame rate on a throttled phone, colour-blind simulations, accessibility, screenshots of every screen.

Each step is playable on its own.

### References

For the look: Bad North and Townscaper (low-poly islands on a plain background); Mini Motorways and Islanders (calm colours, placement, score previews); Polytopia and Before We Leave (readable low-poly maps at phone size); Monument Valley (soft light, tidy camera); Bruno Simon's portfolio site (a playful 3D website).

For the feel: Apple Maps and Google Maps (the bottom sheet); Linear, Stripe and Arc websites (premium buttons and motion); Frostpunk and Into the Breach (decisions under pressure, threats shown before they happen).
