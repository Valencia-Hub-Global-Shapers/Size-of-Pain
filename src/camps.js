// camps.js - loads the list of camps (data/camps.json), the outlines of
// all of them (data/outlines.json) and each camp's full dataset.

import { loadJson } from './json.js';

export const loadManifest = () => loadJson('data/camps.json');

/** Every feature of one camp, with its stats. */
export const loadCamp = (entry) => loadJson(entry.data);

/** The camps in order, each with its boundary and stats only. */
export async function loadOutlines() {
  const [{ camps }, outlines] = await Promise.all([
    loadManifest(), loadJson('data/outlines.json'),
  ]);
  return camps
    .map((camp) => ({ camp, data: outlines[camp.id] }))
    .filter(({ data }) => data);
}
