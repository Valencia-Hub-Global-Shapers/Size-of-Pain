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
    label: 'Jewish children murdered',
    caption: 'About 1.5 million Jewish children were murdered, along with tens of thousands of Romani children and many others.',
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

/** Deportations from Hungary, 15 May to 9 July 1944. */
export const HUNGARY = {
  people: 440000,
  trains: 145,
  days: 56,
};
