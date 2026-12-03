// Descendant chart, left to right: each generation is a column, partners stack
// under each other, and the children of a marriage sit in the next column.
// Wide families need far less paper this way, because the tree grows down the
// page, not across it. The renderer tries both directions and keeps the larger one.

import { buildTree, DIMS as TOP } from './layout-descendant.mjs';

export function layoutDescendantH(model, { root, generations = 6 }) {
  const BH = model.details === 'places' ? TOP.boxHPlaces : TOP.boxH;
  const BW = TOP.boxW;
  const SPV = 5; // vertical gap between a person and a partner
  const GAP = 3.6; // vertical gap between siblings
  const CG = 24; // gap between generation columns
  const tree = buildTree(model, root, generations);

  const measure = (node) => {
    node.unitH = node.units.length * BH + (node.units.length - 1) * SPV;
    for (const g of node.groups) {
      for (const k of g.kids) measure(k);
      g.h = g.kids.reduce((s, k) => s + k.h, 0) + Math.max(0, g.kids.length - 1) * GAP;
    }
    const live = node.groups.filter((g) => g.kids.length);
    node.groupsH = live.reduce((s, g) => s + g.h, 0) + Math.max(0, live.length - 1) * GAP;
    node.h = Math.max(node.unitH, node.groupsH);
  };

  const boxes = [];
  const edges = [];
  const badges = [];
  const labels = [];
  const link = (pts, kind, adopted, branch, level) => edges.push({ pts, kind, adopted: Boolean(adopted), level, branch });

  /** Place a node in the strip [y0, y0 + node.h] at column x. Returns the person's box. */
  function place(node, x, y0, gen) {
    const uy = y0 + (node.h - node.unitH) / 2;
    const unitBoxes = node.units.map((u, i) => {
      const b = { x, y: uy + i * (BH + SPV), w: BW, h: BH, pid: u.pid, role: u.role, gen, branch: node.branch, adopted: i === 0 ? node.adopted : false, more: i === 0 ? node.more : 0, moreAt: 'right', marriage: 0 };
      boxes.push(b);
      return b;
    });
    const midY = (b) => b.y + BH / 2;
    const drops = new Map();
    if (node.units.length === 2) {
      const [a, b] = unitBoxes;
      const cx = x + BW / 2;
      link([[cx, a.y + BH], [cx, b.y]], 'marriage', false, node.branch, node.level);
      const dy = a.y + BH + SPV / 2;
      drops.set(1, { x: cx, y: dy });
      const m = model.marriage(node.units[1].fam);
      if (m.short) labels.push({ x: x + BW + 1.4, y: dy - 1, text: m.short, cls: 'mlabel', anchor: 'start' });
    } else if (node.units.length > 2) {
      const first = unitBoxes[0];
      const last = unitBoxes[unitBoxes.length - 1];
      link([[x, midY(first)], [x - 3.2, midY(first)], [x - 3.2, midY(last)], [x, midY(last)]], 'marriage', false, node.branch, node.level);
      for (let i = 1; i < unitBoxes.length; i++) {
        link([[x, midY(unitBoxes[i])], [x - 3.2, midY(unitBoxes[i])]], 'marriage', false, node.branch, node.level);
        drops.set(i, { x: x + BW + 2.4, y: midY(unitBoxes[i]) });
        unitBoxes[i].marriage = i;
        badges.push({ x: x + BW, y: midY(unitBoxes[i]), n: i, branch: node.branch });
      }
    }
    const kx = x + BW + CG;
    const busX = x + BW + CG * 0.55;
    let gy = y0 + (node.h - node.groupsH) / 2;
    for (const g of node.groups.filter((q) => q.kids.length)) {
      const { x: dx, y: dy } = drops.get(g.unitIndex);
      let ky = gy;
      for (const k of g.kids) {
        const pb = place(k, kx, ky, gen + 1);
        link([[dx, dy], [busX, dy], [busX, midY(pb)], [kx, midY(pb)]], 'child', k.adopted, k.branch, node.level + 1);
        ky += k.h + GAP;
      }
      gy += g.h + GAP;
    }
    return unitBoxes[0];
  }

  measure(tree);
  place(tree, 0, 0, 1);
  const width = Math.max(...boxes.map((b) => b.x + b.w)) + (boxes.some((b) => b.more) ? 8 : 0);
  const minX = Math.min(0, ...boxes.map((b) => b.x), ...edges.flatMap((e) => e.pts.map((p) => p[0])));
  const height = tree.h;
  if (minX < 0) {
    for (const b of boxes) b.x -= minX;
    for (const e of edges) for (const p of e.pts) p[0] -= minX;
    for (const b of badges) b.x -= minX;
    for (const l of labels) l.x -= minX;
  }
  const W = width - Math.min(0, minX);
  if (model.dir === 'rtl') {
    for (const b of boxes) b.x = W - b.x - b.w;
    for (const e of edges) for (const p of e.pts) p[0] = W - p[0];
    for (const b of badges) b.x = W - b.x;
    for (const l of labels) {
      l.x = W - l.x;
      l.anchor = 'end';
    }
    for (const b of boxes) if (b.moreAt) b.moreAt = 'left';
  }
  const people = new Set(boxes.filter((b) => b.pid && b.role !== 'ref').map((b) => b.pid));
  return {
    kind: 'descendant', width: W, height, boxes, edges, badges, labels, shown: people.size,
    legend: { adopted: boxes.some((b) => b.adopted), ref: boxes.some((b) => b.role === 'ref'), families: badges.length > 0, more: boxes.some((b) => b.more) },
  };
}
