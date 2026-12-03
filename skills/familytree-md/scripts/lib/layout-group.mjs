// Family group sheet: the two partners, their marriage, and a table of the
// children. One family per sheet. Every cell is cut to its width, so the sheet
// never spills out of its page.

import { fitText, textDir } from './text.mjs';

export const W = 200;
const COLS = [8, 54, 46, 46, 46]; // number, name, born, died, notes
const BLOCK_W = 97;

export function layoutGroup(model, { family, k = 1 }) {
  const L = model.labels;
  const rects = [];
  const lines = [];
  const texts = [];
  let minFs = Infinity;
  const text = (x, y, str, cls, fs, anchor = 'start') => {
    if (!str) return;
    minFs = Math.min(minFs, fs);
    texts.push({ x, y, text: str, cls, fs, anchor, dir: textDir(str) });
  };
  const name = (id) => model.view(id).name;

  // Partner blocks.
  const [first, second] = model.roles(family);
  const partnerIds = [first, second].filter(Boolean);
  const roleLabel = (id, i) => (model.people.get(id)?.sex === 'M' ? L.father : model.people.get(id)?.sex === 'F' ? L.mother : `${L.partner} ${i + 1}`);

  const blockRows = (id) => {
    const v = model.view(id);
    const rows = [];
    if (v.hidden) rows.push([L.birth, L.living, 1]);
    else {
      const born = [v.born, v.bornPlace].filter(Boolean).join(' · ');
      const died = [v.died, v.diedPlace].filter(Boolean).join(' · ');
      if (born) rows.push([L.birth, born, 1]);
      if (died) rows.push([L.death, died, 1]);
      else if (v.living && !born) rows.push([L.death, L.living, 1]);
    }
    const par = model.parentsOf(id);
    if (par) {
      const names = [par.father, par.mother].filter(Boolean).map(name).join(' & ');
      rows.push([L.parents, par.adopted ? `${names} (${L.adopted})` : names, 2]);
    }
    const others = (model.famsOf.get(id) || []).filter((f) => f.id !== family.id);
    if (others.length) {
      const list = others
        .map((f) => {
          const sp = model.partnerOf(f, id);
          const m = model.marriage(f);
          return `${sp ? name(sp) : L.partnerUnknown}${m.short ? ` (${L.married} ${m.short})` : ''}`;
        })
        .join('; ');
      rows.push([L.otherPartners, list, 2]);
    }
    if (v.note) rows.push([L.notes, v.note, 2]);
    return { v, rows };
  };

  const blocks = partnerIds.map((id) => ({ id, ...blockRows(id) }));
  const ROW = 6.6;
  const rowH = (lines2) => ROW + (lines2 - 1) * 3.6;
  const blockBodyH = (b) => b.rows.reduce((s, r) => s + rowH(r[2]), 0);
  const bodyH = Math.max(0, ...blocks.map(blockBodyH));
  const HEAD = 7;
  const NAME_H = 12;
  const blockH = HEAD + NAME_H + bodyH + 3;
  blocks.forEach((b, i) => {
    const x0 = blocks.length === 1 ? 0 : i * (BLOCK_W + (W - 2 * BLOCK_W));
    const w = blocks.length === 1 ? W : BLOCK_W;
    rects.push({ x: x0, y: 0, w, h: HEAD, cls: 'g-head' });
    rects.push({ x: x0, y: HEAD, w, h: blockH - HEAD, cls: 'g-panel' });
    text(x0 + 3, HEAD / 2 + 1.1, roleLabel(b.id, i).toUpperCase(), 'g-role', 3);
    const nm = fitText(b.v.name, { maxW: w - 6, fs: 5.6, minFs: 4, maxLines: 1, k });
    text(x0 + 3, HEAD + 8.2, nm.lines[0], 'g-name', nm.fs);
    let y = HEAD + NAME_H;
    for (const [label, value, n] of b.rows) {
      const h = rowH(n);
      lines.push({ x1: x0 + 3, y1: y, x2: x0 + w - 3, y2: y, cls: 'g-hair' });
      const lb = fitText(label, { maxW: 30, fs: 2.8, minFs: 2.2, maxLines: 1, k: k * 1.25 });
      text(x0 + 3, y + 4.4, lb.lines[0], 'g-label', lb.fs);
      const v = fitText(value, { maxW: w - 40, fs: 3.3, minFs: 2.7, maxLines: n, k });
      v.lines.forEach((ln, li) => text(x0 + 36, y + 4.4 + li * 3.6, ln, 'g-value', v.fs));
      y += h;
    }
  });

  // Marriage strip.
  let y = blockH + 3;
  const m = model.marriage(family);
  const bits = [];
  if (m.date || m.place) bits.push(`${L.marriage}: ${[m.date, m.place].filter(Boolean).join(' · ')}`);
  if (m.divorced) bits.push(`${L.divorced}${m.divorcedDate ? ` ${m.divorcedDate}` : ''}`);
  if (family.note) bits.push(family.note);
  if (bits.length) {
    rects.push({ x: 0, y, w: W, h: 9, cls: 'g-strip' });
    const f = fitText(bits.join('   |   '), { maxW: W - 8, fs: 3.6, minFs: 2.9, maxLines: 1, k });
    text(W / 2, y + 5.9, f.lines[0], 'g-strip-text', f.fs, 'middle');
    y += 9 + 4;
  }

  // Children table.
  const kids = model.childrenOf(family);
  text(0, y + 4, `${L.children} (${kids.length})`.toUpperCase(), 'g-role-dark', 3.1);
  y += 6;
  const tableTop = y;
  const head = ['#', L.name, L.birth, L.death, L.notes];
  let x = 0;
  const colX = COLS.map((w) => {
    const c = x;
    x += w;
    return c;
  });
  rects.push({ x: 0, y, w: W, h: 7, cls: 'g-th' });
  head.forEach((h, i) => text(colX[i] + (i === 0 ? COLS[0] / 2 : 2.5), y + 4.7, h, 'g-thtext', 2.9, i === 0 ? 'middle' : 'start'));
  y += 7;
  const RH = 11;
  kids.forEach((c, n) => {
    const v = model.view(c.id);
    if (n % 2 === 1) rects.push({ x: 0, y, w: W, h: RH, cls: 'g-zebra' });
    lines.push({ x1: 0, y1: y + RH, x2: W, y2: y + RH, cls: 'g-hair' });
    text(colX[0] + COLS[0] / 2, y + 6.6, String(n + 1), 'g-num', 3.4, 'middle');
    const nm = fitText(v.name, { maxW: COLS[1] - 4, fs: 3.9, minFs: 3, maxLines: 1, k });
    text(colX[1] + 2.5, y + 5, nm.lines[0], 'g-cname', nm.fs);
    const sexMark = v.sex === 'M' ? '♂' : v.sex === 'F' ? '♀' : '';
    if (sexMark) text(colX[1] + 2.5, y + 8.6, sexMark, 'g-sex', 2.9);
    const cell = (col, date, place) => {
      const d = fitText(date, { maxW: COLS[col] - 4, fs: 3.3, minFs: 2.7, maxLines: 1, k });
      text(colX[col] + 2.5, y + 4.9, d.lines[0], 'g-cell', d.fs);
      const p = fitText(place, { maxW: COLS[col] - 4, fs: 2.8, minFs: 2.4, maxLines: 1, k });
      text(colX[col] + 2.5, y + 8.5, p.lines[0], 'g-cell-sub', p.fs);
    };
    if (v.hidden) cell(2, L.living, '');
    else {
      cell(2, v.born, v.bornPlace);
      cell(3, v.died, v.diedPlace);
    }
    const notes = [];
    if (c.adopted) notes.push(L.adopted);
    for (const f of model.famsOf.get(c.id) || []) {
      const sp = model.partnerOf(f, c.id);
      if (sp) notes.push(`${L.married} ${name(sp)}`);
    }
    if (v.note) notes.push(v.note);
    const nt = fitText(notes.join(' · '), { maxW: COLS[4] - 4, fs: 2.9, minFs: 2.4, maxLines: 2, k });
    nt.lines.forEach((ln, li) => text(colX[4] + 2.5, y + 4.9 + li * 3.4, ln, 'g-cell', nt.fs));
    y += RH;
  });
  if (!kids.length) {
    text(W / 2, y + 7, L.unknown, 'g-cell-sub', 3.2, 'middle');
    y += 11;
  }
  lines.push({ x1: 0, y1: y, x2: W, y2: y, cls: 'g-rule' });
  rects.unshift({ x: 0, y: tableTop, w: W, h: y - tableTop, cls: 'g-body' });

  const height = y + 1;
  if (model.dir === 'rtl') {
    for (const r of rects) r.x = W - r.x - r.w;
    for (const l of lines) [l.x1, l.x2] = [W - l.x1, W - l.x2];
    for (const t of texts) {
      t.x = W - t.x;
      t.anchor = t.anchor === 'start' ? 'end' : t.anchor === 'end' ? 'start' : t.anchor;
    }
  }
  return {
    kind: 'group', width: W, height, rects, lines, texts, boxes: [], edges: [], badges: [], labels: [],
    minFs, shown: new Set([...family.partners, ...family.kids]).size,
    legend: { adopted: false, ref: false, families: false, more: false },
  };
}
