// numbers.js - fills the "In numbers" page: the city comparison, the
// time, poison and train sections, and the camp size / death toll chart.

import { loadCamp, loadManifest } from './camps.js';
import { nominatimHeaders, shortName } from './geocode.js';
import {
  GENERAL_FIGURES, HUNGARY, PRESET_CITIES, SOURCES, TIME, ZYKLON,
} from './figures.js';
import {
  formatNumber, homeCity, initI18n, ofPlace, onLanguageChange, pageUrl, t, translateCamp,
} from './i18n.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => formatNumber(Math.round(n));
const fixed = (n, digits) => formatNumber(n, {
  minimumFractionDigits: digits, maximumFractionDigits: digits,
});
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

function setSources(node, sources) {
  node.textContent = `${t('numbers.sources')} `;
  sources.forEach((src, i) => {
    if (i) node.append('; ');
    node.append(sourceLink(src));
  });
  node.append('.');
}

// ---------------------------------------------------------------------------
// 01 City comparison
// ---------------------------------------------------------------------------

/** The entries of the figure list, in the current language. */
function buildFigures(manifest) {
  const general = GENERAL_FIGURES.map((f) => ({
    ...f,
    label: t(`figures.${f.id}.label`),
    caption: t(`figures.${f.id}.caption`),
  }));
  const camps = manifest.camps
    .filter((c) => c.victims_count && c.id !== 'auschwitz-i')
    .map((c) => campFigure(translateCamp(c)));
  return { general, camps };
}

function campFigure(c) {
  const victimSource = (c.sources || []).find((s) => /victim|number/i.test(s.label))
    || (c.sources || [])[0];
  const isAuschwitz = c.id === 'birkenau';
  return {
    id: c.id,
    value: c.victims_count,
    label: isAuschwitz
      ? t('numbers.city.murderedAuschwitz')
      : t('numbers.city.murderedAt', { camp: c.short || c.name }),
    caption: c.victims,
    source: victimSource,
    campId: c.id,
  };
}

/** "6,000,000 people"; some languages word round millions differently. */
function people(n) {
  const key = n % 1000000 === 0 ? 'numbers.city.peopleMillions' : 'numbers.city.people';
  return t(key, { n: fmt(n) });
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
    headers: nominatimHeaders(),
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
    let legend = t('numbers.city.squares', { city, ofCity: ofPlace(city) });
    if (whole > MAX_TILES) {
      legend += ` ${t('numbers.city.squaresCut', { shown: MAX_TILES, rest: fmt(whole - MAX_TILES) })}`;
    }
    return legend;
  }
  // Under one city: a 10 x 10 grid where each cell is 1% of the population.
  container.classList.add('tiles-grid');
  const filled = Math.max(1, Math.round(ratio * 100));
  for (let i = 0; i < 100; i += 1) {
    container.appendChild(el('span', { class: i < filled ? 'cell cell-on' : 'cell' }));
  }
  const legend = t('numbers.city.grid', { city, ofCity: ofPlace(city) });
  return ratio < 0.005 ? `${legend} ${t('numbers.city.gridSmall')}` : legend;
}

function renderCityResult(figure, city, population) {
  const ratio = figure.value / population;
  const params = { people: people(figure.value), city, ofCity: ofPlace(city) };
  let headline;
  if (ratio >= 1) {
    params.times = ratio < 10 ? formatNumber(ratio, { maximumFractionDigits: 1 }) : fmt(ratio);
    headline = t(ratio < 1.05 ? 'numbers.city.same' : 'numbers.city.times', params);
  } else {
    const pct = ratio * 100;
    params.percent = fixed(pct, pct < 1 ? 2 : Number(pct < 10));
    headline = t('numbers.city.share', params);
    // "One in every 1" says nothing, so it is left out for large shares.
    const oneIn = Math.round(1 / ratio);
    if (oneIn > 1) headline += ` ${t('numbers.city.oneIn', { n: fmt(oneIn) })}`;
  }
  $('cityHeadline').textContent = headline;
  const legend = renderTiles($('cityTiles'), ratio, city);
  $('cityTiles').setAttribute('aria-label', headline);
  $('cityLegend').textContent = legend;
  $('cityCaption').textContent = figure.caption || '';
  $('cityResult').hidden = false;
}

/** The built-in city with this name, in the current language or in English. */
function findPreset(name) {
  const wanted = name.toLowerCase();
  return PRESET_CITIES.find((p) => (
    [t(`cities.${p.id}`), p.name].some((n) => n.toLowerCase() === wanted)
  ));
}

function setupCity(manifest) {
  const select = $('figureSelect');
  const status = $('cityStatus');
  const popInput = $('popInput');
  const cityInput = $('cityInput');
  const figures = new Map();

  let city = '';
  let preset = null; // the built-in city shown, if any
  let chosen = false; // false while the page still shows its own example
  let population = NaN;
  let note = () => ''; // writes the status line in the current language

  function setNote(writeNote) {
    note = writeNote;
    status.textContent = note();
  }

  function renderSelect() {
    const selected = select.value;
    const { general, camps } = buildFigures(manifest);
    const option = (f) => {
      figures.set(f.id, f);
      return el('option', { value: f.id }, `${f.label} (${fmt(f.value)})`);
    };
    const group = el('optgroup', { label: t('numbers.city.byCamp') });
    group.append(...camps.map(option));
    select.replaceChildren(...general.map(option), group);
    if (figures.has(selected)) select.value = selected;
  }

  function renderPresets() {
    const home = PRESET_CITIES.find((p) => p.id === homeCity());
    const cities = [home, ...PRESET_CITIES.filter((p) => p !== home)];
    $('presetRow').replaceChildren(...cities.map((p) => {
      const b = el('button', { type: 'button', class: 'preset' }, t(`cities.${p.id}`));
      b.addEventListener('click', () => {
        chosen = true;
        usePreset(p);
      });
      return b;
    }));
  }

  function update() {
    const figure = figures.get(select.value);
    $('citySource').replaceChildren(
      figure.source ? sourceLink(figure.source) : t('numbers.city.seeCamp')
    );
    const mapParams = new URLSearchParams();
    mapParams.set('camp', figure.campId || 'birkenau');
    if (city) mapParams.set('q', city);
    $('mapCta').href = pageUrl(`map.html?${mapParams}`);
    if (city && population > 0) renderCityResult(figure, city, population);
  }

  function useCity(name, pop, writeNote) {
    city = name;
    preset = null;
    population = pop;
    cityInput.value = name;
    popInput.value = fmt(pop);
    setNote(writeNote);
    update();
  }

  function usePreset(p) {
    useCity(t(`cities.${p.id}`), p.population, () => t('numbers.city.approx', {
      city: t(`cities.${p.id}`),
      ofCity: ofPlace(t(`cities.${p.id}`)),
      n: fmt(p.population),
    }));
    preset = p;
  }

  function useHomeCity() {
    usePreset(PRESET_CITIES.find((p) => p.id === homeCity()));
  }

  let request = 0;
  async function search(query) {
    const q = query.trim();
    if (!q) return;
    chosen = true;
    const known = findPreset(q);
    if (known) {
      usePreset(known);
      return;
    }
    const req = ++request;
    setNote(() => t('numbers.city.lookingUp'));
    try {
      const r = await lookupPopulation(q);
      if (req !== request) return;
      if (!r.found) {
        setNote(() => t('numbers.city.notFound'));
      } else if (!r.population) {
        city = r.name;
        preset = null;
        population = NaN;
        $('cityResult').hidden = true;
        setNote(() => t('numbers.city.noPopulation', { city: r.name, ofCity: ofPlace(r.name) }));
        popInput.focus();
      } else {
        useCity(r.name, r.population, () => {
          const n = fmt(r.population) + (r.date ? ` (${r.date})` : '');
          return t('numbers.city.found', { city: r.name, ofCity: ofPlace(r.name), n });
        });
      }
    } catch {
      if (req === request) {
        city = q;
        preset = null;
        setNote(() => t('numbers.city.lookupFailed'));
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
      chosen = true;
      population = p;
      if (!city) city = cityInput.value.trim() || t('numbers.city.yourTown');
      update();
    }
  });
  select.addEventListener('change', update);

  renderSelect();
  renderPresets();

  const params = new URLSearchParams(location.search);
  const wanted = params.get('figure') === 'auschwitz-i' ? 'birkenau' : params.get('figure');
  if (wanted && figures.has(wanted)) select.value = wanted;

  onLanguageChange(() => {
    renderSelect();
    renderPresets();
    if (!chosen) {
      useHomeCity();
      return;
    }
    if (preset) {
      city = t(`cities.${preset.id}`);
      cityInput.value = city;
    }
    if (population > 0) popInput.value = fmt(population);
    setNote(note);
    update();
  });

  update();
  const place = params.get('place');
  if (place) search(place.split(',')[0]);
  else useHomeCity();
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

function renderTime() {
  const seconds = TIME.victims * TIME.secondsPerName;
  const days = seconds / 86400;
  const n = Math.round(days);
  $('readDays').textContent = t('numbers.time.readDays', { n });
  $('readText').textContent = t('numbers.time.readText', { seconds: TIME.secondsPerName });
  renderStrip($('readStrip'), 365, days, 'day');
  $('readStrip').setAttribute('aria-label', t('numbers.time.readStrip', { n }));
  $('readStrip').classList.add('year-days');

  const years = TIME.victims / (60 * 24 * 365.25);
  const yearsText = t('numbers.time.silenceYears', { n: fixed(years, 1) });
  $('silenceYears').textContent = yearsText;
  $('silenceText').textContent = t('numbers.time.silenceText');
  renderStrip($('silenceStrip'), 12, years, 'year');
  $('silenceStrip').setAttribute('aria-label', t('numbers.time.silenceStrip', { years: yearsText }));
}

// ---------------------------------------------------------------------------
// 03 Poison
// ---------------------------------------------------------------------------

function renderPoison() {
  const grams = (ZYKLON.kgPerGassing * 1000) / ZYKLON.peoplePerGassing;
  const params = { kg: ZYKLON.kgPerGassing, people: fmt(ZYKLON.peoplePerGassing) };
  $('perPerson').textContent = `${formatNumber(grams)} g`;
  $('perPersonText').textContent = t('numbers.poison.perPerson', params);
  $('tins').replaceChildren(
    ...Array.from({ length: ZYKLON.kgPerGassing }, () => el('span', { class: 'tin' }))
  );
  $('people').replaceChildren(
    ...Array.from({ length: ZYKLON.peoplePerGassing }, () => el('span', { class: 'dot' }))
  );
  $('people').setAttribute('aria-label', t('numbers.poison.dots', params));
  $('poisonLegend').textContent = t('numbers.poison.legend', params);

  const share = ZYKLON.deliveredTonnes / ZYKLON.lorryPayloadTonnes;
  $('delivered').textContent = `${formatNumber(ZYKLON.deliveredTonnes)} t`;
  $('deliveredText').textContent = t('numbers.poison.delivered');
  drawLorry($('lorry'), share);
  $('lorry').setAttribute('aria-label', t('numbers.poison.lorry', {
    percent: Math.round(share * 100),
    tonnes: ZYKLON.lorryPayloadTonnes,
  }));
  $('deliveredNote').textContent = t('numbers.poison.deliveredNote');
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
    <text class="lorry-label" x="${(10 + loadW / 2).toFixed(1)}" y="50" text-anchor="middle">${formatNumber(ZYKLON.deliveredTonnes)} t</text>
    <text class="lorry-cap" x="8" y="108">${t('numbers.poison.capacity', { tonnes: ZYKLON.lorryPayloadTonnes })}</text>`;
  svg.setAttribute('xmlns', SVG_NS);
}

// ---------------------------------------------------------------------------
// 04 Trains
// ---------------------------------------------------------------------------

function renderTrains() {
  const perDay = fmt(Math.round(HUNGARY.people / HUNGARY.days / 100) * 100);
  const perTrain = fmt(Math.round(HUNGARY.people / HUNGARY.trains / 100) * 100);
  $('trainPeople').textContent = `~${fmt(HUNGARY.people)}`;
  $('trainDays').textContent = String(HUNGARY.days);
  $('trainCount').textContent = `${HUNGARY.trains}+`;
  $('trainPerDay').textContent = `~${perDay}`;
  const strip = $('dayStrip');
  strip.replaceChildren(
    ...Array.from({ length: HUNGARY.days }, () => el('span', { class: 'daymark' }))
  );
  strip.setAttribute('aria-label', t('numbers.trains.strip', { n: HUNGARY.days }));
  $('trainSentence').textContent = t('numbers.trains.sentence', { perDay, perTrain });
  setSources($('trainSources'), [SOURCES.ushmmHungaryTimeline, SOURCES.ushmmHungary]);
}

// ---------------------------------------------------------------------------
// 05 Camps: size and death toll
// ---------------------------------------------------------------------------

/** Camps built only for killing; read from the original English type. */
const isKillingCentre = (c) => /extermination camp$/i.test(c.type) && !/concentration/i.test(c.type);

async function setupCampChart(manifest) {
  const camps = manifest.camps.filter((c) => c.victims_count && c.id !== 'auschwitz-i');
  const data = await Promise.all(camps.map((c) => loadCamp(c).catch(() => null)));
  const rows = camps
    .map((c, i) => ({ c, stats: data[i] && data[i].stats }))
    .filter((r) => r.stats)
    .sort((a, b) => b.c.victims_count - a.c.victims_count);
  renderCampChart(rows);
  onLanguageChange(() => renderCampChart(rows));
}

function renderCampChart(rows) {
  const max = Math.max(...rows.map((r) => r.c.victims_count));
  const chart = $('campChart');
  chart.innerHTML = '';

  const head = el('div', { class: 'bar-row bar-head', 'aria-hidden': 'true' });
  head.append(
    el('span', {}, t('numbers.camps.camp')),
    el('span', {}, t('numbers.camps.victims')),
    el('span', { class: 'bar-area' }, t('numbers.camps.area'))
  );
  chart.appendChild(head);

  rows.forEach(({ c: original, stats }) => {
    const c = translateCamp(original);
    const area = formatNumber(stats.area_km2);
    const name = c.id === 'birkenau' ? 'Auschwitz' : (c.short || c.name);
    const row = el('a', {
      class: `bar-row${isKillingCentre(original) ? ' is-killing' : ''}`,
      href: pageUrl(`map.html?camp=${encodeURIComponent(c.id)}`),
      title: t('numbers.camps.rowTitle', {
        victims: c.victims_short, area, pitches: fmt(stats.pitches),
      }),
    });
    row.appendChild(el('span', { class: 'bar-name' }, name));
    const track = el('span', { class: 'bar-track' });
    const bar = el('span', { class: 'bar' });
    bar.style.width = `${((c.victims_count / max) * 100).toFixed(2)}%`;
    track.appendChild(bar);
    track.appendChild(el('span', { class: 'bar-value' }, fmt(c.victims_count)));
    row.appendChild(track);
    row.appendChild(el('span', { class: 'bar-area' }, `${area} km²`));
    chart.appendChild(row);
  });

  const legend = el('p', { class: 'tiles-legend' });
  legend.innerHTML = `<span class="key key-killing"></span> ${t('numbers.camps.legendKilling')} &nbsp; `
    + `<span class="key"></span> ${t('numbers.camps.legendOther')}`;
  chart.appendChild(legend);

  const belzec = rows.find((r) => r.c.id === 'belzec');
  const birkenau = rows.find((r) => r.c.id === 'birkenau');
  if (belzec && birkenau) {
    $('campCallout').textContent = t('numbers.camps.callout', {
      victims: fmt(belzec.c.victims_count),
      area: formatNumber(belzec.stats.area_km2),
      pitches: fmt(belzec.stats.pitches),
      times: Math.round(birkenau.stats.area_km2 / belzec.stats.area_km2),
    });
  }
}

function renderFixedSections() {
  renderTime();
  renderPoison();
  renderTrains();
}

async function main() {
  await initI18n();
  renderFixedSections();
  onLanguageChange(renderFixedSections);
  const manifest = await loadManifest();
  setupCity(manifest);
  await setupCampChart(manifest);
}

main().catch((err) => {
  console.error(err);
  $('cityStatus').textContent = t('numbers.loadError');
});
