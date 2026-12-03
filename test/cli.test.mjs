// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/familytree-md/scripts/familytree-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'familytree-md.mjs');
const ENGINE = path.join(root, 'skills', 'familytree-md', 'scripts', 'familytree-md.mjs');
const ex = (name) => path.join(root, 'examples', name);
const example = ex('harrow-remarriages.json');
const gedcom = ex('tamm.ged');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'familytree-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const tiny = { title: 'T', people: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], families: [{ id: 'f', partners: ['a'], children: ['b'] }] };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /--hide-living/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0 for JSON and GEDCOM; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(25 people, 9 families\)/);
  assert.equal(run(['validate', gedcom]).status, 0);
  const bad = run(['validate', write('bad.json', { title: '', people: [{ id: 'a', name: 'A' }], theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(tiny))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('render writes one HTML file; layout, theme, paper and orientation flags apply', () => {
  const out = path.join(tmp, 'out', 'chart.html');
  const r = run(['render', example, '--layout', 'fan', '--root', 'ol', '--theme', 'minimal', '--paper', 'a4', '--orientation', 'portrait', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /fan chart, theme minimal, A4 portrait/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="ft theme-minimal layout-fan"/);
  assert.match(html, /@page\{size:210mm 297mm/);
  assert.match(html, /<textPath/);
});

test('render reads GEDCOM, and --title and --hide-living apply', () => {
  const out = path.join(tmp, 'tamm.html');
  const r = run(['render', gedcom, '--title', 'The Tamm family', '--hide-living', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /<title>The Tamm family<\/title>/);
  assert.match(html, /Living/);
  assert.ok(!html.includes('1982'), 'a living person’s birth year is hidden');
  assert.match(html, /1921/);
});

test('render --web writes the pan and zoom version next to the input', () => {
  const input = write('web.json', tiny);
  assert.equal(run(['render', input, '--web']).status, 0);
  const html = fs.readFileSync(path.join(tmp, 'web-web.html'), 'utf8');
  assert.match(html, /data-mode="web"/);
  assert.equal((html.match(/<script>/g) || []).length, 1);
});

test('render defaults the output next to the input file and keeps the input', () => {
  const input = write('note.json', tiny);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'note.html')));
  assert.ok(fs.existsSync(input));
});

test('render warns when the smallest text is too small, and when people are left off', () => {
  const r = run(['render', ex('oliveira-braga.json'), '--paper', 'a4', '--out', path.join(tmp, 'small.html')]);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /smallest text prints at/);
  const some = run(['render', gedcom, '--root', 'I3', '--out', path.join(tmp, 'part.html')]);
  assert.match(some.stderr, /people are not on this chart/);
});

test('convert turns GEDCOM into people JSON that validates', () => {
  const out = path.join(tmp, 'tamm.json');
  const r = run(['convert', gedcom, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  const doc = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(doc.people.length, 10);
  assert.equal(run(['validate', out]).status, 0);
});

test('preview renders three themes by default, or the ones you choose', () => {
  const out = path.join(tmp, 'prev.html');
  assert.equal(run(['preview', example, '--out', out]).status, 0);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
  assert.equal(run(['preview', example, '--themes', 'folk,minimal', '--out', out]).status, 0);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 2);
  assert.equal(run(['preview', example, '--themes', 'all', '--out', out]).status, 0);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 5);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--root', 'nobody']).status, 2);
  assert.equal(run(['render', example, '--generations', '99']).status, 1);
  assert.equal(run(['render', example, '--hide-living', '--show-living']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
  assert.match(run(['render', example, '--root', 'nobody']).stderr, /id of a person/);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
