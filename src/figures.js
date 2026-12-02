// figures.js - the historical figures used on the "In numbers" page, each
// with its source. Keep every number conservative and attributed: where
// historians give a range, use the lower bound or say "about".

export const SOURCES = {
  ushmmNumbers: {
    label: 'USHMM: Documenting numbers of victims of the Holocaust and Nazi persecution',
    url: 'https://encyclopedia.ushmm.org/content/en/article/documenting-numbers-of-victims-of-the-holocaust-and-nazi-persecution',
  },
  ushmmChildren: {
    label: 'USHMM: Children during the Holocaust',
    url: 'https://encyclopedia.ushmm.org/content/en/article/children-during-the-holocaust',
  },
  ushmmHungary: {
    label: 'USHMM: The Holocaust in Hungary',
    url: 'https://encyclopedia.ushmm.org/content/en/article/the-holocaust-in-hungary',
  },
  ushmmHungaryTimeline: {
    label: 'USHMM: Deportation of Hungarian Jews, 15 May 1944',
    url: 'https://www.ushmm.org/learn/timeline-of-events/1942-1945/deportation-of-hungarian-jews',
  },
  auschwitzZyklon: {
    label: 'Auschwitz-Birkenau Memorial and Museum: Zyklon B',
    url: 'https://www.auschwitz.org/en/stop-denial/zyklon-b/',
  },
  hoess: {
    label: 'J.-C. Pressac, Auschwitz: Technique and Operation of the Gas Chambers (1989), quoting Rudolf Höss',
    url: 'https://phdn.org/archives/holocaust-history.org/auschwitz/pressac/technique-and-operation/pressac0471.shtml',
  },
  hayes: {
    label: 'P. Hayes, From Cooperation to Complicity: Degussa in the Third Reich (2004), as summarised on Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Zyklon_B',
  },
  lorry: {
    label: 'EU Directive 96/53/EC: maximum weight of 40 tonnes for an articulated lorry',
    url: 'https://eur-lex.europa.eu/eli/dir/1996/53/oj',
  },
};

/** Figures that are not tied to a single camp. */
export const GENERAL_FIGURES = [
  {
    id: 'jews',
    value: 6000000,
    label: 'Jews murdered in the Holocaust',
    caption: 'About six million Jewish men, women and children were murdered.',
    source: SOURCES.ushmmNumbers,
  },
  {
    id: 'children',
    value: 1500000,
    label: 'Children murdered',
    caption: 'As many as 1.5 million children were murdered, more than one million of them Jewish.',
    source: SOURCES.ushmmChildren,
  },
  {
    id: 'hungary',
    value: 440000,
    label: 'Jews deported from Hungary in eight weeks, 1944',
    caption: 'About 440,000 Jews were deported from Hungary between 15 May and 9 July 1944, most of them to Auschwitz.',
    source: SOURCES.ushmmHungaryTimeline,
  },
];

/** Cities with a built-in population, so the comparison works offline. */
export const PRESET_CITIES = [
  { name: 'Valencia', population: 800000 },
  { name: 'Kraków', population: 800000 },
  { name: 'Madrid', population: 3300000 },
  { name: 'Barcelona', population: 1660000 },
  { name: 'Berlin', population: 3780000 },
  { name: 'Paris', population: 2100000 },
  { name: 'Amsterdam', population: 930000 },
  { name: 'London', population: 8800000 },
  { name: 'New York', population: 8300000 },
];

/** Plain arithmetic used in the "one name at a time" section. */
export const TIME = {
  victims: 6000000,
  secondsPerName: 3,
};

/** Zyklon B figures. */
export const ZYKLON = {
  kgPerGassing: 6,
  peoplePerGassing: 1500,
  deliveredTonnes: 23.8,
  lorryPayloadTonnes: 25,
};

/** Deportations from Hungary, 15 May to 9 July 1944. */
export const HUNGARY = {
  people: 440000,
  trains: 145,
  days: 56,
};
