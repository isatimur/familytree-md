// Render a family document to one self-contained HTML file: a single SVG sheet
// sized to the paper, with an @page rule so it prints on exactly one page.
// All user text is escaped in text.mjs (esc) before it reaches the markup.

import { esc, fitText, langDir } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { buildModel } from './model.mjs';
import { layoutDescendant } from './layout-descendant.mjs';
import { layoutDescendantH } from './layout-descendant-h.mjs';
import { layoutPedigree } from './layout-pedigree.mjs';
import { layoutFan } from './layout-fan.mjs';
import { layoutGroup } from './layout-group.mjs';
import { drawTree, drawFan, drawGroup, f2, textEl } from './draw.mjs';
import { WEB_CSS, WEB_UI, WEB_SCRIPT } from './web.mjs';

export const DEFAULT_GENERATIONS = { descendant: 6, pedigree: 5, fan: 5, group: 2 };
// The most a chart grows to fill a page, as a multiple of the page's unit (min side / 210 mm).
const MAX_ZOOM = 2.3;
const PT = 72 / 25.4;

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#e6e5e1;min-height:100vh;display:flex;flex-direction:column;align-items:center;gap:36px;padding:32px 16px}
.sheet{width:min(100%,var(--w));flex:none;box-shadow:0 1px 2px rgba(0,0,0,.1),0 18px 50px rgba(0,0,0,.18)}
.sheet svg{display:block;width:100%;height:auto}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:36px;width:min(100%,1500px);align-items:start}
.grid .sheet{width:100%}
.preview figcaption{font:500 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c;margin-top:12px;text-align:center}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  body{display:block;background:none;padding:0;min-height:0}
  .sheet{width:var(--w);height:var(--h);box-shadow:none}
  .sheet svg{width:var(--w);height:var(--h)}
}`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** Decide what to draw: layout, root, generations. Throws a plain error when it cannot. */
export function plan(doc, opts = {}) {
  const model = buildModel(doc, opts);
  const layout = opts.layout || doc.layout || 'descendant';
  const generations = opts.generations ?? doc.generations ?? DEFAULT_GENERATIONS[layout];
  let root = opts.root || doc.root;
  let family = null;
  if (layout === 'group') {
    family = model.pickFamily();
    if (!family) throw new Error('the group layout needs at least one family in "families"');
    root = root || family.partners[0];
  } else root = root || model.guessRoot(layout, generations);
  return { model, layout, generations, root, family };
}

/** The layouts worth trying. A descendant chart tries both directions and keeps the one that prints larger. */
function runLayouts(p, theme) {
  const { model, layout, generations, root, family } = p;
  if (layout === 'descendant') return [layoutDescendant(model, { root, generations }), layoutDescendantH(model, { root, generations })];
  if (layout === 'pedigree') return [layoutPedigree(model, { root, generations })];
  if (layout === 'fan') return [layoutFan(model, { root, generations })];
  return [layoutGroup(model, { family, k: theme.widthK })];
}

/** Default heading for the chart, from the labels of the document's language. */
function defaultSubtitle(p) {
  const { model, layout, generations, root } = p;
  const L = model.labels;
  const who = model.view(root).name;
  if (layout === 'group') return '';
  const kind = layout === 'descendant' ? L.descendant : layout === 'pedigree' ? L.ancestor : L.fan;
  return `${kind} ${who} · ${generations} ${L.generations}`;
}

/** Build the SVG for one sheet. Returns { svg, info }. */
function sheet(doc, opts, uid) {
  const theme = pickTheme(opts.theme || doc.theme || DEFAULT_THEME);
  const paper = pickPaper(opts.paper || doc.paper || DEFAULT_PAPER);
  const p = plan(doc, opts);
  const { model } = p;
  const cands = runLayouts(p, theme);
  const lay0 = cands[0];

  const L = model.labels;
  const title = doc.title;
  const subtitle = doc.subtitle ?? defaultSubtitle(p);
  const legendBits = [];
  if (lay0.legend.adopted) legendBits.push(L.legendAdopted);
  if (lay0.legend.ref) legendBits.push(L.legendDup);
  if (lay0.legend.families) legendBits.push(L.legendFamilies);
  if (model.hide) legendBits.push(L.legendPrivacy);
  const legend = legendBits.join('   ·   ');
  const footer = doc.footer || '';

  const want = opts.orientation || doc.orientation || 'auto';
  const orientations = want !== 'auto' ? [want] : lay0.kind === 'group' ? ['portrait'] : ['portrait', 'landscape'];
  let best = null;
  for (const [o, lay] of cands.flatMap((c) => orientations.map((or) => [or, c]))) {
    const W = o === 'portrait' ? paper.w : paper.h;
    const H = o === 'portrait' ? paper.h : paper.w;
    const k = Math.min(W, H) / 210;
    const inset = theme.inset * k;
    const maxW = W - 2 * inset - 4 * k;
    const align = theme.titleAlign;
    const tfit = fitText(title, { maxW, fs: theme.titleSize * k, minFs: theme.titleSize * k * 0.5, maxLines: 2, k: theme.titleK });
    const tLh = tfit.fs * 1.12;
    const subFs = theme.subSize * k;
    const headH = tfit.lines.length * tLh + (subtitle ? subFs * 1.9 : 0) + theme.headGap * k;
    const footH = (legend || footer ? 12 * k : 4 * k) + theme.footGap * k;
    const area = { x: inset, y: inset + headH, w: W - 2 * inset, h: H - 2 * inset - headH - footH };
    const s = Math.min(area.w / lay.width, area.h / lay.height, MAX_ZOOM * k);
    const cand = { o, lay, W, H, k, inset, tfit, tLh, subFs, headH, footH, area, s, align };
    if (!best || s > best.s * 1.0001) best = cand;
  }
  const { lay, W, H, k, inset, tfit, tLh, subFs, area, s, align } = best;

  let minFs = lay.minFs ?? Infinity;
  const track = (fs) => {
    if (fs < minFs) minFs = fs;
  };
  let body;
  let defs = '';
  if (lay.kind === 'fan') {
    const fan = drawFan(lay, model, theme, track, uid);
    body = fan.svg;
    defs = fan.defs;
  } else if (lay.kind === 'group') body = drawGroup(lay, theme, track);
  else body = drawTree(lay, model, theme, track);
  const tx = area.x + (area.w - lay.width * s) / 2;
  const ty = lay.kind === 'group' ? area.y + 2 * k : area.y + (area.h - lay.height * s) / 2;
  const rtl = model.dir === 'rtl';
  const anchor = align === 'middle' ? 'middle' : rtl ? 'end' : 'start';
  const ax = align === 'middle' ? W / 2 : rtl ? W - inset - 2 * k : inset + 2 * k;

  const head = [];
  let y = inset + theme.headTop * k;
  tfit.lines.forEach((ln) => {
    y += tLh;
    head.push(textEl(ax, y - tfit.fs * 0.2, ln, 't-title', tfit.fs, anchor));
  });
  if (subtitle) {
    y += subFs * 0.55;
    head.push(textEl(ax, y + subFs, subtitle, 't-sub', subFs, anchor));
  }
  const foot = [];
  const fy = H - inset - theme.footBase * k;
  if (legend) foot.push(textEl(ax, fy - (footer ? 4.6 * k : 0), legend, 't-legend', 2.9 * k, anchor));
  if (footer) foot.push(textEl(ax, fy, footer, 't-foot', 3.3 * k, anchor));
  const ctx = { W, H, k, inset, rtl, align, headEnd: area.y };
  const minPt = Math.round(minFs * s * PT * 10) / 10;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="ft theme-${theme.id} layout-${lay.kind}" viewBox="0 0 ${f2(W)} ${f2(H)}" width="${f2(W)}mm" height="${f2(H)}mm" role="img" aria-labelledby="${uid}-t" data-min-pt="${minPt}" data-scale="${f2(s)}" data-shown="${lay.shown}" data-layout="${lay.kind}" data-orientation="${best.o}">
<title id="${uid}-t">${esc(title)}</title>
<defs>${theme.defs ? theme.defs(ctx) : ''}${defs}</defs>
<rect class="paper" width="${f2(W)}" height="${f2(H)}"/>
${theme.frame(ctx)}
<g class="head">${head.join('')}</g>
<g class="chart" transform="translate(${f2(tx)} ${f2(ty)}) scale(${f2(s)})">
${body}
</g>
<g class="foot">${foot.join('')}</g>
</svg>`;
  return { svg, theme, paper: { ...paper, W, H }, info: { shown: lay.shown, total: doc.people.length, minPt, scale: s, orientation: best.o, layout: lay.kind, width: W, height: H, root: p.root } };
}

function page({ doc, themes, paper, body, webfonts, web, lang }) {
  const dir = langDir(lang);
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${dir}"${web ? ' class="web"' : ''} data-mode="${web ? 'web' : 'print'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${f2(paper.W)}mm ${f2(paper.H)}mm;margin:0}
:root{--w:${f2(paper.W)}mm;--h:${f2(paper.H)}mm}
${BASE_CSS}
${web ? WEB_CSS : ''}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
${web ? `<script>${WEB_SCRIPT}</script>` : ''}
</body>
</html>
`;
}

/** Render one print-ready chart. Options override the document. Returns { html, info }. */
export function renderChart(doc, opts = {}) {
  const { svg, theme, paper, info } = sheet(doc, opts, 'ft0');
  const lang = opts.lang || doc.lang || 'en';
  const web = Boolean(opts.web);
  const body = web ? `<div class="vp" id="vp"><div class="stage" id="stage">${svg}</div></div>\n${WEB_UI}` : `<main class="sheet">${svg}</main>`;
  return { html: page({ doc, themes: [theme], paper, body, webfonts: opts.webfonts !== false, web, lang }), info };
}

/** Render the same chart in several themes, for the user to choose. */
export function renderPreview(doc, opts = {}) {
  const themes = opts.themes || THEME_IDS;
  const list = themes.map((id, i) => ({ id, ...sheet(doc, { ...opts, theme: id }, `ft${i}`) }));
  const body = `<div class="grid">\n${list
    .map((s) => `<figure class="preview"><div class="sheet">${s.svg}</div><figcaption>${esc(s.theme.id)} <span>· ${esc(s.theme.label)}</span></figcaption></figure>`)
    .join('\n')}\n</div>`;
  const lang = opts.lang || doc.lang || 'en';
  const html = page({ doc, themes: list.map((s) => s.theme), paper: list[0].paper, body, webfonts: opts.webfonts !== false, web: false, lang });
  return { html, info: list.map((s) => ({ theme: s.theme.id, ...s.info })) };
}
