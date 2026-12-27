// campPage.js - the page of one camp: camp.html?camp=<id>.

import { loadCamp, loadOutlines } from './camps.js';
import { $, el, sourceLink } from './dom.js';
import {
  formatNumber, initI18n, onLanguageChange, pageUrl, showPage, t, translateCamp,
} from './i18n.js';
import { LAYER_ORDER } from './layers.js';
import { createSwatch, drawPlan } from './plan.js';

/** The notes on each kind of feature drawn on the plan, closed at first. */
function renderLayers(c, data) {
  const drawn = new Set(data.features.map((f) => f.k));
  const open = new Set(
    [...$('campLayers').querySelectorAll('details[open]')].map((d) => d.dataset.kind)
  );
  $('campLayers').replaceChildren(...LAYER_ORDER.filter((k) => drawn.has(k)).map((kind) => {
    const note = c.layers?.[kind];
    const text = (typeof note === 'object' ? note.text : note) || t(`layers.${kind}.general`);
    const details = el('details', { 'data-kind': kind });
    details.open = open.has(kind);
    const summary = el('summary');
    summary.append(createSwatch(kind), c.layer_labels?.[kind] || t(`layers.${kind}.label`));
    details.append(summary, el('p', { class: 'measure' }, text));
    return details;
  }));
}

function render(camp, data) {
  const c = translateCamp(camp);
  const { stats } = data;
  document.title = `${c.name} | Size of Pain`;
  $('campName').textContent = c.name;
  $('campType').replaceChildren(`${c.type}, `, el('span', { class: 'nowrap' }, c.years));
  $('campPlace').textContent = t('camp.siteToday', { place: c.place });
  $('campSummary').textContent = c.summary;
  $('campVictims').textContent = c.victims || '';

  const id = encodeURIComponent(c.id);
  $('compareLink').hidden = !c.victims_count;
  $('compareLink').href = pageUrl(`numbers-city.html?figure=${id}`);
  $('placeLink').href = pageUrl(`index.html?camp=${id}`);
  $('actualLink').href = pageUrl(`map.html?camp=${id}`);

  $('factArea').textContent = `${formatNumber(stats.area_km2)} km²`;
  $('factPerimeter').textContent = `${formatNumber(stats.perimeter_km)} km`;
  $('factWalk').textContent = t('camp.minutes', { n: formatNumber(stats.walk_min) });
  $('factPitches').textContent = formatNumber(stats.pitches);

  const bar = drawPlan($('plan'), data);
  $('plan').setAttribute('aria-label', t('plan.label', { camp: c.name }));
  $('planCaption').textContent = `${c.boundary_note || ''} ${t('plan.scale', { bar })}`.trim();

  renderLayers(c, data);
  $('campSources').replaceChildren(...(c.sources || []).map((src) => {
    const item = el('li');
    item.append(sourceLink(src));
    return item;
  }));
  $('campPage').hidden = false;
}

async function main() {
  await initI18n();
  const id = new URLSearchParams(location.search).get('camp');
  const entry = (await loadOutlines()).find(({ camp }) => camp.id === id);
  if (!entry) throw new Error(`Unknown camp: ${id}`);
  const { camp } = entry;
  let { data } = entry;
  onLanguageChange(() => render(camp, data));

  // The text and the outline come first; the buildings follow.
  render(camp, data);
  showPage();
  data = await loadCamp(camp);
  render(camp, data);
}

main().catch((err) => {
  console.error(err);
  const showError = () => { $('campError').textContent = t('camp.error'); };
  showError();
  onLanguageChange(showError);
  $('campError').hidden = false;
}).finally(showPage);
