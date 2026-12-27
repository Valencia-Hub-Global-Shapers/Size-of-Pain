// hungaryPage.js - the deportations from Hungary in 1944.

import { $, el, setSources } from './dom.js';
import { HUNGARY, SOURCES } from './figures.js';
import { formatNumber, initI18n, onLanguageChange, showPage, t } from './i18n.js';

const toHundreds = (n) => formatNumber(Math.round(n / 100) * 100);

function render() {
  const perDay = toHundreds(HUNGARY.people / HUNGARY.days);
  const perTrain = toHundreds(HUNGARY.people / HUNGARY.trains);
  const about = (n) => t('numbers.trains.about', { n });
  $('trainSentence').textContent = t('numbers.trains.sentence', { perDay, perTrain });
  $('trainPeople').textContent = about(formatNumber(HUNGARY.people));
  $('trainDays').textContent = formatNumber(HUNGARY.days);
  $('trainCount').textContent = t('numbers.trains.atLeast', { n: formatNumber(HUNGARY.trains) });
  $('trainPerDay').textContent = about(perDay);
  setSources(
    $('trainSources'),
    t('numbers.sources'),
    [SOURCES.ushmmHungaryTimeline, SOURCES.ushmmHungary]
  );
}

async function main() {
  $('dayStrip').replaceChildren(
    ...Array.from({ length: HUNGARY.days }, () => el('span', { class: 'mark' }))
  );
  await initI18n();
  render();
  onLanguageChange(render);
}

main().catch((err) => console.error(err)).finally(showPage);
