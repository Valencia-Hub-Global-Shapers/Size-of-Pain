// i18n.js - the languages of the site. Loads i18n/<lang>.json, fills in
// every element with a data-i18n attribute, and tells the page scripts to
// redraw their own text when the reader switches language.
//
// Same conventions as the Valencia Hub site: the codes are es, en, val
// (plus pl here), the choice travels in ?lang=, and the switch is a
// .lang-switch with one button[data-lang] per language.
//
//   data-i18n="section.key"             sets the text
//   data-i18n-html="section.key"        same, for text with links or markup
//   data-i18n-attr="title:section.key"  sets attributes (comma separated)

import { load, save } from './storage.js';

const SUPPORTED_LANGS = ['es', 'en', 'val', 'pl'];
const FALLBACK_LANG = 'en';

// Codes used by the browser: number formats, <html lang>, place names.
const LOCALES = { es: 'es-ES', en: 'en', val: 'ca-ES', pl: 'pl-PL' };
const HTML_LANGS = { val: 'ca-valencia' };
const GEOCODER_LANGS = { es: 'es', en: 'en', val: 'ca,es;q=0.8', pl: 'pl' };

const PAGE_LINK = /^[\w-]+\.html/; // links to other pages of the site

const requests = new Map();
const listeners = [];
let lang = FALLBACK_LANG;
let dict = {};
let campTexts = {};

async function loadJson(path) {
  const res = await fetch(new URL(`../i18n/${path}`, import.meta.url));
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

/** The interface texts and camp translations of a language. */
function loadLanguage(code) {
  if (!requests.has(code)) {
    // English camp texts are the originals in data/camps.json.
    const request = Promise.all([
      loadJson(`${code}.json`),
      code === 'en' ? {} : loadJson(`camps.${code}.json`),
    ]);
    requests.set(code, request);
    request.catch(() => requests.delete(code));
  }
  return requests.get(code);
}

function detectLang() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (SUPPORTED_LANGS.includes(fromUrl)) return fromUrl;
  const saved = load('lang', null);
  if (SUPPORTED_LANGS.includes(saved)) return saved;
  const browser = (navigator.language || '').toLowerCase().split('-')[0];
  if (browser === 'ca') return 'val';
  return SUPPORTED_LANGS.includes(browser) ? browser : FALLBACK_LANG;
}

export const getLang = () => lang;
export const geocoderLang = () => GEOCODER_LANGS[lang];

/** The text for a key, with {name} placeholders replaced from params. */
export function t(key, params = {}) {
  const text = key.split('.').reduce((node, part) => node?.[part], dict);
  if (typeof text !== 'string') {
    console.warn(`Missing text: ${key}`);
    return key;
  }
  return text.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
}

/** A number in the format of the current language. */
export function formatNumber(value, options = {}) {
  return value.toLocaleString(LOCALES[lang], { maximumFractionDigits: 3, ...options });
}

/** The town whose population a page compares with first. */
export const homeCity = () => (lang === 'pl' ? 'krakow' : 'valencia');

/** "de Paris" or "d'Amsterdam": Valencian elides before a vowel. */
export function ofPlace(name) {
  return lang === 'val' && /^h?[aeiouàèéíòóú]/i.test(name) ? `d'${name}` : `de ${name}`;
}

/** A camp from data/camps.json with its texts in the current language. */
export function translateCamp(camp) {
  const texts = campTexts[camp.id];
  if (!texts) return camp;
  const layers = { ...camp.layers };
  Object.entries(texts.layers || {}).forEach(([kind, text]) => {
    const note = layers[kind];
    layers[kind] = note && typeof note === 'object' ? { ...note, text } : text;
  });
  return { ...camp, ...texts, layers };
}

/** Adds the current language to a link to another page of the site. */
export function pageUrl(href) {
  const url = new URL(href, location.href);
  url.searchParams.set('lang', lang);
  return `${url.pathname.split('/').pop()}${url.search}${url.hash}`;
}

function applyTexts() {
  document.documentElement.lang = HTML_LANGS[lang] || lang;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-html]').forEach((node) => {
    node.innerHTML = t(node.dataset.i18nHtml);
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((node) => {
    node.dataset.i18nAttr.split(',').forEach((pair) => {
      const [name, key] = pair.split(':');
      node.setAttribute(name, t(key));
    });
  });
  document.querySelectorAll('a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    if (PAGE_LINK.test(href)) link.setAttribute('href', pageUrl(href));
  });
  document.querySelectorAll('input[name="lang"]').forEach((input) => {
    input.value = lang;
  });
  document.querySelectorAll('.lang-switch [data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });
}

let latest = 0;

async function setLanguage(code) {
  const request = ++latest;
  const [texts, camps] = await loadLanguage(code);
  if (request !== latest) return; // another language was chosen meanwhile
  lang = code;
  dict = texts;
  campTexts = camps;
  applyTexts();
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
  listeners.forEach((listener) => listener());
}

/** Calls the listener after every later change of language. */
export function onLanguageChange(listener) {
  listeners.push(listener);
}

/** Shows the page in the reader's language and turns on the switch. */
export async function initI18n() {
  document.querySelectorAll('.lang-switch').forEach((node) => {
    node.addEventListener('click', (event) => {
      const button = event.target.closest('[data-lang]');
      if (!button) return;
      setLanguage(button.dataset.lang)
        .then(() => save('lang', button.dataset.lang))
        .catch((err) => console.error(err));
    });
  });
  try {
    await setLanguage(detectLang());
  } catch (err) {
    console.error(err);
    await setLanguage(FALLBACK_LANG);
  }
}
