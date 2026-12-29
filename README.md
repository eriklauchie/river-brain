# River Brain: Grand River, Grand Rapids

What crews did in the Grand River in summer 2026, what they plan for summer 2027, and what the river is doing right now.

1. **The interactive map.** The river from Lowell to Lake Michigan, a 3D downtown, the river's history, wildlife under the water and on the bank, and the photo map. Every place opens a panel with dates, who leads it, facts and named sources.
2. **A diagram of the work.** The river from Sixth Street Dam to Fulton Street, from above and from the side, at five moments: before, summer 2026, winter, summer 2027 and finished. Tap a dam, a row of rock or the park to see what happened there and who reported it.
3. **Satellite & project list.** The dams and new rock on real coordinates, live gauge readings pinned where they are measured, and every Greenway project with search and filters. It follows the same five moments as the diagram.
4. **The river right now.** USGS readings, the past week and the National Weather Service forecast, refreshed every five minutes. If a source is down the page says so and shows no number.
5. **Wildlife by month, Ask, facts, and the weekly search notes.**

---

## Keeping the status current

**Edit `data/project.json`.** It holds the headline, the five moments, what each dam and rock structure says, the done and next lists, the figures and their sources. The diagram, the lists, the map cards, Ask, and the panels and timeline of the interactive map all read it. When something changes in the river:

1. Change the text, and give each claim a source from `sources`.
   The page shows a done or next item as a photo card with only its title (`what`) and date (`when`), and the card opens its source. Its `text` is what Ask reads. Give a new item a `photo` from `art/work/`: a Carbon photo cropped 4:3, saved as `<name>.webp` (1600 wide, or put its width in `wide`) and `<name>-s.webp` (800 wide), with its `alt` words.
2. Set `now` to the current stage: `before`, `season1`, `winter`, `season2` or `done`.
3. Set `checked` to the day you checked. The page shows that date.

Which dams are standing at each stage is `DAM_STATE` in `js/diagram.js`. The Monday research run does not touch `project.json`; its notes appear at the bottom of the page, labelled as unchecked.

---

## Setup, about ten minutes

**1. Create the repo.** Put these files in the root of a new GitHub repository and push to `main`.

**2. Add the key.** Settings, then Secrets and variables, then Actions, then New repository secret:

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | your key from console.anthropic.com |

**3. Turn on Pages.** Settings, then Pages, then Source: **GitHub Actions**. The site is live in a couple of minutes.

**4. Run the first research pass and the city map.** Actions, then Weekly deep dive, then Run workflow. Do the same for City map data, which writes `data/city.json` from OpenStreetMap. After that the dive runs every Monday and the city refreshes monthly.

Everything except asking questions works with **no key at all**. The key is only for Ask and for the weekly research.

---

## Where the numbers come from

| On the page | Source | Refresh |
|---|---|---|
| Flow and gage height | USGS 04119000, Grand Rapids | page asks every 5 min |
| Water temperature, clarity, oxygen | USGS 04118564, North Park Street | page asks every 5 min |
| Usual flow for the date | USGS daily median. Left out when USGS does not answer | with the gauges |
| Past week and forecast | NWS NWPS gauge GDRM4 | page asks every 5 min |
| Air | Open-Meteo, a weather model | page asks every 5 min |
| Dams, bridges, park outline | OpenStreetMap, saved in `data/river-map.json` | by hand |
| Base map | OpenFreeMap, with OpenStreetMap tiles as the fallback | on view |
| Satellite photo | USGS The National Map. It may be older than the 2026 work | on view |
| Buildings | `data/city.json`, monthly workflow | monthly |
| Project status | `data/project.json`, sources named on each card | by hand |

If the older USGS service is slow or down, the page also asks the newer one at api.waterdata.usgs.gov and uses whichever answers first. USGS values are **provisional** and get revised. The page has no server of its own: the browser reads each source directly. Questions typed into Ask go to the Carbon proxy at riverbrain.carbonstories.us.

Distances along the river in the diagram are to scale. The side view is stretched upward, and rock positions are schematic. The page says so.

## The Greenway projects

Stops, dates and sources live in `data/greenway.json`. Change a stop there and push; the Greenway map data workflow then redraws the routes from OpenStreetMap. Link to a stop with `index.html#stop=<id>`. Old `map.html` links forward to the same stop.

## The interactive map

`river-explorer/` is a site of its own, shown in a frame at the top of the page. `js/explorer.js` gives the frame its address and keeps the two in step.

- **Links.** The page passes the map's own addresses on: `#photos`, `#photos/<id>`, `#compare/<id>`, `#place/<stop id>`, `#parks/oxford`, `#greenway`, `#river/84`, `#city/9`, `#underwater/5`, `#bank/6`, `#timeline`, `#history`, `#rocks`, `#night`. The page's own sections (`#diagram`, `#work`, `#map`, `#now`, `#ask` and the rest) and `#stop=<id>` stay with the page.
- **What the panels say.** `river-explorer/details.js` loads `data/greenway.json` and `data/project.json`, joins them to the map's places by `id`, and writes the panels. Where the two disagree about the Lower Reach, `project.json` wins; the few exceptions are in `NEWER` at the top of that file. Notes in `facts` that are meant for editors are left out.
- **If a file cannot be loaded**, the panels use what the map ships: `region-data.js` for places and `project.js`, a copy of `data/project.json`. After a change to `project.json`, copy it into `project.js` too. The test below says when they differ.
- **A new stop** in `greenway.json` shows in the map's search and opens a panel. Its own marker needs an entry in `region-data.js`.

`node tests/explorer.mjs` checks all of this in a second: addresses, ids, facts, dates, sources and the shipped copy. It needs nothing installed.

## The old site

`classic.html` is the previous front page, kept whole for the 3D model, the Indian Mounds Drive study and the River Reader. Old links into those sections forward there. It uses `river-brain.js`, `home.*` and `imd*`. Its project text dates from before this rebuild, so trust `index.html` on status.

### The 3D model in the old site

Real geography, true scale above the riverbed. Twelve crossings carry real coordinates (the bridge midpoints where a published coordinate exists, estimates for the plain street bridges). The river centreline is a smooth curve through them and every station of the physics is stretched onto it, so the water, dams, walls and strata line up with the satellite photo within about a bridge width. Buildings are placed by their real coordinates with approximate footprints and real heights. Only the ground below the riverbed is stretched, five times, so the strata can be read. The model says so on screen.

Data that shapes it, all in `river-brain.js` inside the `Twin` module:

- `XINGS`: the crossings with latitude, longitude and station.
- `LANDMARKS`: the buildings, with footprint, height, era and Wikipedia title.
- `ERAS`: the nine moments and their text.
- `INFO`: what each tappable thing says, per era.
- `WS`, `BED_E`: the water surface and bed in feet by station.

Change a number, reload, and the model, cross-section and physics all follow. A test harness lives in the build notes: water above bed, bed above rock, strata continuous, flood inside the walls, and no landmark standing in the river.

### River Life in the old site

`SEASON` in the `Life` module of `river-brain.js` holds, for every species, a twelve-month presence array (0 not here, 1 present, 2 active) and short texts by month. `MODELS` holds the recipe for each animal: body profile, fins, colours, pattern, how many swim, how deep, which camera. The thumbnails in the strip are rendered from the same models at load time, so there is nothing to draw by hand when a species is added.

Timing is typical for the Grand at Grand Rapids, from DNR guidance and the research base. The card says so.

## Artwork

`art/` holds the painted illustrations, one per species, cut out on transparent backgrounds as WebP: `<slug>.webp` for the card and the swimming cut-out in the 3D scene, `<slug>-t.webp` for the strip. Twenty four species have art. The ten without (snuffbox mussel, purple wartyback, bald eagle, great blue heron, river otter, American mink, beaver, muskrat, purple loosestrife, phragmites) use the built 3D model until their paintings arrive. To add one: drop the two files in `art/` and add the species to the `ART` map at the top of the `Life` module with its image proportions and viewpoint (`side`, `top`, `oblique` or `upright`).

## Files

```
index.html              the page
css/site.css            all styling
river-explorer/         the interactive map at the top of the page
  details.js, .css      what its panels say, from data/, and its links to the page
  project.js            copy of data/project.json for when that cannot load
  region-data.js        its places, river and trail lines
js/explorer.js          the frame that holds the map, and its addresses
js/app.js               wires the page together: lists, wildlife, facts, weekly notes
js/diagram.js           the diagram, from above and from the side
js/live.js              gauges, forecast, weather, the week chart
js/map.js               the satellite map (MapLibre from jsDelivr)
js/ask.js               Ask, with the rules below
js/util.js              small helpers
data/project.json       the hand-checked project status
data/river-map.json     dams, bridges and park from OpenStreetMap
data/facts.json         the facts on the page
data/greenway.json      Greenway stops and routes
data/greenway-geo.json  river, trail and route lines, written by its workflow
data/city.json          buildings, parks, streets, written by its workflow
data/updates.json       weekly search notes, written by its workflow
data/brain.json         machine readable export; the wildlife section reads its calendar
map.html                forwards old map links
classic.html            the old site, with river-brain.js, home.*, imd*, data/imd-* and art/imd/
art/                    painted species illustrations
scripts/                the three workflow scripts
tests/                  checks for the interactive map and its page
.github/workflows/      weekly research, city map, Greenway lines, Pages deploy
```

No build step. Edit, push, done. To try it locally: `python3 -m http.server` in this folder, then open the address it prints.

## The rules answers follow

From the AI River Brain operating manual. They live in `DOCTRINE` in `js/ask.js` for the new page and in `river-brain.js` for the old one. Everything on the page follows them too:

- Never invent a current reading. Read the gauge, search, or say it is unavailable.
- Gage height is not river depth.
- Lower Reach construction does not remove Sixth Street Dam.
- No purpose-built surf wave in the current design.
- Upper Reach alternatives are undecided. The page never draws or states one as chosen. The old 3D model draws them as violet ghosts labelled scenario.
- Never say restoration eliminates flooding.
- No fish-eating advice without pointing at MDHHS Eat Safe Fish.
- Seasonal timing is typical, not observed. The wade or paddle read is derived, not official.
- No em dashes.
- The Grand River Burial Mounds are sacred. Never locate them or speculate about their visibility or interpretation; repeat only what the Kent County study says, and say decisions are tribe-led.

## Brand

Palette from the DGRI brand guide: River Blue #1D4289, County Sky Blue #307FE2, Field Green #34B78F, Forest Green #00966C, Black #252A36, Neutral Gray #D9E1E2, Sunrise Yellow #FFB81C, Sunset Orange #FF8F1C, Warm Red #F9423A. Roboto throughout. The variables sit at the top of `css/site.css`.

## Cost

A few cents a week for the scheduled research. Everything else is free public data.
