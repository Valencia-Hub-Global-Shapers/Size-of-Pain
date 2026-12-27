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
  yadVashemNames: {
    label: 'Yad Vashem: Names Database',
    url: 'https://collections.yadvashem.org/en/names',
  },
};

/**
 * Figures that are not tied to a single camp. Their label and caption are
 * in i18n/<lang>.json, under "figures".
 */
export const GENERAL_FIGURES = [
  {
    id: 'jews',
    value: 6000000,
    source: SOURCES.ushmmNumbers,
  },
  {
    id: 'children',
    value: 1500000,
    source: SOURCES.ushmmChildren,
  },
  {
    id: 'hungary',
    value: 440000,
    source: SOURCES.ushmmHungaryTimeline,
  },
];

/**
 * Cities with a built-in population, so the comparison works offline.
 * Their translated names are in i18n/<lang>.json, under "cities".
 */
export const PRESET_CITIES = [
  { id: 'valencia', name: 'Valencia', population: 800000 },
  { id: 'krakow', name: 'Kraków', population: 800000 },
  { id: 'madrid', name: 'Madrid', population: 3300000 },
  { id: 'barcelona', name: 'Barcelona', population: 1660000 },
  { id: 'berlin', name: 'Berlin', population: 3780000 },
  { id: 'paris', name: 'Paris', population: 2100000 },
  { id: 'amsterdam', name: 'Amsterdam', population: 930000 },
  { id: 'london', name: 'London', population: 8800000 },
  { id: 'newYork', name: 'New York', population: 8300000 },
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
