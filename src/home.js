// home.js - the main page: the camp list of the form, the example towns,
// the plan of Birkenau and every camp's outline at the same scale.

import { loadCamp, loadOutlines } from './camps.js';
import { $, el } from './dom.js';
import {
  formatNumber, homeCity, initI18n, onLanguageChange, pageUrl, showPage, t, translateCamp,
} from './i18n.js';
import { createOutline, drawPlan, longestSide } from './plan.js';

const EXAMPLE_CITIES = ['valencia', 'krakow'];
const OUTLINE_SIZE = 88; // pixels, for the longest side of any camp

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

function renderCampSelect(entries) {
  const select = $('campSelect');
  const selected = select.value;
  select.replaceChildren(
    ...entries.map(({ camp }) => el('option', { value: camp.id }, translateCamp(camp).name))
  );
  select.value = selected;
}

function renderPlan(data) {
  const bar = drawPlan($('plan'), data);
  const area = formatNumber(data.stats.area_km2);
  $('planCaption').textContent = `${t('home.figureCaption', { area })} ${t('plan.scale', { bar })}`;
}

function renderOutlines(entries) {
  const scale = OUTLINE_SIZE / longestSide(entries.map(({ data }) => data));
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

  const entries = await loadOutlines();
  const { camp: birkenau } = entries.find(({ camp }) => camp.id === 'birkenau');
  const plan = await loadCamp(birkenau);

  function render() {
    renderCampSelect(entries);
    updateLinks();
    renderPlan(plan);
    renderOutlines(entries);
  }
  render();
  // The page of a camp links here with that camp chosen.
  const wanted = new URLSearchParams(location.search).get('camp');
  if (entries.some(({ camp }) => camp.id === wanted)) {
    $('campSelect').value = wanted;
    updateLinks();
  }
  onLanguageChange(render);
}

main().catch((err) => {
  console.error(err);
  $('outlines').replaceChildren(el('li', {}, t('camps.error')));
}).finally(showPage);
