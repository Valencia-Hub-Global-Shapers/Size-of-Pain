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

/** Official population figures. Each label gives the reference date. */
const POPULATION_SOURCES = {
  spain: {
    label: 'INE and BOE: Population of Spanish municipalities, 1 January 2026',
    url: 'https://www.boe.es/boe/dias/2026/12/03/pdfs/BOE-A-2026-25458.pdf',
  },
  krakow: {
    label: 'Statistical Office in Kraków: Population of Kraków, 30 June 2026',
    url: 'https://krakow.stat.gov.pl/en/zakladka2-ang/?pdf=1',
  },
  berlin: {
    label: 'Statistical Office for Berlin-Brandenburg: Population of Berlin, end of 2025',
    url: 'https://www.statistik-berlin-brandenburg.de/presse/2026/73-bevoelkerungsfortschreibung-2025-berlin',
  },
  paris: {
    label: 'INSEE: Population of Paris, 1 January 2025',
    url: 'https://www.insee.fr/fr/statistiques/9167359?geo=COM-75056',
  },
  amsterdam: {
    label: 'Government of the Netherlands, with CBS data: Population of Amsterdam, 1 January 2026',
    url: 'https://business.gov.nl/facts-and-figures/amsterdam/facts-and-figures-about-amsterdam/',
  },
  london: {
    label: 'Greater London Authority, with ONS data: Population of London, mid-2025',
    url: 'https://data.london.gov.uk/download/24rpx/6te/Housing%20in%20London%202026%20report.pdf',
  },
  newYork: {
    label: 'New York City Department of City Planning: Population of New York City, July 2025',
    url: 'https://s-media.nyc.gov/agencies/dcp/assets/files/pdf/data-tools/population/population-estimates/new-york-city-population-estimates-and-trends-march-2026.pdf',
  },
};

/**
 * Cities with a built-in population, so the comparison works offline.
 * Their translated names are in i18n/<lang>.json, under "cities".
 * The populations of Kraków and London are published as rounded figures.
 */
export const PRESET_CITIES = [
  {
    id: 'valencia',
    name: 'Valencia',
    population: 850520,
    source: POPULATION_SOURCES.spain,
  },
  {
    id: 'krakow',
    name: 'Kraków',
    population: 819500,
    source: POPULATION_SOURCES.krakow,
  },
  {
    id: 'madrid',
    name: 'Madrid',
    population: 3486621,
    source: POPULATION_SOURCES.spain,
  },
  {
    id: 'barcelona',
    name: 'Barcelona',
    population: 1729553,
    source: POPULATION_SOURCES.spain,
  },
  {
    id: 'berlin',
    name: 'Berlin',
    population: 3700577,
    source: POPULATION_SOURCES.berlin,
  },
  {
    id: 'paris',
    name: 'Paris',
    population: 2089752,
    source: POPULATION_SOURCES.paris,
  },
  {
    id: 'amsterdam',
    name: 'Amsterdam',
    population: 941927,
    source: POPULATION_SOURCES.amsterdam,
  },
  {
    id: 'london',
    name: 'London',
    population: 9120000,
    source: POPULATION_SOURCES.london,
  },
  {
    id: 'newYork',
    name: 'New York',
    population: 8584629,
    source: POPULATION_SOURCES.newYork,
  },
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
