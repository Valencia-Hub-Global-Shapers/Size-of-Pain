// home.js - the main page: the camp list of the form, the example towns,
// the plan of Birkenau and every camp's outline at the same scale.

import { loadCamp, loadManifest } from './camps.js';
import { $, el } from './dom.js';
import {
  formatNumber, homeCity, initI18n, onLanguageChange, pageUrl, t, translateCamp,
} from './i18n.js';
import { createOutline, drawPlan, widest } from './plan.js';

const EXAMPLE_CITIES = ['valencia', 'krakow'];
const OUTLINE_WIDTH = 94; // pixels, for the widest camp

function mapUrl(params) {
  return pageUrl(`map.html?${new URLSearchParams(params)}`);
}

/** The links beside the form open the camp chosen in it. */
function updateLinks() {
  const camp = $('campSelect').value;
  $('actualLink').href = mapUrl({ camp });
  const cities = [...EXAMPLE_CITIES].sort((a, b) => (b === homeCity()) - (a === homeCity()));
  $('examples').replaceChildren(...cities.map((id) => {
    const name = t(`cities.${id}`);
    return el('a', { href: mapUrl({ camp, q: name }) }, name);
  }));
}

function renderCampSelect(camps) {
  const select = $('campSelect');
  const selected = select.value;
  select.replaceChildren(
    ...camps.map((c) => el('option', { value: c.id }, translateCamp(c).name))
  );
  select.value = selected;
}

function renderPlan(data) {
  const bar = drawPlan($('plan'), data);
  const area = formatNumber(data.stats.area_km2);
  $('planCaption').textContent = `${t('home.figureCaption', { area })} ${t('plan.scale', { bar })}`;
}

function renderOutlines(entries) {
  const scale = OUTLINE_WIDTH / widest(entries.map(({ data }) => data));
  $('outlines').replaceChildren(...entries.map(({ camp, data }) => {
    const item = el('li');
    const link = el('a', { href: pageUrl(`camp.html?camp=${encodeURIComponent(camp.id)}`) });
    link.append(createOutline(data, scale), el('span', {}, translateCamp(camp).name));
    item.append(link);
    return item;
  }));
}

async function main() {
  await initI18n();
  $('campSelect').addEventListener('change', updateLinks);

  const { camps } = await loadManifest();
  let entries = [];

  function render() {
    renderCampSelect(camps);
    updateLinks();
    if (!entries.length) return;
    const birkenau = entries.find(({ camp }) => camp.id === 'birkenau');
    if (birkenau) renderPlan(birkenau.data);
    renderOutlines(entries);
  }

  // The form works before the outlines have loaded.
  renderCampSelect(camps);
  // The page of a camp links here with that camp chosen.
  const wanted = new URLSearchParams(location.search).get('camp');
  if (camps.some((c) => c.id === wanted)) $('campSelect').value = wanted;
  render();
  onLanguageChange(render);

  const datasets = await Promise.all(camps.map((c) => loadCamp(c).catch(() => null)));
  entries = camps
    .map((camp, i) => ({ camp, data: datasets[i] }))
    .filter(({ data }) => data);
  if (!entries.length) throw new Error('No camp outlines could be loaded');
  render();
}

main().catch((err) => {
  console.error(err);
  $('outlines').replaceChildren(el('li', { class: 'error' }, t('camps.error')));
});
