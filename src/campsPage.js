// campsPage.js - the camps as cards, grouped by type, with their outlines
// at the same scale.

import { loadOutlines } from './camps.js';
import { $, el } from './dom.js';
import {
  formatNumber, initI18n, onLanguageChange, pageUrl, showPage, t, translateCamp,
} from './i18n.js';
import { createTile, longestSide } from './plan.js';

const MARGIN = 1.12; // room around the largest camp in its square

// The groups, matched against the English type in data/camps.json. Any
// type that is not listed falls into the group of concentration camps.
const GROUPS = [
  { id: 'killing', types: ['Extermination camp'] },
  { id: 'mixed', types: ['Concentration and extermination camp'] },
  { id: 'concentration', types: [] },
  { id: 'transit', types: ['Transit camp'] },
];

function groupOf(camp) {
  const group = GROUPS.find(({ types }) => types.includes(camp.type));
  return group ? group.id : 'concentration';
}

function createCard({ camp, data }, side) {
  const c = translateCamp(camp);
  const card = el('a', {
    class: 'card', href: pageUrl(`camp.html?camp=${encodeURIComponent(c.id)}`),
  });
  const body = el('div', { class: 'card-body' });
  const meta = el('p', { class: 'card-meta' });
  meta.append(c.place, el('br'), c.years);
  body.append(
    el('h3', {}, c.name),
    meta,
    el('p', { class: 'card-fact' }, `${formatNumber(data.stats.area_km2)} km²`),
    el('p', { class: 'card-fact' }, c.victims_short || '')
  );
  card.append(createTile(data, side), body);
  const item = el('li');
  item.append(card);
  return item;
}

function render(entries) {
  const side = longestSide(entries.map(({ data }) => data)) * MARGIN;
  const sections = GROUPS.map(({ id }) => {
    const members = entries.filter(({ camp }) => groupOf(camp) === id);
    if (!members.length) return null;
    const section = el('section', { class: 'section' });
    const list = el('ul', { class: 'cards' });
    list.append(...members.map((entry) => createCard(entry, side)));
    section.append(el('h2', {}, t(`camps.groups.${id}`)), list);
    return section;
  });
  $('campGroups').replaceChildren(...sections.filter(Boolean));
}

async function main() {
  await initI18n();
  const entries = await loadOutlines();
  render(entries);
  onLanguageChange(() => render(entries));
}

main().catch((err) => {
  console.error(err);
  $('campGroups').textContent = t('camps.error');
}).finally(showPage);
