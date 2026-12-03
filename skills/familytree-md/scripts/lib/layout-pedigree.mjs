// Pedigree chart: the root on the left, parents in the next column, grandparents
// after that. Each generation doubles. Father is the upper slot, mother the lower.
// A line ends where the records end: the chart does not draw empty boxes for
// ancestors whose own child is unknown.

export const DIMS = { boxW: 58, boxH: 17, boxHPlaces: 21, colGap: 20, slotGap: 3 };

/** Walk the ancestors of a person into slots: { gen, idx, pid, adopted, role }. */
export function collectSlots(model, root, generations) {
  const slots = [];
  const walk = (pid, gen, idx, adopted, role) => {
    slots.push({ gen, idx, pid, adopted, role });
    if (gen >= generations) return;
    if (role === 'unknown') return;
    const par = model.parentsOf(pid);
    if (!par) return;
    const link = { father: par.father, mother: par.mother };
    walk(link.father, gen + 1, idx * 2, par.adopted, link.father ? 'person' : 'unknown');
    walk(link.mother, gen + 1, idx * 2 + 1, par.adopted, link.mother ? 'person' : 'unknown');
  };
  walk(root, 1, 0, false, 'person');
  return slots;
}

export function layoutPedigree(model, { root, generations = 5 }) {
  const BH = model.details === 'places' ? DIMS.boxHPlaces : DIMS.boxH;
  const { boxW: BW, colGap, slotGap } = DIMS;
  const slotH = BH + slotGap;
  const slots = collectSlots(model, root, generations);
  // Draw only as many columns as the records reach.
  const G = Math.max(2, ...slots.map((s) => s.gen));
  const cy = (gen, idx) => (idx + 0.5) * 2 ** (G - gen) * slotH;
  const colX = (gen) => (gen - 1) * (BW + colGap);
  const width = G * BW + (G - 1) * colGap;
  const height = 2 ** (G - 1) * slotH - slotGap;
  const byKey = new Map(slots.map((s) => [`${s.gen}:${s.idx}`, s]));

  const boxes = [];
  const edges = [];
  const labels = [];
  for (const s of slots) {
    const x = colX(s.gen);
    const y = cy(s.gen, s.idx) - BH / 2;
    // The branch is the grandparent line: the two sides, then four quarters.
    const branch = s.gen === 1 ? -1 : Math.floor((s.idx * 4) / 2 ** (s.gen - 1));
    const par = s.pid && s.role === 'person' ? model.parentsOf(s.pid) : null;
    const isAdopted = Boolean(par?.adopted);
    boxes.push({ x, y, w: BW, h: BH, pid: s.pid, role: s.role, gen: s.gen, idx: s.idx, branch, adopted: isAdopted, more: 0, marriage: 0 });
    const f = byKey.get(`${s.gen + 1}:${s.idx * 2}`);
    const m = byKey.get(`${s.gen + 1}:${s.idx * 2 + 1}`);
    if (f && m) {
      const xr = x + BW;
      const xm = xr + colGap / 2;
      const yc = cy(s.gen, s.idx);
      const yf = cy(s.gen + 1, s.idx * 2);
      const ym = cy(s.gen + 1, s.idx * 2 + 1);
      const xp = colX(s.gen + 1);
      const bf = Math.floor((f.idx * 4) / 2 ** (f.gen - 1));
      const bm = Math.floor((m.idx * 4) / 2 ** (m.gen - 1));
      edges.push({ pts: [[xr, yc], [xm, yc], [xm, yf], [xp, yf]], kind: 'child', adopted: isAdopted, level: s.gen, branch: bf });
      edges.push({ pts: [[xr, yc], [xm, yc], [xm, ym], [xp, ym]], kind: 'child', adopted: isAdopted, level: s.gen, branch: bm });
      const mar = par && model.marriage(par.fam);
      if (mar && mar.short) labels.push({ x: xm + 1.6, y: yc - 1.2, text: mar.short, cls: 'mlabel', anchor: 'start' });
    }
  }
  if (model.dir === 'rtl') {
    for (const b of boxes) b.x = width - b.x - b.w;
    for (const e of edges) for (const p of e.pts) p[0] = width - p[0];
    for (const l of labels) {
      l.x = width - l.x;
      l.anchor = 'end';
    }
  }
  return {
    kind: 'pedigree', width, height, boxes, edges, badges: [], labels,
    shown: boxes.filter((b) => b.role === 'person').length,
    legend: { adopted: boxes.some((b) => b.adopted), ref: false, families: false, more: false },
  };
}
