// layers.js - names and general explanations for every kind of feature a
// camp dataset can contain. Camp-specific text lives in data/camps.json
// under each camp's "layers" key and is shown alongside these. The
// sources are listed under References in each layer's Learn more.

const USHMM = 'https://encyclopedia.ushmm.org/content/en/article/';
const SRC = {
  camps: { label: 'USHMM Holocaust Encyclopedia: Nazi Camps', url: `${USHMM}nazi-camps` },
  system: { label: 'USHMM Holocaust Encyclopedia: Concentration Camp System, In Depth', url: `${USHMM}concentration-camp-system-in-depth` },
  killing: { label: 'USHMM Holocaust Encyclopedia: Nazi Killing Centers, An Overview', url: `${USHMM}killing-centers-an-overview` },
  osm: { label: 'Map data: OpenStreetMap contributors (ODbL)', url: 'https://www.openstreetmap.org/copyright' },
};

export const LAYER_ORDER = [
  'boundary', 'sector', 'fence', 'barracks', 'watchtower',
  'crematoria', 'railway', 'memorial', 'other',
];

export const LAYER_INFO = {
  boundary: {
    label: 'Camp boundary',
    general: 'The outer limit of the site as it is mapped today. All the area, perimeter and walking-time figures are measured from this outline. Prisoners were confined inside it, usually behind electrified barbed wire, a ditch or a wall.',
    sources: [SRC.osm, SRC.camps],
  },
  sector: {
    label: 'Sub-camp sectors',
    general: 'Inner fences that split the camp into separately guarded sections. The SS used them to segregate prisoners by sex, origin or purpose and to control movement between parts of the camp.',
    sources: [SRC.system],
  },
  fence: {
    label: 'Fences and walls',
    general: 'Surviving or traced lines of fencing and walls. Most camp fences were double rows of barbed wire, often electrified, overlooked by watchtowers.',
    sources: [SRC.system],
  },
  barracks: {
    label: 'Barracks and blocks',
    general: 'The buildings, or their foundations, where prisoners were forced to live. Many were designed for a fraction of the people eventually crammed into them, with little heating, sanitation or space.',
    sources: [SRC.camps, SRC.system],
  },
  watchtower: {
    label: 'Watchtowers',
    general: 'Guard posts along the perimeter, from which SS guards could shoot anyone approaching the fence.',
    sources: [SRC.system],
  },
  crematoria: {
    label: 'Gas chambers and crematoria',
    general: 'Places of mass murder and the destruction of bodies. Not every camp had a gas chamber. At the killing centres the SS destroyed most of these buildings to hide the crimes, so what you see there are ruins or marked outlines. At several concentration camps they survive.',
    sources: [SRC.killing],
  },
  railway: {
    label: 'Railway and arrival area',
    general: 'Tracks and sidings that brought deportation trains to the camp. Arrival was often the moment families were torn apart and people were selected for forced labour or immediate death.',
    sources: [SRC.killing],
  },
  memorial: {
    label: 'Memorials',
    general: 'Monuments, mass-grave markers and symbolic installations created after the war to commemorate the victims. They are not part of the original camp.',
    sources: [SRC.osm],
  },
  other: {
    label: 'Other structures',
    general: 'Other documented buildings and ruins: administration, kitchens, washrooms, storage, workshops, guardhouses and SS facilities that kept the camp running.',
    sources: [SRC.system],
  },
};
