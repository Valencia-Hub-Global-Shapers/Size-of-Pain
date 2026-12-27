// dom.js - small helpers for building page elements.

export const $ = (id) => document.getElementById(id);

export function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  return node;
}

export function sourceLink(src) {
  return el('a', { href: src.url, target: '_blank', rel: 'noopener' }, src.label);
}

/** Fills a list with one link per source. */
export function listSources(list, sources) {
  list.replaceChildren(...sources.map((src) => {
    const item = el('li');
    item.append(sourceLink(src));
    return item;
  }));
}

/** Writes "Sources: a; b." into a node. */
export function setSources(node, label, sources) {
  node.textContent = `${label} `;
  sources.forEach((src, i) => {
    if (i) node.append('; ');
    node.append(sourceLink(src));
  });
  node.append('.');
}
