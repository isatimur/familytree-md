// Descendant chart: the root person at the top, children below, each marriage
// in its own group. Deterministic: the same input always gives the same boxes.
//
// Rules the layout keeps (test/layout.test.mjs checks them up to 150 people):
//   - no two boxes overlap;
//   - every generation sits on its own row, except lists of three or more
//     childless children, which stack in one column to save width;
//   - a person with several marriages shows each partner with a number, and each
//     group of children hangs from its own number;
//   - a person who shows twice (cousins who marry) shows once in full and later as a dashed box.

export const DIMS = { boxW: 46, boxH: 16, boxHPlaces: 20, spouseGap: 8, siblingGap: 5, rowGap: 28, stackIndent: 8, stackGap: 3.5 };

/**
 * The tree both descendant layouts share. A node is one person with their partners
 * (units) and, for each marriage, the children (groups). Nobody is built twice.
 */
export function buildTree(model, root, generations) {
  const placed = new Set();
  const spousePlaced = new Set();
  const famDone = new Set();
  let branchCounter = 0;

  /** Build the tree of nodes: a node is one person, their partners and the children of each marriage. */
  function build(pid, level, branch, adopted) {
    const node = { pid, level, branch, adopted, units: [{ pid, role: 'person' }], groups: [], more: 0 };
    placed.add(pid);
    for (const fam of model.famsOf.get(pid) || []) {
      if (famDone.has(fam.id)) continue;
      const sp = model.partnerOf(fam, pid);
      if (sp === null && !fam.kids.length) continue;
      famDone.add(fam.id);
      let unit;
      if (sp === null) unit = { pid: null, role: 'unknown' };
      else if (placed.has(sp) || spousePlaced.has(sp)) unit = { pid: sp, role: 'ref' };
      else {
        unit = { pid: sp, role: 'spouse' };
        spousePlaced.add(sp);
      }
      unit.fam = fam;
      node.units.push(unit);
      const group = { fam, unitIndex: node.units.length - 1, kids: [] };
      const kids = model.childrenOf(fam);
      if (level + 1 >= generations) node.more += kids.length;
      else {
        for (const k of kids) {
          const b = level === 0 ? branchCounter++ : branch;
          const shownAsPartner = spousePlaced.has(k.id) && !(model.famsOf.get(k.id) || []).some((f) => !famDone.has(f.id));
          if (placed.has(k.id) || shownAsPartner) group.kids.push({ pid: k.id, level: level + 1, branch: b, adopted: k.adopted, units: [{ pid: k.id, role: 'ref' }], groups: [], more: 0 });
          else group.kids.push(build(k.id, level + 1, b, k.adopted));
        }
      }
      node.groups.push(group);
    }
    return node;
  }
  return build(root, 0, -1, false);
}

export function layoutDescendant(model, { root, generations = 6 }) {
  const BH = model.details === 'places' ? DIMS.boxHPlaces : DIMS.boxH;
  const { boxW: BW, spouseGap: SPG, siblingGap: HG, rowGap: VG, stackIndent: INDENT, stackGap: RG } = DIMS;
  const isLeaf = (n) => !n.more && n.units.length <= 2 && n.groups.every((g) => !g.kids.length);

  function measure(node) {
    node.unitW = node.units.length * BW + (node.units.length - 1) * SPG;
    for (const g of node.groups) {
      for (const k of g.kids) measure(k);
      g.stacked = g.kids.length >= 3 && g.kids.every(isLeaf);
      g.kidsW = g.kids.reduce((s, k) => s + k.w, 0) + Math.max(0, g.kids.length - 1) * HG;
      g.w = g.stacked ? INDENT + Math.max(...g.kids.map((k) => k.unitW)) : g.kidsW;
    }
    const live = node.groups.filter((g) => g.kids.length);
    node.groupsW = live.reduce((s, g) => s + g.w, 0) + Math.max(0, live.length - 1) * HG;
    node.w = Math.max(node.unitW, node.groupsW);
  }

  const boxes = [];
  const edges = [];
  const badges = [];
  const labels = [];

  /** Place a node in the strip [x0, x0 + node.w] with its person row at y. Returns the person's box. */
  function place(node, x0, y, gen) {
    const ux = x0 + (node.w - node.unitW) / 2;
    const multi = node.units.length > 2;
    const unitBoxes = node.units.map((u, i) => {
      const b = { x: ux + i * (BW + SPG), y, w: BW, h: BH, pid: u.pid, role: u.role, gen, branch: node.branch, adopted: i === 0 ? node.adopted : false, more: i === 0 ? node.more : 0, marriage: 0 };
      boxes.push(b);
      return b;
    });
    const cx = (b) => b.x + b.w / 2;
    const midY = y + BH / 2;
    const drops = new Map();

    const link = (pts, kind, adopted, branch) => edges.push({ pts, kind, adopted: Boolean(adopted), level: node.level, branch });
    if (node.units.length === 2) {
      const [a, b] = unitBoxes;
      link([[a.x + a.w, midY], [b.x, midY]], 'marriage', false, node.branch);
      const mx = (a.x + a.w + b.x) / 2;
      drops.set(1, { x: mx, y: midY });
      const m = model.marriage(node.units[1].fam);
      if (m.short) labels.push({ x: mx, y: midY - 1.4, text: m.short, cls: 'mlabel', anchor: 'middle' });
    } else if (multi) {
      const railY = y + BH + 6;
      const first = unitBoxes[0];
      const last = unitBoxes[unitBoxes.length - 1];
      link([[cx(first), y + BH], [cx(first), railY], [cx(last), railY]], 'marriage', false, node.branch);
      for (let i = 1; i < unitBoxes.length; i++) {
        link([[cx(unitBoxes[i]), y + BH], [cx(unitBoxes[i]), railY]], 'marriage', false, node.branch);
        drops.set(i, { x: cx(unitBoxes[i]), y: railY + 2.4 });
        unitBoxes[i].marriage = i;
        badges.push({ x: cx(unitBoxes[i]), y: railY, n: i, branch: node.branch });
      }
    }

    const rowBelow = y + BH + VG;
    const busY = y + BH + (multi ? 17 : 14);
    const live = node.groups.filter((g) => g.kids.length);
    let gx = x0 + (node.w - node.groupsW) / 2;
    const down = (pts, kind, adopted, branch) => edges.push({ pts, kind, adopted: Boolean(adopted), level: node.level + 1, branch });
    for (const g of live) {
      const { x: dx, y: dy } = drops.get(g.unitIndex);
      if (g.stacked) {
        const spineX = gx + RG;
        let ky = rowBelow;
        for (const k of g.kids) {
          place(k, gx + INDENT, ky, gen + 1);
          down([[dx, dy], [dx, busY], [spineX, busY], [spineX, ky + BH / 2], [gx + INDENT, ky + BH / 2]], 'child', k.adopted, k.branch);
          ky += BH + RG;
        }
      } else {
        let kx = gx + (g.w - g.kidsW) / 2;
        for (const k of g.kids) {
          const pb = place(k, kx, rowBelow, gen + 1);
          down([[dx, dy], [dx, busY], [cx(pb), busY], [cx(pb), rowBelow]], 'child', k.adopted, k.branch);
          kx += k.w + HG;
        }
      }
      gx += g.w + HG;
    }
    return unitBoxes[0];
  }

  const tree = buildTree(model, root, generations);
  measure(tree);
  place(tree, 0, 0, 1);

  const width = tree.w;
  const height = Math.max(...boxes.map((b) => b.y + b.h)) + (boxes.some((b) => b.more) ? 4 : 0);
  if (model.dir === 'rtl') {
    for (const b of boxes) b.x = width - b.x - b.w;
    for (const e of edges) for (const p of e.pts) p[0] = width - p[0];
    for (const b of badges) b.x = width - b.x;
    for (const l of labels) l.x = width - l.x;
  }
  const people = new Set(boxes.filter((b) => b.pid && b.role !== 'ref').map((b) => b.pid));
  return {
    kind: 'descendant', width, height, boxes, edges, badges, labels,
    shown: people.size,
    legend: { adopted: boxes.some((b) => b.adopted), ref: boxes.some((b) => b.role === 'ref'), families: badges.length > 0, more: boxes.some((b) => b.more) },
  };
}
