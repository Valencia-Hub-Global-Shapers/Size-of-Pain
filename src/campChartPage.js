// campChartPage.js - each camp's area beside its number of victims.

import { loadCamp, loadManifest } from './camps.js';
import { $, el } from './dom.js';
import {
  formatNumber, initI18n, onLanguageChange, pageUrl, t, translateCamp,
} from './i18n.js';

/** Camps built only for killing; read from the original English type. */
const isKillingCentre = (c) => c.type === 'Extermination camp';

function createLegend() {
  const legend = el('p', { class: 'small legend' });
  [['bar-killing', 'legendKilling'], ['bar-other', 'legendOther']].forEach(([cls, key]) => {
    const item = el('span');
    item.append(el('span', { class: `key ${cls}`, 'aria-hidden': 'true' }), t(`numbers.camps.${key}`));
    legend.append(item);
  });
  return legend;
}

function createRow({ camp, stats }, max) {
  const c = translateCamp(camp);
  const name = c.id === 'birkenau' ? 'Auschwitz' : (c.short || c.name);
  const row = el('tr');
  const label = el('th', { scope: 'row' });
  label.append(el('a', { href: pageUrl(`camp.html?camp=${encodeURIComponent(c.id)}`) }, name));

  const victims = el('td');
  const track = el('div', { class: 'bar-track' });
  const bar = el('span', { class: `bar ${isKillingCentre(camp) ? 'bar-killing' : 'bar-other'}` });
  bar.style.setProperty('--share', c.victims_count / max);
  track.append(bar, el('span', {}, formatNumber(c.victims_count)));
  victims.append(track);

  row.append(label, victims, el('td', { class: 'number' }, `${formatNumber(stats.area_km2)} km²`));
  return row;
}

function render(rows) {
  const max = Math.max(...rows.map(({ camp }) => camp.victims_count));
  const table = el('table', { class: 'chart' });
  const head = el('thead');
  const headRow = el('tr');
  headRow.append(
    el('th', { scope: 'col' }, t('numbers.camps.camp')),
    el('th', { scope: 'col' }, t('numbers.camps.victims')),
    el('th', { scope: 'col', class: 'number' }, t('numbers.camps.area'))
  );
  head.append(headRow);
  const body = el('tbody');
  body.append(...rows.map((row) => createRow(row, max)));
  table.append(head, body);
  $('campChart').replaceChildren(createLegend(), table);

  const belzec = rows.find(({ camp }) => camp.id === 'belzec');
  $('campCallout').textContent = belzec ? t('numbers.camps.callout', {
    victims: formatNumber(belzec.camp.victims_count),
    area: formatNumber(belzec.stats.area_km2),
  }) : '';
}

async function main() {
  await initI18n();
  const manifest = await loadManifest();
  const camps = manifest.camps.filter((c) => c.victims_count && c.id !== 'auschwitz-i');
  const datasets = await Promise.all(camps.map(loadCamp));
  const rows = camps
    .map((camp, i) => ({ camp, stats: datasets[i].stats }))
    .sort((a, b) => b.camp.victims_count - a.camp.victims_count);
  render(rows);
  onLanguageChange(() => render(rows));
}

main().catch((err) => {
  console.error(err);
  $('campChart').textContent = t('numbers.loadError');
});
