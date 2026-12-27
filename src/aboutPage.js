// aboutPage.js - the About page. Its list of sources is built from the
// files the other pages read, so that it is always complete.

import { loadManifest } from './camps.js';
import { $, el, listSources } from './dom.js';
import { PRESET_CITIES, SOURCES } from './figures.js';
import {
  initI18n, onLanguageChange, pageUrl, showPage, t, translateCamp,
} from './i18n.js';
import { CAMP_SYSTEM_SOURCES, MAP_SOURCES } from './layers.js';

/** The sources of a camp, with those cited only by one of its layers. */
function sourcesOf(camp) {
  const all = [
    ...(camp.sources || []),
    ...Object.values(camp.layers || {}).flatMap((note) => note.sources || []),
  ];
  return [...new Map(all.map((src) => [src.url, src])).values()];
}

function renderCamps(camps) {
  $('campSources').replaceChildren(...camps.map((camp) => {
    const group = el('div');
    const name = el('dt');
    name.append(el(
      'a',
      { href: pageUrl(`camp.html?camp=${encodeURIComponent(camp.id)}`) },
      translateCamp(camp).name
    ));
    const list = el('ul', { class: 'source-list' });
    listSources(list, sourcesOf(camp));
    const cell = el('dd');
    cell.append(list);
    group.append(name, cell);
    return group;
  }));
}

async function main() {
  listSources($('generalSources'), Object.values(SOURCES));
  listSources($('layerSources'), CAMP_SYSTEM_SOURCES);
  listSources($('citySources'), [...new Set(PRESET_CITIES.map((c) => c.source))]);
  listSources($('mapSources'), MAP_SOURCES);
  await initI18n();
  const { camps } = await loadManifest();
  renderCamps(camps);
  onLanguageChange(() => renderCamps(camps));
}

main().catch((err) => {
  console.error(err);
  $('campSources').textContent = t('camps.error');
}).finally(showPage);
