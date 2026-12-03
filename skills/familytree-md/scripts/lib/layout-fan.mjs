// Fan chart: the root in a disc at the centre, one ring per generation, each
// ring cut into 2^(generation-1) sectors. Angles run clockwise from 12 o'clock,
// in degrees. The father's line fills the left half, the mother's the right.

import { collectSlots } from './layout-pedigree.mjs';

export const CENTER_R = 27;
const THICKNESS = [0, 0, 35, 37, 39, 43, 47, 51]; // by generation (index = generation)

export const polar = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
};

/** Ring radii for a generation: [inner, outer]. */
export function ringRadii(gen) {
  let r = CENTER_R;
  for (let g = 2; g < gen; g++) r += THICKNESS[g];
  return [r, r + THICKNESS[gen]];
}

export function layoutFan(model, { root, generations = 5 }) {
  const slots = collectSlots(model, root, generations);
  // Draw only as many rings as the records reach.
  const G = Math.max(2, ...slots.map((s) => s.gen));
  const outer = ringRadii(G)[1];
  const size = outer * 2;
  const cx = outer;
  const cy = outer;
  const sectors = [];
  for (const s of slots) {
    if (s.gen === 1) continue;
    const span = 360 / 2 ** (s.gen - 1);
    const a0 = -180 + s.idx * span;
    const [r0, r1] = ringRadii(s.gen);
    const par = s.pid && s.role === 'person' ? model.parentsOf(s.pid) : null;
    sectors.push({
      gen: s.gen, idx: s.idx, a0, a1: a0 + span, r0, r1, pid: s.pid, role: s.role,
      branch: Math.floor((s.idx * 4) / 2 ** (s.gen - 1)), adopted: Boolean(par?.adopted),
    });
  }
  if (model.dir === 'rtl') {
    // Mirror left and right: the father's line fills the right half.
    for (const s of sectors) [s.a0, s.a1] = [-s.a1, -s.a0];
  }
  return {
    kind: 'fan', width: size, height: size, cx, cy, centerR: CENTER_R,
    root: { pid: root, role: 'person', gen: 1 },
    sectors, boxes: [], edges: [], badges: [], labels: [],
    shown: slots.filter((s) => s.role === 'person').length,
    legend: { adopted: sectors.some((s) => s.adopted), ref: false, families: false, more: false },
  };
}
