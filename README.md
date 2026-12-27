# Size of Pain

Developed by the [Valencia Hub](https://valencia-hub-global-shapers.github.io/?lang=en)
in collaboration with the Kraków Hub — both part of the World Economic
Forum's [Global Shapers Community](https://www.globalshapers.org/).

## Why this exists

Almost everyone knows the concentration camps existed. Very few people
have any real sense of how big they were. "1.69 km²" or "the size of
236 football pitches" is a fact you can read and immediately forget —
it doesn't land, because it has nothing to compare itself to inside
your own head. That's the gap this project tries to close: not a lack
of awareness that it happened, but a lack of *tools* to make the scale
of it felt rather than just stated.

This site closes that gap the only way that reliably works: it takes
the real, surveyed footprint of the camp and drops it — at true
physical size — onto a place you already know. Your city. Your
neighbourhood. The block you grew up on. Drag it around, watch it
swallow streets you can picture, and the number stops being a number.

Built the way [thetruesize.com](https://thetruesize.com) handles country
outlines: shapes are stored as true meter offsets from a fixed point, then
re-projected around whatever latitude you drop them at, so they stay
correctly sized instead of stretching the way a naively-dragged map shape
would.

The site currently includes 18 camps: Auschwitz II–Birkenau, Auschwitz I,
Majdanek, Treblinka II, Sobibór, Bełżec, Stutthof, Gross-Rosen, Dachau,
Sachsenhausen, Buchenwald, Ravensbrück, Mauthausen, Flossenbürg,
Neuengamme, Natzweiler-Struthof, Mittelbau-Dora and Westerbork.

The main page has one task: choose a place and a camp, and see the
outline over it. Everything else has a page of its own:

- **Camps** (`camps.html`) lists every camp by type, with its outline at
  the same scale. Each camp has a page (`camp.html?camp=<id>`) with its
  history, a plan, a note on each kind of feature drawn, and sources.
- **In numbers** (`numbers.html`) links to four comparisons, one per page:
  the victims beside the population of a city, the time it would take to
  read the names, the deportations from Hungary in 1944, and each camp's
  number of victims beside its area. Every figure lives in
  `src/figures.js` or `data/camps.json` (`victims_count`) with its source.
- **About** (`about.html`) explains the purpose, method, limits and credits.
- **Map** (`map.html`) places a camp over any town, switches its layers on
  and off, and opens a **Learn more** note on each layer.

See [Adding another camp](#adding-another-camp) to add more.

## Quick start

No build step, no dependencies to install. You do need to serve the files
over HTTP rather than opening `index.html` directly — the browser blocks
`fetch()` of local files under `file://`.

```
python3 -m http.server 8000
# then open http://localhost:8000
```

(Any other static file server — `npx serve`, VS Code's Live Server, etc.
— works just as well.)

## Deploying

It's plain static files. Push to a repo and point GitHub Pages / Netlify /
Vercel at the root — nothing to build.

## Architecture

```
index.html             main page: choose a place and a camp
camps.html             the list of camps
camp.html              one camp, chosen with ?camp=<id>
numbers.html           list of the comparisons
numbers-*.html         one comparison each: city, names, hungary, camps
about.html             purpose, method, limits and credits
map.html               the map itself
i18n/                  the texts in English, Spanish, Valencian and Polish
assets/                logo (original and dark-background version) and favicon
src/
  base.css              fonts and how a page first appears, for every page
  site.css              styling of every page except the map
  json.js               loads the JSON files, with a copy kept for the visit
  home.js, campsPage.js, campPage.js, cityPage.js, namesPage.js,
  hungaryPage.js, campChartPage.js, aboutPage.js
                        one script per page
  staticPage.js         the page with text only (numbers.html)
  plan.js               camp plans and same-scale outlines, as SVG
  dom.js                small helpers to build elements and source links
  figures.js            figures and city populations, with sources
  main.js               map page entry point: camp picker, search, drag, sheet, tabs
  style.css             map page styling (sidebar on desktop, bottom sheet on phones)
  camps.js              loads data/camps.json and each camp dataset
  campLayer.js          builds the draggable Leaflet layers from a camp dataset
  i18n.js               picks the language, fills in the texts, runs the switch
  layers.js             layer kinds and their general sources
  geo.js                meters <-> lat/lng conversion (the true-size math)
  geocode.js            search + reverse-geocode via Nominatim
  storage.js            small localStorage helpers (remembered camp, layers, hint)
data/
  camps.json            the list of camps: names, history, sources, per-layer text
  <camp>.geojson        one true-size dataset per camp (generated)
  outlines.json         the boundary and stats of every camp (generated)
  raw/                  filtered OpenStreetMap exports the datasets are built from
scripts/
  camp_sources.json     per camp: approximate centre and OSM boundary id(s)
  fetch_osm.py          Overpass API -> data/raw/<camp>-overpass-export.geojson
  build_data.py         raw export -> data/<camp>.geojson with stats
  check_i18n.py         checks that the four languages stay in step
  filter_data.py        the hand-tuned filter used for the original Birkenau export
  make_dark_logo.py     derives the dark-background logo from the original
.github/workflows/
  fetch-camp-data.yml   runs fetch_osm.py on GitHub Actions and commits the result
```

### Languages

The site is in Spanish, English, Valencian and Polish. It opens in the
language of the browser, or in English if that is none of the four, and
the switch in the header changes it. The conventions are those of the
Valencia Hub site: codes `es`, `en`, `val` (plus `pl`), a `?lang=` value
in the address, one dictionary per language and `data-i18n` attributes
in the HTML. In Polish the city comparison starts with Kraków; in the
other languages, with Valencia.

- `i18n/<lang>.json` holds the interface and page texts, with the same
  keys in every file. The English text is also written in the HTML pages,
  so that they can be read before the script runs. Change both.
- `data/camps.json` holds the English camp texts, and
  `i18n/camps.<lang>.json` their translations. A camp without a
  translation is shown in English.
- Source titles and the names of structures recorded on OpenStreetMap
  are not translated.

After any change of text, run `python3 scripts/check_i18n.py`. It reports
missing translations and any figure or link that differs between
languages.

### First appearance of a page

Every page starts hidden (`class="loading"` on `<html>`) and its script
shows it with `showPage()` once it is written in the reader's language.
The dictionaries are kept for the visit, so later pages appear at once. A
new page needs the same class, `base.css` and a call to `showPage()`.
Text must never be visible in English first and in another language after.

### Map page URLs

`map.html?camp=<id>` opens a camp at its real location;
`map.html?camp=<id>#lat,lng,zoom` opens it placed somewhere else (this is
what the address bar shows as you move it, so it can be shared);
`map.html?camp=<id>&q=Valencia` searches for a place and drops the camp
there (used by the form on the main page). Old `index.html#lat,lng,zoom`
links are redirected to the Birkenau map, and old `numbers.html#city`,
`#time`, `#trains` and `#camps-scale` links to the page of that comparison.

### Controls

- Desktop: drag the outline or its round handle; click anywhere on the map
  to drop the camp there.
- Phones: drag the round handle (the outline itself is left alone so that
  one-finger panning still works), long-press the map to drop the camp
  there, or use the **Place here** (centre of the screen), **Near me**
  (your location) and **Real site** buttons. The information panel is a
  bottom sheet: tap or swipe its header to expand it.

## Extending

### The data format

Every camp ends up as one small GeoJSON-like file with the same shape:

```jsonc
{
  "origin": [lat, lng],          // the point every feature's [east, north] offset is measured from
  "stats": { "area_km2": 1.69, "area_ha": 168.5, "perimeter_km": 5.56, "pitches": 236, "walk_min": 67 },
  "features": [
    { "k": "boundary", "n": "name", "t": "polygon", "pts": [[east, north], ...] },
    { "k": "railway",  "n": "",     "t": "line",    "pts": [[east, north], ...] }
  ]
}
```

`pts` are meter offsets, not lat/lng; that is what makes the shape
reproject correctly at true size anywhere it is dropped. `k` is the kind
of feature: `boundary`, `sector`, `fence`, `barracks`, `watchtower`,
`crematoria`, `railway`, `memorial` or `other`. `t` is `polygon` or
`line`. At least one feature must be a `boundary` polygon; area and
perimeter are measured from the boundary polygons. The layer list on the
map only shows kinds a camp actually has.

### Adding another camp

1. **Find the boundary.** Add the camp to `scripts/camp_sources.json` with
   its approximate `center`. Run the **Fetch camp data from OpenStreetMap**
   workflow (Actions tab, or push a change to that file); it writes
   `data/raw/DISCOVERY.txt` listing named, camp-sized OSM objects near the
   centre. Pick the one that matches the camp perimeter (or the memorial
   grounds if the perimeter is not mapped) and put its id in `boundary`,
   e.g. `"boundary": "way/123456"` (a list is allowed for camps mapped as
   several parts).

   Locally, if you can reach the Overpass API, the same works with
   `python3 scripts/fetch_osm.py discover scripts/camp_sources.json out.txt`.

2. **Fetch the features.** Run the workflow again (or
   `python3 scripts/fetch_osm.py fetch scripts/camp_sources.json <id>`).
   It downloads everything camp-relevant around the boundary (historic,
   ruins, buildings, fences, railways, memorials, towers), keeps what lies
   inside it plus a small buffer, drops obvious modern buildings, and
   writes `data/raw/<id>-overpass-export.geojson`. Review it: OSM tagging
   differs from site to site.

3. **Build the dataset.** `python3 scripts/build_data.py --camp <id>` writes
   `data/<id>.geojson` and prints the stats. Feature kinds are guessed from
   tags and names (multilingual patterns for crematoria, barracks and
   watchtowers live at the top of the script).

4. **Describe it.** Add an entry to `data/camps.json` with the name, place,
   years, summary, victim figure, sources, a `boundary_note` explaining
   what the outline represents, and one `layers` text per kind the camp
   has. Those texts are what the **Learn more** buttons show, above the
   general explanation from `i18n/<lang>.json`. A layer text can also be an
   object, `{"text": "...", "sources": [{"label": "...", "url": "..."}]}`,
   when a note needs its own references. Each **Learn more** ends with a
   References list: the layer's own sources, then the camp's `sources`,
   then the general sources defined in `src/layers.js`.

5. **Translate it.** Add the same texts to each `i18n/camps.<lang>.json`
   and run `python3 scripts/check_i18n.py`.

6. **Rebuild the outlines.** `python3 scripts/build_data.py --outlines`
   collects the outline of every camp in `data/outlines.json`, which the
   main page, the list of camps and the chart read.

Nothing else needs to change: every page reads the
camp list from `data/camps.json`.

## Data & attribution

- Building, fence, and boundary geometry: © OpenStreetMap contributors,
  [ODbL](https://www.openstreetmap.org/copyright). Keep that attribution
  visible if you fork or redeploy this.
- Basemap tiles: [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Geocoding: [Nominatim](https://nominatim.org/) (OpenStreetMap). Please
  keep usage light — this project fires one request per user action, not
  per keystroke.
- Historical context and figures (area, deaths, etc.): the
  [Auschwitz-Birkenau Memorial and Museum](https://www.auschwitz.org/).

## License

Code in this repository is MIT-licensed (see `LICENSE`). The map data
under `data/` is derived from OpenStreetMap and remains under ODbL —
see the attribution section above. The fonts in `assets/fonts/`, Fraunces
and Inter, are under the SIL Open Font License (see the files beside them).
