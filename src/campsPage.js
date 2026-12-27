// campsPage.js - the list of camps, grouped by type.

import { loadCamp, loadManifest } from './camps.js';
import { $, el } from './dom.js';
import {
  formatNumber, initI18n, onLanguageChange, pageUrl, t, translateCamp,
} from './i18n.js';
import { createOutline, widest } from './plan.js';

const OUTLINE_WIDTH = 84; // pixels, for the widest camp
const COLUMNS = ['outline', 'camp', 'place', 'years', 'area', 'victims'];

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

// The roles repeat what a table already means, because the phone layout
// changes the display of its rows and browsers then drop the meaning.
function createRow({ camp, data }, scale) {
  const c = translateCamp(camp);
  const row = el('tr', { role: 'row' });
  const cell = (column, content, tag = 'td') => {
    const node = el(tag, { class: `col-${column}`, role: tag === 'th' ? 'rowheader' : 'cell' });
    if (tag === 'th') node.setAttribute('scope', 'row');
    node.append(content);
    return node;
  };
  const link = el('a', { href: pageUrl(`camp.html?camp=${encodeURIComponent(c.id)}`) }, c.name);
  row.append(
    cell('outline', createOutline(data, scale)),
    cell('camp', link, 'th'),
    cell('place', c.place),
    cell('years', c.years),
    cell('area', `${formatNumber(data.stats.area_km2)} km²`),
    cell('victims', c.victims_short || '')
  );
  return row;
}

function createTable(entries, scale, titleId) {
  const table = el('table', { class: 'camp-table', role: 'table', 'aria-labelledby': titleId });
  const head = el('thead', { role: 'rowgroup' });
  const headRow = el('tr', { role: 'row' });
  headRow.append(...COLUMNS.map((column) => el(
    'th',
    { scope: 'col', role: 'columnheader', class: `col-${column}` },
    t(`camps.columns.${column}`)
  )));
  head.append(headRow);
  const body = el('tbody', { role: 'rowgroup' });
  body.append(...entries.map((entry) => createRow(entry, scale)));
  table.append(head, body);
  return table;
}

function render(entries) {
  const scale = OUTLINE_WIDTH / widest(entries.map(({ data }) => data));
  const sections = GROUPS.map(({ id }) => {
    const members = entries.filter(({ camp }) => groupOf(camp) === id);
    if (!members.length) return null;
    const section = el('section', { class: 'section' });
    const titleId = `group-${id}`;
    section.append(
      el('h2', { id: titleId }, t(`camps.groups.${id}`)),
      createTable(members, scale, titleId)
    );
    return section;
  });
  $('campGroups').replaceChildren(...sections.filter(Boolean));
}

async function main() {
  await initI18n();
  const { camps } = await loadManifest();
  const datasets = await Promise.all(camps.map(loadCamp));
  const entries = camps.map((camp, i) => ({ camp, data: datasets[i] }));
  render(entries);
  onLanguageChange(() => render(entries));
}

main().catch((err) => {
  console.error(err);
  $('campGroups').textContent = t('camps.error');
});
