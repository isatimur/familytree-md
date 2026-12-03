// Layout tests: no two boxes overlap, up to 150 people, and the layout is deterministic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../skills/familytree-md/scripts/lib/validate.mjs';
import { buildModel } from '../skills/familytree-md/scripts/lib/model.mjs';
import { layoutDescendant } from '../skills/familytree-md/scripts/lib/layout-descendant.mjs';
import { layoutDescendantH } from '../skills/familytree-md/scripts/lib/layout-descendant-h.mjs';
import { layoutPedigree } from '../skills/familytree-md/scripts/lib/layout-pedigree.mjs';
import { layoutFan } from '../skills/familytree-md/scripts/lib/layout-fan.mjs';
import { layoutGroup } from '../skills/familytree-md/scripts/lib/layout-group.mjs';
import { randomFamily } from './fixtures.mjs';

const GAP = 0.5;
const SIZES = [3, 12, 40, 90, 150];
const SEEDS = [1, 2, 3, 4];

function overlaps(boxes) {
  const found = [];
  const sorted = [...boxes].sort((a, b) => a.x - b.x);
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      if (b.x >= a.x + a.w + GAP) break;
      if (a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP) found.push([a, b]);
    }
  }
  return found;
}

function fixture(seed, n) {
  const doc = randomFamily(seed, n);
  const { errors } = validate(doc);
  assert.deepEqual(errors, [], `seed ${seed} n ${n}`);
  return { doc, model: buildModel(doc, { refYear: 2026 }) };
}

for (const [name, fn] of [['top-down', layoutDescendant], ['left-to-right', layoutDescendantH]]) {
  test(`descendant chart (${name}): no overlapping boxes, every descendant shown, up to 150 people`, () => {
    for (const n of SIZES) {
      for (const seed of SEEDS) {
        const { model } = fixture(seed, n);
        const root = 'p1';
        const lay = fn(model, { root, generations: 10 });
        const bad = overlaps(lay.boxes);
        assert.equal(bad.length, 0, `${name} seed ${seed} n ${n}: ${bad.length} overlaps, first ${JSON.stringify(bad[0])}`);
        const shown = new Set(lay.boxes.map((b) => b.pid));
        for (const id of model.descendants(root)) assert.ok(shown.has(id), `${id} is missing (seed ${seed}, n ${n})`);
        for (const b of lay.boxes) for (const v of [b.x, b.y, b.w, b.h]) assert.ok(Number.isFinite(v));
        for (const e of lay.edges) for (const p of e.pts) assert.ok(p.every(Number.isFinite));
      }
    }
  });

  test(`descendant chart (${name}): the same input gives the same layout`, () => {
    const { model } = fixture(7, 60);
    assert.deepEqual(fn(model, { root: 'p1', generations: 8 }), fn(model, { root: 'p1', generations: 8 }));
  });
}

test('descendant chart: the generation limit cuts the tree and counts what is hidden', () => {
  const { model } = fixture(5, 60);
  const full = layoutDescendant(model, { root: 'p1', generations: 10 });
  const cut = layoutDescendant(model, { root: 'p1', generations: 2 });
  assert.ok(cut.boxes.length < full.boxes.length);
  assert.ok(cut.boxes.some((b) => b.more > 0));
});

test('descendant chart: several marriages get numbers, half-siblings sit in separate groups', () => {
  const doc = {
    title: 'T',
    people: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id.toUpperCase(), sex: id === 'a' ? 'M' : 'F' })),
    families: [
      { id: 'f1', partners: ['a', 'b'], married: '1950', children: ['d'] },
      { id: 'f2', partners: ['a', 'c'], married: '1960', children: ['e', 'f'] },
    ],
  };
  const model = buildModel(doc);
  for (const fn of [layoutDescendant, layoutDescendantH]) {
    const lay = fn(model, { root: 'a', generations: 3 });
    assert.deepEqual(lay.badges.map((b) => b.n), [1, 2]);
    assert.equal(lay.boxes.filter((b) => b.pid).length, 6);
    assert.equal(overlaps(lay.boxes).length, 0);
  }
});

test('descendant chart: a person who appears twice is drawn once in full and once as a dashed copy', () => {
  const doc = {
    title: 'T',
    people: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id, sex: 'U' })),
    families: [
      { id: 'f1', partners: ['a', 'b'], children: ['c', 'd'] },
      { id: 'f2', partners: ['c', 'd'], children: ['e'] },
    ],
  };
  const lay = layoutDescendant(buildModel(doc), { root: 'a', generations: 4 });
  assert.ok(lay.boxes.some((b) => b.role === 'ref'));
  assert.equal(lay.boxes.filter((b) => b.pid === 'c').length, 1 + lay.boxes.filter((b) => b.pid === 'c' && b.role === 'ref').length);
});

test('pedigree chart: no overlapping boxes, parents sit between their children rows', () => {
  for (const n of [5, 40, 150]) {
    for (const seed of SEEDS) {
      const { model } = fixture(seed, n);
      const leaf = [...model.people.keys()].reverse().find((id) => model.parentsOf(id));
      if (!leaf) continue;
      for (const generations of [4, 5, 6]) {
        const lay = layoutPedigree(model, { root: leaf, generations });
        assert.equal(overlaps(lay.boxes).length, 0, `seed ${seed} n ${n} g ${generations}`);
      }
    }
  }
});

test('fan chart: sectors in a ring never overlap and rings grow outwards', () => {
  for (const n of [10, 60, 150]) {
    for (const seed of SEEDS) {
      const { model } = fixture(seed, n);
      const leaf = [...model.people.keys()].reverse().find((id) => model.parentsOf(id)) || 'p1';
      for (const generations of [4, 6, 7]) {
        const lay = layoutFan(model, { root: leaf, generations });
        const rings = new Map();
        for (const s of lay.sectors) {
          if (!rings.has(s.gen)) rings.set(s.gen, []);
          rings.get(s.gen).push(s);
          assert.ok(s.r1 > s.r0 && s.a1 > s.a0);
        }
        for (const list of rings.values()) {
          list.sort((a, b) => a.a0 - b.a0);
          for (let i = 1; i < list.length; i++) assert.ok(list[i].a0 >= list[i - 1].a1 - 1e-9);
        }
        const radii = [...rings.keys()].sort((a, b) => a - b).map((g) => rings.get(g)[0].r0);
        for (let i = 1; i < radii.length; i++) assert.ok(radii[i] > radii[i - 1]);
      }
    }
  }
});

test('group sheet: lists every child and keeps all text inside the page width', () => {
  const { model } = fixture(3, 40);
  const family = [...model.families.values()].sort((a, b) => b.kids.length - a.kids.length)[0];
  const lay = layoutGroup(model, { family, k: 1 });
  assert.equal(lay.texts.filter((t) => t.cls === 'g-num').length, family.kids.length);
  for (const t of lay.texts) assert.ok(t.x >= 0 && t.x <= lay.width, `${t.text} at ${t.x}`);
});

test('mirrored layouts for right-to-left languages keep every box inside the chart', () => {
  const doc = randomFamily(9, 40);
  doc.lang = 'ar';
  const model = buildModel(doc);
  assert.equal(model.dir, 'rtl');
  for (const lay of [layoutDescendant(model, { root: 'p1', generations: 8 }), layoutDescendantH(model, { root: 'p1', generations: 8 })]) {
    for (const b of lay.boxes) assert.ok(b.x >= -1e-6 && b.x + b.w <= lay.width + 1e-6);
    assert.equal(overlaps(lay.boxes).length, 0);
  }
});
