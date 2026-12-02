// numbers.js - fills the "In numbers" page: the city comparison, the
// time, poison and train sections, and the camp size / death toll chart.

import { loadCamp, loadManifest } from './camps.js';
import { shortName } from './geocode.js';
import {
  GENERAL_FIGURES, HUNGARY, PRESET_CITIES, SOURCES, TIME, ZYKLON,
} from './figures.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('en');
const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_TILES = 300;

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  return node;
}

function sourceLink(src) {
  const a = el('a', { href: src.url, target: '_blank', rel: 'noopener' }, src.label);
  return a;
}

function setSources(node, sources, prefix = 'Sources: ') {
  node.textContent = prefix;
  sources.forEach((src, i) => {
    if (i) node.append('; ');
    node.append(sourceLink(src));
  });
  node.append('.');
}

// ---------------------------------------------------------------------------
// 01 City comparison
// ---------------------------------------------------------------------------

function campFigure(c) {
  const victimSource = (c.sources || []).find((s) => /victim|number/i.test(s.label))
    || (c.sources || [])[0];
  const isAuschwitz = c.id === 'birkenau';
  return {
    id: c.id,
    value: c.victims_count,
    label: isAuschwitz ? 'Murdered at Auschwitz' : `Murdered at ${c.short || c.name}`,
    caption: c.victims,
    source: victimSource,
    campId: c.id,
  };
}

function parsePopulation(text) {
  const match = String(text).match(/\d[\d\s.,']*/);
  if (!match) return NaN;
  return parseInt(match[0].replace(/[\s.,']/g, ''), 10);
}

async function lookupPopulation(query) {
  const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=5'
    + `&extratags=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'Accept-Language': 'en' },
  });
  if (!res.ok) throw new Error('search failed');
  const results = await res.json();
  if (!results.length) return { found: false };
  const withPop = results.find((r) => r.extratags && r.extratags.population);
  if (!withPop) return { found: true, name: shortName(results[0].display_name) };
  return {
    found: true,
    name: withPop.name || shortName(withPop.display_name),
    population: parsePopulation(withPop.extratags.population),
    date: withPop.extratags['population:date'] || '',
  };
}

function renderTiles(container, ratio, city) {
  container.innerHTML = '';
  container.classList.remove('tiles-grid', 'few');
  if (ratio >= 1) {
    const whole = Math.floor(ratio);
    const frac = ratio - whole;
    const shown = Math.min(whole, MAX_TILES);
    if (ratio <= 12) container.classList.add('few');
    for (let i = 0; i < shown; i += 1) {
      container.appendChild(el('span', { class: 'tile' }));
    }
    if (frac >= 0.01 && whole < MAX_TILES) {
      const t = el('span', { class: 'tile tile-part' });
      t.style.setProperty('--fill', `${(frac * 100).toFixed(1)}%`);
      container.appendChild(t);
    }
    let legend = `Each square is the entire population of ${city}.`;
    if (whole > MAX_TILES) {
      legend += ` Only the first ${MAX_TILES} are drawn; ${fmt(whole - MAX_TILES)} more are not shown.`;
    }
    return legend;
  }
  // Under one city: a 10 x 10 grid where each cell is 1% of the population.
  container.classList.add('tiles-grid');
  const filled = Math.max(1, Math.round(ratio * 100));
  for (let i = 0; i < 100; i += 1) {
    container.appendChild(el('span', { class: i < filled ? 'cell cell-on' : 'cell' }));
  }
  return `The grid is the population of ${city}; each small square is 1% of it.`
    + (ratio < 0.005 ? ' The marked square is larger than the true share.' : '');
}

function renderCityResult(figure, city, population) {
  const ratio = figure.value / population;
  let headline;
  if (ratio >= 1) {
    const times = ratio < 10 ? ratio.toFixed(1).replace(/\.0$/, '') : fmt(ratio);
    headline = ratio < 1.05
      ? `${fmt(figure.value)} people. As many as everyone living in ${city}.`
      : `${fmt(figure.value)} people. That is everyone living in ${city}, ${times} times over.`;
  } else {
    const pct = ratio * 100;
    const pctText = pct < 1 ? pct.toFixed(2) : pct.toFixed(pct < 10 ? 1 : 0);
    const oneIn = Math.round(1 / ratio);
    headline = `${fmt(figure.value)} people: ${pctText}% of the population of ${city}. `
      + `One in every ${fmt(oneIn)} residents.`;
  }
  $('cityHeadline').textContent = headline;
  const legend = renderTiles($('cityTiles'), ratio, city);
  $('cityTiles').setAttribute('aria-label', headline);
  $('cityLegend').textContent = legend;
  $('cityCaption').textContent = figure.caption || '';
  $('cityResult').hidden = false;
}

async function setupCity(manifest) {
  const select = $('figureSelect');
  const figures = new Map();
  GENERAL_FIGURES.forEach((f) => {
    figures.set(f.id, f);
    select.appendChild(el('option', { value: f.id }, `${f.label} (${fmt(f.value)})`));
  });
  const group = el('optgroup', { label: 'By camp' });
  manifest.camps
    .filter((c) => c.victims_count && c.id !== 'auschwitz-i')
    .forEach((c) => {
      const f = campFigure(c);
      figures.set(f.id, f);
      group.appendChild(el('option', { value: f.id }, `${f.label} (${fmt(f.value)})`));
    });
  select.appendChild(group);

  const params = new URLSearchParams(location.search);
  const wanted = params.get('figure') === 'auschwitz-i' ? 'birkenau' : params.get('figure');
  if (wanted && figures.has(wanted)) select.value = wanted;

  let city = '';
  let population = NaN;
  const status = $('cityStatus');
  const popInput = $('popInput');
  const cityInput = $('cityInput');

  function update() {
    const figure = figures.get(select.value);
    $('citySource').replaceChildren(figure.source ? sourceLink(figure.source) : 'see the camp page');
    const cta = $('mapCta');
    const mapParams = new URLSearchParams();
    mapParams.set('camp', figure.campId || 'birkenau');
    if (city) mapParams.set('q', city);
    cta.href = `map.html?${mapParams}`;
    if (city && population > 0) renderCityResult(figure, city, population);
  }

  function useCity(name, pop, note = '') {
    city = name;
    population = pop;
    cityInput.value = name;
    popInput.value = pop > 0 ? fmt(pop) : '';
    status.textContent = note;
    update();
  }

  let request = 0;
  async function search(query) {
    const q = query.trim();
    if (!q) return;
    const preset = PRESET_CITIES.find((p) => p.name.toLowerCase() === q.toLowerCase());
    if (preset) {
      useCity(preset.name, preset.population, `Approximate population of ${preset.name}: ${fmt(preset.population)}.`);
      return;
    }
    const req = ++request;
    status.textContent = 'Looking up the population…';
    try {
      const r = await lookupPopulation(q);
      if (req !== request) return;
      if (!r.found) {
        status.textContent = 'Place not found. Try another spelling, or type a population.';
      } else if (!r.population) {
        city = r.name;
        population = NaN;
        $('cityResult').hidden = true;
        status.textContent = `No population recorded for ${r.name}. Type it in the Population box.`;
        popInput.focus();
      } else {
        const when = r.date ? ` (${r.date})` : '';
        useCity(r.name, r.population, `Population of ${r.name} from OpenStreetMap: ${fmt(r.population)}${when}.`);
      }
    } catch {
      if (req === request) {
        city = q;
        status.textContent = 'Could not look up the population. Type it in the Population box.';
        popInput.focus();
      }
    }
  }

  $('cityForm').addEventListener('submit', (e) => {
    e.preventDefault();
    search(cityInput.value);
  });
  popInput.addEventListener('input', () => {
    const p = parsePopulation(popInput.value);
    if (p > 0) {
      population = p;
      if (!city) city = cityInput.value.trim() || 'your town';
      update();
    }
  });
  select.addEventListener('change', update);

  const presets = $('presetRow');
  PRESET_CITIES.forEach((p) => {
    const b = el('button', { type: 'button', class: 'preset' }, p.name);
    b.addEventListener('click', () => {
      useCity(p.name, p.population, `Approximate population of ${p.name}: ${fmt(p.population)}.`);
    });
    presets.appendChild(b);
  });

  update();
  const place = params.get('place');
  if (place) {
    search(place.split(',')[0]);
  } else {
    useCity(PRESET_CITIES[0].name, PRESET_CITIES[0].population,
      `Approximate population of ${PRESET_CITIES[0].name}: ${fmt(PRESET_CITIES[0].population)}.`);
  }
}

// ---------------------------------------------------------------------------
// 02 Time
// ---------------------------------------------------------------------------

function renderStrip(container, total, filled, cls) {
  container.innerHTML = '';
  for (let i = 0; i < total; i += 1) {
    const on = i + 1 <= filled;
    const part = !on && i < filled;
    const s = el('span', { class: `${cls}${on ? ' on' : ''}${part ? ' part' : ''}` });
    if (part) s.style.setProperty('--fill', `${((filled - i) * 100).toFixed(0)}%`);
    container.appendChild(s);
  }
}

function setupTime() {
  const seconds = TIME.victims * TIME.secondsPerName;
  const days = seconds / 86400;
  $('readDays').textContent = `${Math.round(days)} days`;
  $('readText').textContent = `to read six million names aloud, at ${TIME.secondsPerName} seconds `
    + 'each, without stopping day or night. Almost seven months.';
  renderStrip($('readStrip'), 365, days, 'day');
  $('readStrip').setAttribute('aria-label', `${Math.round(days)} of 365 days of a year`);
  $('readStrip').classList.add('year-days');

  const years = TIME.victims / (60 * 24 * 365.25);
  $('silenceYears').textContent = `${years.toFixed(1)} years`;
  $('silenceText').textContent = 'to keep one minute of silence for each victim, one after another.';
  renderStrip($('silenceStrip'), 12, years, 'year');
  $('silenceStrip').setAttribute('aria-label', `${years.toFixed(1)} years, shown as bars of one year each`);
}

// ---------------------------------------------------------------------------
// 03 Poison
// ---------------------------------------------------------------------------

function setupPoison() {
  const grams = (ZYKLON.kgPerGassing * 1000) / ZYKLON.peoplePerGassing;
  $('perPerson').textContent = `${grams} g`;
  $('perPersonText').textContent = `of Zyklon B for each person. According to the camp commandant, `
    + `about ${ZYKLON.kgPerGassing} kg, ${ZYKLON.kgPerGassing} one-kilogram tins, was used to kill `
    + `${fmt(ZYKLON.peoplePerGassing)} people in one gas chamber. That is about the weight of a sugar cube per person.`;
  const tins = $('tins');
  for (let i = 0; i < ZYKLON.kgPerGassing; i += 1) tins.appendChild(el('span', { class: 'tin' }));
  const people = $('people');
  for (let i = 0; i < ZYKLON.peoplePerGassing; i += 1) people.appendChild(el('span', { class: 'dot' }));
  people.setAttribute('aria-label', `${ZYKLON.kgPerGassing} tins of Zyklon B beside ${fmt(ZYKLON.peoplePerGassing)} dots, one for each person`);
  $('poisonLegend').textContent = `Six tins, and ${fmt(ZYKLON.peoplePerGassing)} dots: one for each person.`;

  const share = ZYKLON.deliveredTonnes / ZYKLON.lorryPayloadTonnes;
  $('delivered').textContent = `${ZYKLON.deliveredTonnes} t`;
  $('deliveredText').textContent = 'of Zyklon B was delivered to Auschwitz between 1942 and 1944. '
    + 'By weight, all of it would fit on a single articulated lorry.';
  drawLorry($('lorry'), share);
  $('lorry').setAttribute('aria-label', `A lorry loaded to ${Math.round(share * 100)}% of its capacity of about ${ZYKLON.lorryPayloadTonnes} tonnes`);
  $('deliveredNote').textContent = 'Part of it was used to disinfest clothing and barracks against the lice '
    + 'that spread typhus; the rest was used in the gas chambers. Weights are of the cyanide content.';
  setSources($('poisonSources'), [SOURCES.auschwitzZyklon, SOURCES.hoess, SOURCES.hayes, SOURCES.lorry]);
}

function drawLorry(svg, share) {
  const loadW = 210 * Math.min(share, 1);
  svg.innerHTML = `
    <rect class="lorry-body" x="8" y="14" width="214" height="62" rx="4"/>
    <rect class="lorry-load" x="10" y="16" width="${loadW.toFixed(1)}" height="58" rx="2"/>
    <path class="lorry-cab" d="M230 34h44l26 22v20h-70z"/>
    <path class="lorry-window" d="M276 40l18 16h-18z"/>
    <circle class="lorry-wheel" cx="44" cy="84" r="11"/>
    <circle class="lorry-wheel" cx="72" cy="84" r="11"/>
    <circle class="lorry-wheel" cx="186" cy="84" r="11"/>
    <circle class="lorry-wheel" cx="272" cy="84" r="11"/>
    <text class="lorry-label" x="${(10 + loadW / 2).toFixed(1)}" y="50" text-anchor="middle">${ZYKLON.deliveredTonnes} t</text>
    <text class="lorry-cap" x="8" y="108">Capacity about ${ZYKLON.lorryPayloadTonnes} t</text>`;
  svg.setAttribute('xmlns', SVG_NS);
}

// ---------------------------------------------------------------------------
// 04 Trains
// ---------------------------------------------------------------------------

function setupTrains() {
  const perDay = HUNGARY.people / HUNGARY.days;
  const perTrain = HUNGARY.people / HUNGARY.trains;
  $('trainPeople').textContent = `~${fmt(HUNGARY.people)}`;
  $('trainDays').textContent = String(HUNGARY.days);
  $('trainCount').textContent = `${HUNGARY.trains}+`;
  $('trainPerDay').textContent = `~${fmt(Math.round(perDay / 100) * 100)}`;
  const strip = $('dayStrip');
  for (let i = 0; i < HUNGARY.days; i += 1) strip.appendChild(el('span', { class: 'daymark' }));
  strip.setAttribute('aria-label', `${HUNGARY.days} days`);
  $('trainSentence').textContent = `Every day for eight weeks, on average, a town of about `
    + `${fmt(Math.round(perDay / 100) * 100)} people was forced onto trains, around `
    + `${fmt(Math.round(perTrain / 100) * 100)} people to each train. Most were murdered on arrival at Auschwitz.`;
  setSources($('trainSources'), [SOURCES.ushmmHungaryTimeline, SOURCES.ushmmHungary]);
}

// ---------------------------------------------------------------------------
// 05 Camps: size and death toll
// ---------------------------------------------------------------------------

async function setupCampChart(manifest) {
  const camps = manifest.camps.filter((c) => c.victims_count && c.id !== 'auschwitz-i');
  const data = await Promise.all(camps.map((c) => loadCamp(c).catch(() => null)));
  const rows = camps
    .map((c, i) => ({ c, stats: data[i] && data[i].stats }))
    .filter((r) => r.stats)
    .sort((a, b) => b.c.victims_count - a.c.victims_count);
  const max = Math.max(...rows.map((r) => r.c.victims_count));
  const chart = $('campChart');

  const head = el('div', { class: 'bar-row bar-head', 'aria-hidden': 'true' });
  head.append(el('span', {}, 'Camp'), el('span', {}, 'Victims'), el('span', { class: 'bar-area' }, 'Area'));
  chart.appendChild(head);

  rows.forEach(({ c, stats }) => {
    const name = c.id === 'birkenau' ? 'Auschwitz' : (c.short || c.name);
    const row = el('a', {
      class: `bar-row${/extermination camp$/i.test(c.type) && !/concentration/i.test(c.type) ? ' is-killing' : ''}`,
      href: `map.html?camp=${encodeURIComponent(c.id)}`,
      title: `${c.victims_short}. Outline area ${stats.area_km2} km², about ${fmt(stats.pitches)} football pitches.`,
    });
    row.appendChild(el('span', { class: 'bar-name' }, name));
    const track = el('span', { class: 'bar-track' });
    const bar = el('span', { class: 'bar' });
    bar.style.width = `${((c.victims_count / max) * 100).toFixed(2)}%`;
    track.appendChild(bar);
    track.appendChild(el('span', { class: 'bar-value' }, fmt(c.victims_count)));
    row.appendChild(track);
    row.appendChild(el('span', { class: 'bar-area' }, `${stats.area_km2} km²`));
    chart.appendChild(row);
  });

  const legend = el('p', { class: 'tiles-legend' });
  legend.innerHTML = '<span class="key key-killing"></span> Camps built only for killing &nbsp; '
    + '<span class="key"></span> Concentration camps, some with gas chambers';
  chart.appendChild(legend);

  const belzec = rows.find((r) => r.c.id === 'belzec');
  const birkenau = rows.find((r) => r.c.id === 'birkenau');
  if (belzec && birkenau) {
    $('campCallout').textContent = `At Bełżec, at least ${fmt(belzec.c.victims_count)} people were murdered `
      + `on grounds that today cover ${belzec.stats.area_km2} km², about ${fmt(belzec.stats.pitches)} football pitches. `
      + `Birkenau's outline alone is ${Math.round(birkenau.stats.area_km2 / belzec.stats.area_km2)} times larger.`;
  }
}

async function main() {
  setupTime();
  setupPoison();
  setupTrains();
  const manifest = await loadManifest();
  await setupCity(manifest);
  await setupCampChart(manifest);
}

main().catch((err) => {
  console.error(err);
  $('cityStatus').textContent = 'Could not load the data for this page.';
});
