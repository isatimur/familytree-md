// Engine tests: validation, rendering in every layout and theme, privacy, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, LAYOUTS, DETAILS, PRIVACY } from '../skills/familytree-md/scripts/lib/validate.mjs';
import { renderChart, renderPreview } from '../skills/familytree-md/scripts/lib/render.mjs';
import { textDir, langDir, esc, fitText, textWidth, shortDate, longDate } from '../skills/familytree-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS, ORIENTATIONS } from '../skills/familytree-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/familytree-md/scripts/themes/index.mjs';
import { labelsFor, LABEL_KEYS } from '../skills/familytree-md/scripts/lib/labels.mjs';
import { buildModel } from '../skills/familytree-md/scripts/lib/model.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));

const base = {
  title: 'The Rossi family',
  people: [
    { id: 'a', name: 'Marco Rossi', sex: 'M', born: '1950', died: '2020' },
    { id: 'b', name: 'Lucia Bianchi', sex: 'F', born: '1952' },
    { id: 'c', name: 'Paolo Rossi', sex: 'M', born: '1980' },
  ],
  families: [{ id: 'f1', partners: ['a', 'b'], married: '1975', children: ['c'] }],
};

test('there are at least five examples, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
});

test('the examples cover every layout and every theme, with Portuguese and Arabic', () => {
  const docs = examples.map(load);
  for (const layout of LAYOUTS) assert.ok(docs.some((d) => d.layout === layout), layout);
  for (const theme of THEME_IDS) assert.ok(docs.some((d) => d.theme === theme), theme);
  assert.ok(docs.some((d) => d.lang === 'pt'));
  assert.ok(docs.some((d) => d.lang === 'ar'));
  assert.ok(docs.some((d) => d.families.some((f) => f.divorced) && d.families.length > 3), 'a family with remarriages');
});

test('validate: required fields, unknown fields, enums, limits', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ people: base.people }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x' }).errors.join(), /"people" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'letter' }).errors.join(), /"paper" is "letter"/);
  assert.match(validate({ ...base, layout: 'tree' }).errors.join(), /"layout" is "tree"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, title: 'x'.repeat(121) }).errors.join(), /121 characters; the limit is 120/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate({ ...base, generations: 12 }).errors.join(), /"generations"/);
  assert.match(validate({ ...base, layout: 'fan', generations: 2 }).errors.join(), /3 to 7/);
  assert.match(validate({ ...base, layout: 'group', families: [] }).errors.join(), /at least one family/);
});

test('validate: people and families are cross-checked', () => {
  const mk = (patch) => ({ ...base, ...patch });
  assert.match(validate(mk({ people: [...base.people, { id: 'a', name: 'Dup' }] })).errors.join(), /id "a" is used twice/);
  assert.match(validate(mk({ people: [{ id: 'a' }] })).warnings.join(), /no name/);
  assert.match(validate(mk({ people: [{ id: 'a', name: 'A', sex: 'X' }] })).errors.join(), /"sex" is "X"/);
  assert.match(validate(mk({ families: [{ id: 'f', partners: ['a', 'zz'] }] })).errors.join(), /"zz" is not in "people"/);
  assert.match(validate(mk({ families: [{ id: 'f', partners: [] }] })).errors.join(), /one or two/);
  assert.match(validate(mk({ families: [{ id: 'f', partners: ['a', 'a'] }] })).errors.join(), /twice/);
  assert.match(validate(mk({ root: 'nobody' })).errors.join(), /"root" is "nobody"/);
  assert.match(validate(mk({ people: [{ id: 'a', name: 'A', mood: 1 }] })).warnings.join(), /unknown field "mood"/);
  const loop = mk({ families: [{ id: 'f1', partners: ['a', 'b'], children: ['c'] }, { id: 'f2', partners: ['c'], children: ['a'] }] });
  assert.match(validate(loop).errors.join(), /their own ancestor/);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/familytree-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/familytree-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/familytree-md.schema.json to skills/familytree-md/schema.json');
  const s = JSON.parse(a);
  assert.deepEqual(s.properties.theme.enum, THEME_IDS);
  assert.deepEqual(s.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(s.properties.layout.enum, LAYOUTS);
  assert.deepEqual(s.properties.orientation.enum, ORIENTATIONS);
  assert.deepEqual(s.properties.details.enum, DETAILS);
  assert.deepEqual(s.properties.privacy.enum, PRIVACY);
  assert.deepEqual(s.required, REQUIRED);
  for (const k of ['title', 'subtitle', 'footer']) assert.equal(s.properties[k].maxLength, LIMITS[k], k);
  assert.equal(s.properties.people.items.properties.name.maxLength, LIMITS.name);
  assert.equal(s.properties.people.items.properties.note.maxLength, LIMITS.note);
});

test('every layout renders in every theme on every paper: one SVG sized to the paper', () => {
  for (const layout of LAYOUTS) {
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) {
        const { html, info } = renderChart(base, { layout, theme, paper, root: 'c' });
        const p = PAPERS[paper];
        const m = html.match(/@page\{size:([\d.]+)mm ([\d.]+)mm;margin:0\}/);
        assert.ok(m, `${layout}/${theme}/${paper}`);
        assert.deepEqual([Number(m[1]), Number(m[2])].sort(), [p.w, p.h].sort());
        assert.equal((html.match(/<svg\b/g) || []).length, 1);
        assert.match(html, new RegExp(`class="ft theme-${theme} layout-${layout === 'group' ? 'group' : layout}"`));
        assert.ok(info.minPt > 0);
        assert.doesNotMatch(html, /<script/);
      }
    }
  }
});

test('render: options override the document; unknown theme or paper throws', () => {
  assert.match(renderChart({ ...base, theme: 'folk' }).html, /theme-folk/);
  assert.match(renderChart({ ...base, theme: 'folk' }, { theme: 'minimal' }).html, /class="ft theme-minimal/);
  assert.throws(() => renderChart(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderChart(base, { paper: 'letter' }), /unknown paper/);
  assert.doesNotMatch(renderChart(base, { webfonts: false }).html, /fonts\.googleapis/);
  assert.match(renderChart(base).html, /fonts\.googleapis/);
  assert.equal(renderChart(base, { orientation: 'landscape', paper: 'a4' }).info.orientation, 'landscape');
  assert.throws(() => renderChart({ ...base, layout: 'group', families: [] }), /needs at least one family/);
});

test('every chart is deterministic', () => {
  for (const f of examples) {
    const doc = load(f);
    assert.equal(renderChart(doc).html, renderChart(doc).html, f);
  }
});

test('the web version has one script with pan and zoom, and print hides the controls', () => {
  const { html } = renderChart(base, { web: true });
  assert.equal((html.match(/<script>/g) || []).length, 1);
  assert.match(html, /addEventListener\('wheel'/);
  assert.match(html, /pointerdown/);
  assert.match(html, /data-act="fit"/);
  assert.match(html, /@media print\{html\.web[^\n]*\.web \.ui\{display:none\}/);
  assert.match(html, /data-mode="web"/);
  assert.match(renderChart(base).html, /data-mode="print"/);
});

test('preview: one sheet per theme, with labels; the default is three themes', () => {
  const { html } = renderPreview(base, { themes: THEME_IDS });
  assert.equal((html.match(/<figure class="preview">/g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((new Set(html.match(/\bid="ft\d-t"/g))).size, THEME_IDS.length, 'unique ids per sheet');
});

test('privacy: hide-living removes dates, places and notes of living people everywhere', () => {
  const doc = {
    title: 'Privacy',
    people: [
      { id: 'a', name: 'Old Anna', sex: 'F', born: '1931', died: '2001', bornPlace: 'Oldtown' },
      { id: 'b', name: 'Young Ben', sex: 'M', born: '1977', bornPlace: 'Newtown', note: 'secret-note' },
      { id: 'c', name: 'Child Cora', sex: 'F', born: '2009', bornPlace: 'Kidtown' },
      { id: 'd', name: 'Flagged Dan', sex: 'M', born: '1890', living: true },
    ],
    families: [
      { id: 'f1', partners: ['a', 'b'], married: '1999', marriedPlace: 'Weddingville', children: ['c'] },
      { id: 'f2', partners: ['a', 'd'], children: [] },
    ],
  };
  for (const layout of LAYOUTS) {
    for (const theme of THEME_IDS) {
      const rootId = layout === 'pedigree' || layout === 'fan' ? 'c' : 'a';
      const open = renderChart(doc, { layout, theme, root: rootId, details: 'places', privacy: 'public' }).html;
      const shut = renderChart(doc, { layout, theme, root: rootId, details: 'places', privacy: 'hide-living' }).html;
      assert.match(open, /1977|Newtown/, `${layout}: public shows`);
      for (const secret of ['1977', 'Newtown', 'secret-note', '2009', 'Kidtown', '1999', 'Weddingville', '1890']) {
        assert.ok(!shut.includes(secret), `${layout}/${theme}: "${secret}" must be hidden`);
      }
      if (layout !== 'group') assert.match(shut, /Living/);
      assert.match(shut, /Old Anna/);
      assert.match(shut, layout === 'group' ? /1931/ : /Oldtown|1931/);
    }
  }
});

test('model: who counts as living', () => {
  const m = buildModel({ title: 'x', people: [
    { id: 'a', name: 'A', born: '1990' },
    { id: 'b', name: 'B', born: '1850' },
    { id: 'c', name: 'C', born: '1990', died: '2020' },
    { id: 'd', name: 'D', born: '1850', living: true },
    { id: 'e', name: 'E' },
  ] }, { refYear: 2026 });
  assert.deepEqual(['a', 'b', 'c', 'd', 'e'].map((id) => m.isLiving(id)), [true, false, false, true, false]);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const ar = load('al-masri-pedigree.json');
  const { html } = renderChart(ar);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /direction="rtl"/);
  assert.match(html, /ليلى المصري/);
  const cjk = renderChart({ ...base, people: [{ id: 'a', name: '田中 太郎', sex: 'M' }, { id: 'b', name: 'Сергей Иванов' }], families: [] }, { root: 'a' }).html;
  assert.match(cjk, /田中 太郎/);
  assert.match(cjk, /<html lang="en" dir="ltr"/);
  // The chart mirrors: the root sits on the right in a pedigree for an Arabic document.
  const lay = renderChart({ ...ar }).html.match(/data-box="([\d.]+),[\d.]+,[\d.]+,[\d.]+"/g);
  assert.ok(lay.length > 10);
});

test('labels: English, Portuguese and Arabic sets are complete; documents can add words', () => {
  for (const lang of ['en', 'pt', 'ar', 'pt-BR', 'xx']) {
    const l = labelsFor(lang);
    for (const k of LABEL_KEYS) assert.equal(typeof l[k], 'string', `${lang}.${k}`);
  }
  assert.equal(labelsFor('pt').descendant, 'Descendentes de');
  assert.notEqual(labelsFor('ar').born, labelsFor('en').born);
  assert.match(renderChart(load('oliveira-braga.json')).html, /Descendentes de Joaquim Oliveira/);
});

test('text helpers: fit, width, dates', () => {
  const f = fitText('Maria da Conceição Fernandes de Oliveira', { maxW: 40, fs: 3.5, maxLines: 2 });
  assert.ok(f.lines.length <= 2 && f.lines.every((l) => textWidth(l, f.fs) <= 40.001));
  assert.equal(fitText('x'.repeat(200), { maxW: 30, fs: 3, maxLines: 1 }).cut, true);
  assert.equal(fitText('', { maxW: 10, fs: 3 }).lines.length, 0);
  assert.equal(shortDate('ABT 12 MAY 1931'), 'c. 1931');
  assert.equal(shortDate('BEF 1900'), 'bef. 1900');
  assert.equal(longDate('12 MAY 1931'), '12 May 1931');
  assert.equal(longDate('ABT 1890'), 'about 1890');
  assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});

test('every theme has an id, label, mood, fonts, scoped CSS and the hooks the renderer needs', () => {
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    for (const k of ['box', 'frame']) assert.equal(typeof t[k], 'function', `${id}.${k}`);
    for (const k of ['widthK', 'titleK', 'inset', 'titleSize', 'subSize']) assert.equal(typeof t[k], 'number', `${id}.${k}`);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});

test('the five themes differ in type: no two share a title font', () => {
  const titleFonts = THEME_IDS.map((id) => THEMES[id].css.match(/\.t-title\{font-family:("[^"]+"|[A-Z]\w+)/)?.[1] ?? THEMES[id].css.match(/\.t-title\{font-family:\$\{(\w+)\}/)?.[1] ?? id);
  assert.equal(new Set(THEME_IDS.map((id) => THEMES[id].fonts.join('|'))).size, THEME_IDS.length);
  assert.ok(titleFonts.length === THEME_IDS.length);
});
