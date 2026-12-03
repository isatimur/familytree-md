// GEDCOM 5.5.1 reader: records it knows, tags it skips, messy files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGedcom, decodeBytes, looksLikeGedcom } from '../skills/familytree-md/scripts/lib/gedcom.mjs';
import { validate } from '../skills/familytree-md/scripts/lib/validate.mjs';
import { renderChart } from '../skills/familytree-md/scripts/lib/render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sample = fs.readFileSync(path.join(root, 'examples', 'tamm.ged'), 'utf8');

test('the example file reads into people and families', () => {
  const { doc, warnings } = parseGedcom(sample);
  assert.deepEqual(warnings, []);
  assert.equal(doc.people.length, 10);
  assert.equal(doc.families.length, 3);
  const jaan = doc.people.find((p) => p.id === 'I1');
  assert.deepEqual([jaan.name, jaan.given, jaan.surname, jaan.sex], ['Jaan Tamm', 'Jaan', 'Tamm', 'M']);
  assert.deepEqual([jaan.born, jaan.bornPlace, jaan.died], ['4 MAR 1921', 'Tartu, Estonia', '11 NOV 1996']);
  const f1 = doc.families.find((f) => f.id === 'F1');
  assert.deepEqual(f1.partners, ['I1', 'I2']);
  assert.deepEqual(f1.children, ['I3', 'I4', 'I5']);
  assert.equal(f1.married, '1946');
  assert.deepEqual(validate({ title: 'T', ...doc }).errors, []);
});

test('unknown tags are skipped, notes join CONT lines, PEDI adopted marks adoption, DIV is kept', () => {
  const { doc } = parseGedcom(sample);
  assert.equal(doc.people.find((p) => p.id === 'I3').note, 'Worked as a boat builder\nin Pärnu for most of his life.'.replace('\n', ' '));
  const f2 = doc.families.find((f) => f.id === 'F2');
  assert.deepEqual(f2.adopted, ['I8']);
  assert.deepEqual(f2.children, ['I7']);
  assert.equal(doc.families.find((f) => f.id === 'F3').divorced, true);
  assert.equal('_UID' in doc.people[0], false);
});

test('messy input: CRLF, CR, BOM, leading spaces, CONC, bad lines, missing people', () => {
  const text = '﻿0 HEAD\r\n1 CHAR UTF-8\r\n0 @A@ INDI\r\n  1 NAME Mary /Ng/\r\n1 NOTE first\r\n2 CONC  second\r\nnot a gedcom line\r\n1 FAMC @X@\r0 @F@ FAM\r\n1 WIFE @A@\r\n1 CHIL @MISSING@\r\n1 CHIL @A@\r\n0 TRLR\r\n';
  const { doc, warnings } = parseGedcom(decodeBytes(Buffer.from(text)));
  assert.equal(doc.people[0].name, 'Mary Ng');
  assert.equal(doc.people[0].note, 'first second');
  assert.ok(warnings.some((w) => /could not be read/.test(w)));
  assert.ok(warnings.some((w) => /not in the file/.test(w)));
  assert.deepEqual(doc.families[0].partners, ['A']);
});

test('names: given and surname parts, surname only, suffix, no slashes', () => {
  const read = (name) => parseGedcom(`0 HEAD\n0 @I1@ INDI\n1 NAME ${name}\n0 TRLR\n`).doc.people[0];
  assert.equal(read('Ana Maria /da Silva/ Jr').name, 'Ana Maria da Silva');
  assert.equal(read('/Silva/').name, 'Silva');
  assert.equal(read('Plain Name').name, 'Plain Name');
  assert.equal(read('').name, '');
});

test('a DEAT line with Y and no date marks the person as deceased', () => {
  const p = parseGedcom('0 HEAD\n0 @I1@ INDI\n1 NAME A /B/\n1 BIRT\n2 DATE 2001\n1 DEAT Y\n0 TRLR\n').doc.people[0];
  assert.equal(p.living, false);
});

test('an unusual character set draws a warning; UTF-16 files decode', () => {
  assert.ok(parseGedcom('0 HEAD\n1 CHAR ANSEL\n0 TRLR\n').warnings.some((w) => /ANSEL/.test(w)));
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('0 HEAD\n0 @I1@ INDI\n1 NAME Åsa /Berg/\n0 TRLR\n', 'utf16le')]);
  assert.equal(parseGedcom(decodeBytes(utf16)).doc.people[0].name, 'Åsa Berg');
  assert.ok(looksLikeGedcom('0 HEAD\n'));
  assert.ok(!looksLikeGedcom('{"title":"x"}'));
});

test('a GEDCOM family renders in every layout', () => {
  const { doc } = parseGedcom(sample);
  for (const layout of ['descendant', 'pedigree', 'fan', 'group']) {
    const { html, info } = renderChart({ title: 'Tamm', ...doc }, { layout, root: layout === 'descendant' || layout === 'group' ? 'I1' : 'I7' });
    assert.match(html, /<svg/);
    assert.ok(info.shown >= 2, layout);
  }
});
