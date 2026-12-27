// namesPage.js - the time to read six million names, and to keep a minute
// of silence for each victim.

import { $, el } from './dom.js';
import { TIME } from './figures.js';
import { formatNumber, initI18n, onLanguageChange, showPage, t } from './i18n.js';

const DAYS = (TIME.victims * TIME.secondsPerName) / 86400;
const YEARS = TIME.victims / (60 * 24 * 365.25);

/** Marks in a row, the first ones filled and the last of them in part. */
function drawStrip(container, total, filled) {
  container.replaceChildren(...Array.from({ length: total }, (_, i) => {
    const mark = el('span', { class: 'mark' });
    const share = Math.min(1, Math.max(0, filled - i));
    mark.style.setProperty('--fill', `${Math.round(share * 100)}%`);
    return mark;
  }));
}

function renderTexts() {
  $('readText').textContent = t('numbers.time.read', {
    seconds: TIME.secondsPerName, n: Math.round(DAYS),
  });
  $('silenceText').textContent = t('numbers.time.silence', {
    n: formatNumber(YEARS, { maximumFractionDigits: 1 }),
  });
}

async function main() {
  drawStrip($('readStrip'), 365, DAYS);
  drawStrip($('silenceStrip'), Math.ceil(YEARS), YEARS);
  await initI18n();
  renderTexts();
  onLanguageChange(renderTexts);
}

main().catch((err) => console.error(err)).finally(showPage);
