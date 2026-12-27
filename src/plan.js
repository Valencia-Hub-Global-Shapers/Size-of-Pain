// plan.js - draws camps as plain SVG plans: a detailed plan with a scale
// bar, and small outlines that share one scale. Colours are in site.css,
// one class per kind of feature.

const SVG_NS = 'http://www.w3.org/2000/svg';
const DRAW_ORDER = [
  'boundary', 'railway', 'sector', 'fence', 'other', 'memorial',
  'barracks', 'crematoria', 'watchtower',
];
const OPEN_KINDS = ['railway', 'sector', 'fence']; // drawn as lines only
const PITCH = { w: 105, h: 68 }; // a football pitch, in metres
const BAR_LENGTHS = [500, 200, 100, 50];

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function boundaries(data) {
  return data.features.filter((f) => f.k === 'boundary');
}

/** The box around a camp's boundary, in metres, with y pointing down. */
function boundsOf(data) {
  const points = boundaries(data).flatMap((f) => f.pts);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => -y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** SVG path data in metres, north up. */
function pathData(features) {
  return features.map((f) => {
    const points = f.pts.map(([x, y]) => `${x.toFixed(1)} ${(-y).toFixed(1)}`);
    return `M${points.join('L')}${f.t === 'polygon' ? 'Z' : ''}`;
  }).join('');
}

/** The longest side in metres of any camp, to choose a shared scale. */
export function longestSide(datasets) {
  return Math.max(...datasets.flatMap((data) => {
    const { w, h } = boundsOf(data);
    return [w, h];
  }));
}

/** A camp's outline as an SVG of its own, at a scale in pixels per metre. */
export function createOutline(data, scale) {
  const { x, y, w, h } = boundsOf(data);
  const pad = 1 / scale; // room for the line
  const svg = svgEl('svg', {
    class: 'outline',
    'aria-hidden': 'true',
    viewBox: [x - pad, y - pad, w + 2 * pad, h + 2 * pad].join(' '),
    width: ((w + 2 * pad) * scale).toFixed(1),
    height: ((h + 2 * pad) * scale).toFixed(1),
  });
  svg.append(svgEl('path', { d: pathData(boundaries(data)) }));
  return svg;
}

/** A camp's outline in the middle of a square with sides of `side` metres. */
export function createTile(data, side) {
  const { x, y, w, h } = boundsOf(data);
  const svg = svgEl('svg', {
    class: 'outline',
    'aria-hidden': 'true',
    viewBox: [x - (side - w) / 2, y - (side - h) / 2, side, side].join(' '),
  });
  svg.append(svgEl('path', { d: pathData(boundaries(data)) }));
  return svg;
}

/**
 * Draws a camp with all its features into an SVG element, with a scale bar
 * and a football pitch below it. Returns the length of the bar in metres.
 */
export function drawPlan(svg, data) {
  const box = boundsOf(data);
  const span = Math.max(box.w, box.h);
  const pad = span * 0.01;
  const gap = span * 0.04;
  const bar = BAR_LENGTHS.find((length) => length <= box.w * 0.45) || 50;
  const width = Math.max(box.w, bar + gap + PITCH.w);
  const base = box.y + box.h + gap + PITCH.h;

  svg.setAttribute('viewBox', [
    box.x - pad, box.y - pad, width + 2 * pad, base - box.y + 2 * pad,
  ].join(' '));

  // Railways run on beyond the camp, so they are cut at its edges.
  const clip = svgEl('clipPath', { id: 'planClip' });
  clip.append(svgEl('rect', { x: box.x, y: box.y, width: box.w, height: box.h }));

  const paths = DRAW_ORDER.map((kind) => {
    const path = svgEl('path', {
      class: `kind-${kind}`,
      d: pathData(data.features.filter((f) => f.k === kind)),
    });
    if (kind === 'railway') path.setAttribute('clip-path', 'url(#planClip)');
    return path;
  });

  const tick = PITCH.h * 0.2;
  const scaleBar = svgEl('path', {
    class: 'plan-scale',
    d: `M${box.x} ${base - tick}V${base}H${box.x + bar}V${base - tick}`,
  });
  const pitch = svgEl('rect', {
    class: 'plan-pitch',
    x: box.x + bar + gap,
    y: base - PITCH.h,
    width: PITCH.w,
    height: PITCH.h,
  });
  svg.replaceChildren(clip, ...paths, scaleBar, pitch);
  return bar;
}

/** A small sample of how a kind of feature looks on the plan. */
export function createSwatch(kind) {
  const svg = svgEl('svg', {
    class: 'plan swatch', viewBox: '0 0 24 16', 'aria-hidden': 'true',
  });
  const d = OPEN_KINDS.includes(kind) ? 'M2 8H22' : 'M3 3H21V13H3Z';
  svg.append(svgEl('path', { class: `kind-${kind}`, d }));
  return svg;
}
