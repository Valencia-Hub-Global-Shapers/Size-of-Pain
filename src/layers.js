// layers.js - the kinds of feature a camp dataset can contain, with the
// general sources listed under References in each layer's Learn more.
// Their names and general explanations are in i18n/<lang>.json, under
// "layers". Camp-specific text lives in data/camps.json under each
// camp's "layers" key and is shown alongside these.

const USHMM = 'https://encyclopedia.ushmm.org/content/en/article/';
const SRC = {
  camps: { label: 'USHMM Holocaust Encyclopedia: Nazi Camps', url: `${USHMM}nazi-camps` },
  system: { label: 'USHMM Holocaust Encyclopedia: Concentration Camp System, In Depth', url: `${USHMM}concentration-camp-system-in-depth` },
  killing: { label: 'USHMM Holocaust Encyclopedia: Nazi Killing Centers, An Overview', url: `${USHMM}killing-centers-an-overview` },
  osm: { label: 'Map data: OpenStreetMap contributors (ODbL)', url: 'https://www.openstreetmap.org/copyright' },
};

/** The general sources on the camps, without the map data. */
export const CAMP_SYSTEM_SOURCES = [SRC.camps, SRC.system, SRC.killing];

export const MAP_SOURCES = [
  SRC.osm,
  { label: 'Place search: Nominatim', url: 'https://nominatim.org/' },
];

export const LAYER_ORDER = [
  'boundary', 'sector', 'fence', 'barracks', 'watchtower',
  'crematoria', 'railway', 'memorial', 'other',
];

export const LAYER_INFO = {
  boundary: { sources: [SRC.osm, SRC.camps] },
  sector: { sources: [SRC.system] },
  fence: { sources: [SRC.system] },
  barracks: { sources: [SRC.camps, SRC.system] },
  watchtower: { sources: [SRC.system] },
  crematoria: { sources: [SRC.killing] },
  railway: { sources: [SRC.killing] },
  memorial: { sources: [SRC.osm] },
  other: { sources: [SRC.system] },
};
