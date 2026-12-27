// cityPage.js - a number of victims beside the population of a city.

import { loadManifest } from './camps.js';
import { $, el, sourceLink } from './dom.js';
import { GENERAL_FIGURES, PRESET_CITIES } from './figures.js';
import { nominatimHeaders, shortName } from './geocode.js';
import {
  formatNumber, homeCity, initI18n, ofPlace, onLanguageChange, pageUrl, showPage, t,
  translateCamp,
} from './i18n.js';

const MAX_TILES = 300;
const fmt = (n) => formatNumber(Math.round(n));
const fixed = (n, digits) => formatNumber(n, {
  minimumFractionDigits: digits, maximumFractionDigits: digits,
});

/** The entries of the figure list, in the current language. */
function buildFigures(manifest) {
  const general = GENERAL_FIGURES.map((f) => ({
    ...f,
    label: t(`figures.${f.id}.label`),
    caption: t(`figures.${f.id}.caption`),
  }));
  const camps = manifest.camps
    .filter((c) => c.victims_count && c.id !== 'auschwitz-i')
    .map(campFigure);
  return { general, camps };
}

function campFigure(original) {
  const c = translateCamp(original);
  // Concentration camp totals also count deaths from hunger, disease and
  // exhaustion, so only camps used for extermination say "Murdered". The
  // test reads the original English type.
  const murdered = /extermination/i.test(original.type);
  const victimSource = (c.sources || []).find((s) => /victim|number/i.test(s.label))
    || (c.sources || [])[0];
  const name = c.id === 'birkenau' ? 'Auschwitz' : (c.short || c.name);
  return {
    id: c.id,
    value: c.victims_count,
    label: t(murdered ? 'numbers.city.murderedAt' : 'numbers.city.deathsAt', { camp: name }),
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

/** Draws the comparison and returns the sentence that explains it. */
function renderTiles(container, ratio, city) {
  const params = { city, ofCity: ofPlace(city) };
  const square = (filled) => {
    const node = el('span', { class: 'mark' });
    node.style.setProperty('--fill', `${(filled * 100).toFixed(1)}%`);
    return node;
  };
  container.classList.toggle('tiles-few', ratio >= 1 && ratio <= 12);
  container.classList.toggle('tiles-grid', ratio < 1);

  if (ratio >= 1) {
    // A remainder under 1% is too thin to see, so it is not drawn.
    const total = ratio % 1 < 0.01 ? Math.floor(ratio) : Math.ceil(ratio);
    const shown = Math.min(total, MAX_TILES);
    container.replaceChildren(
      ...Array.from({ length: shown }, (_, i) => square(Math.min(1, ratio - i)))
    );
    const legend = t('numbers.city.squares', params);
    if (total === shown) return legend;
    const cut = { shown: fmt(shown), rest: fmt(total - shown) };
    return `${legend} ${t('numbers.city.squaresCut', cut)}`;
  }
  // Under one city: a 10 x 10 grid where each cell is 1% of the population.
  const filled = Math.max(1, Math.round(ratio * 100));
  container.replaceChildren(
    ...Array.from({ length: 100 }, (_, i) => square(i < filled ? 1 : 0))
  );
  const legend = t('numbers.city.grid', params);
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
    // Above one half, "one in every 2" would be too far from the share.
    if (ratio <= 0.5) headline += ` ${t('numbers.city.oneIn', { n: fmt(1 / ratio) })}`;
  }
  $('cityHeadline').textContent = headline;
  const legend = renderTiles($('cityTiles'), ratio, city);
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
  let note = () => []; // the parts of the status line, in the current language

  function setNote(writeNote) {
    note = writeNote;
    status.replaceChildren(...[note()].flat());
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
    $('mapLink').href = pageUrl(`map.html?${mapParams}`);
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
    useCity(t(`cities.${p.id}`), p.population, () => {
      const name = t(`cities.${p.id}`);
      const params = { city: name, ofCity: ofPlace(name), n: fmt(p.population) };
      return [`${t('numbers.city.official', params)} `, sourceLink(p.source), '.'];
    });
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

async function main() {
  await initI18n();
  setupCity(await loadManifest());
}

main().catch((err) => {
  console.error(err);
  $('cityStatus').textContent = t('numbers.loadError');
}).finally(showPage);
