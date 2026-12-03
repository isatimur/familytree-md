// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every text field, layout, theme and mode;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderChart, renderPreview } from '../skills/familytree-md/scripts/lib/render.mjs';
import { parseGedcom } from '../skills/familytree-md/scripts/lib/gedcom.mjs';
import { THEME_IDS } from '../skills/familytree-md/scripts/themes/index.mjs';
import { LAYOUTS } from '../skills/familytree-md/scripts/lib/validate.mjs';
import { rng } from './fixtures.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text><foreignObject><body onload=alert(1)>',
  '&lt;script&gt; already escaped &amp; stays text',
];

/** The only script is the web version's; no tag carries an on* handler; no injected tags. */
function assertSafe(html, label, scripts = 0) {
  assert.equal((html.match(/<script\b/gi) || []).length, scripts, `${label}: script count`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b|foreignObject)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<svg\b[^>]*\bonload/i, `${label}: onload`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    // A javascript: URL is dangerous only as an attribute that loads something.
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\s(href|src|xlink:href|action|formaction)\s*=\s*"?\s*javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
  }
  assert.equal((html.match(/<svg\b/gi) || []).length >= 1, true);
}

const docWith = (field, attack) => {
  const doc = {
    title: 'T',
    people: [
      { id: 'a', name: 'Anna', sex: 'F', born: '1930', died: '2000' },
      { id: 'b', name: 'Ben', sex: 'M', born: '1932', died: '2001' },
      { id: 'c', name: 'Cy', sex: 'M', born: '1960' },
    ],
    families: [{ id: 'f1', partners: ['a', 'b'], married: '1955', marriedPlace: 'Town', children: ['c'] }],
  };
  if (['title', 'subtitle', 'footer'].includes(field)) doc[field] = attack;
  else if (field === 'id') {
    doc.people[2].id = attack;
    doc.families[0].children = [attack];
  } else if (field === 'family') {
    doc.families[0].note = attack;
    doc.families[0].married = attack;
    doc.families[0].marriedPlace = attack;
  } else doc.people[0][field] = attack;
  return doc;
};
const FIELDS = ['title', 'subtitle', 'footer', 'name', 'born', 'died', 'bornPlace', 'diedPlace', 'note', 'id', 'family'];

test('attack strings in every field, layout and theme are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of FIELDS) {
      const doc = docWith(field, attack);
      for (const layout of LAYOUTS) {
        for (const theme of THEME_IDS) {
          assertSafe(renderChart(doc, { layout, theme, root: 'c', details: 'places', family: undefined }).html, `${field}/${layout}/${theme}: ${attack}`);
        }
      }
    }
  }
});

test('the web version and the preview escape too', () => {
  for (const attack of ATTACKS) {
    const doc = docWith('name', attack);
    doc.title = attack;
    assertSafe(renderChart(doc, { web: true, layout: 'descendant', root: 'a' }).html, `web: ${attack}`, 1);
    assertSafe(renderPreview(doc, { themes: THEME_IDS, root: 'a' }).html, `preview: ${attack}`);
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderChart({ ...docWith('title', 'T'), lang: 'en" onload="alert(1)' }).html;
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('text from a GEDCOM file is escaped', () => {
  const ged = `0 HEAD\n0 @I1@ INDI\n1 NAME <img src=x onerror=alert(1)> /<script>alert(1)<\\/script>/\n1 BIRT\n2 DATE "><svg onload=alert(1)>\n2 PLAC </text><script>x</script>\n1 NOTE <b>bold</b>\n0 TRLR\n`;
  const { doc } = parseGedcom(ged);
  for (const layout of ['descendant', 'pedigree', 'fan']) assertSafe(renderChart({ title: 'T', ...doc }, { layout, root: 'I1', details: 'places' }).html, `ged/${layout}`);
});

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261203;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = {
      title: text(10), subtitle: text(8), footer: text(6),
      people: [
        { id: 'a', name: text(10), born: text(4), bornPlace: text(5), note: text(6), sex: 'F' },
        { id: 'b', name: text(6), died: text(3), diedPlace: text(3), sex: 'M' },
        { id: 'c', name: text(8), born: text(2) },
      ],
      families: [{ id: 'f', partners: ['a', 'b'], married: text(3), marriedPlace: text(4), note: text(5), children: ['c'] }],
    };
    const layout = LAYOUTS[i % LAYOUTS.length];
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderChart(doc, { layout, theme, root: layout === 'pedigree' || layout === 'fan' ? 'c' : 'a', details: 'places' }).html, `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
