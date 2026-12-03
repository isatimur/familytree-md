// Validate a family document. Zero dependencies: this mirrors schema/familytree-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS, ORIENTATIONS } from './papers.mjs';
import { charCount } from './text.mjs';

export const LAYOUTS = ['descendant', 'pedigree', 'fan', 'group'];
export const DETAILS = ['dates', 'places', 'none'];
export const PRIVACY = ['public', 'hide-living'];
export const LIMITS = { title: 120, subtitle: 160, footer: 160, name: 120, date: 40, place: 120, note: 300, id: 40 };
export const MAX_PEOPLE = 500;
export const REQUIRED = ['title', 'people'];
export const TOP_FIELDS = ['$schema', 'title', 'subtitle', 'footer', 'lang', 'layout', 'theme', 'paper', 'orientation', 'root', 'generations', 'family', 'details', 'privacy', 'people', 'families'];
export const PERSON_FIELDS = ['id', 'name', 'given', 'surname', 'sex', 'born', 'bornPlace', 'died', 'diedPlace', 'living', 'note'];
export const FAMILY_FIELDS = ['id', 'partners', 'children', 'adopted', 'married', 'marriedPlace', 'divorced', 'note'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

/** The generation range a layout accepts. */
export function generationRange(layout) {
  return layout === 'pedigree' || layout === 'fan' ? [3, 7] : [2, 10];
}

const isText = (v) => typeof v === 'string';

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!TOP_FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${TOP_FIELDS.slice(1).join(', ')})`);
  }
  if (!isText(doc.title) || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'subtitle', 'footer', 'lang', 'layout', 'theme', 'paper', 'orientation', 'root', 'family', 'details', 'privacy']) {
    if (doc[key] !== undefined && !isText(doc[key])) errors.push(`"${key}" must be text`);
  }
  for (const key of ['title', 'subtitle', 'footer']) {
    if (isText(doc[key]) && charCount(doc[key]) > LIMITS[key]) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${LIMITS[key]}`);
  }
  const enums = [['layout', LAYOUTS], ['theme', THEME_IDS], ['paper', PAPER_IDS], ['orientation', ORIENTATIONS], ['details', DETAILS], ['privacy', PRIVACY]];
  for (const [key, allowed] of enums) {
    if (isText(doc[key]) && !allowed.includes(doc[key])) errors.push(`"${key}" is "${doc[key]}"; use one of: ${allowed.join(', ')}`);
  }
  if (isText(doc.lang) && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.generations !== undefined) {
    const [lo, hi] = generationRange(isText(doc.layout) ? doc.layout : 'descendant');
    if (!Number.isInteger(doc.generations) || doc.generations < lo || doc.generations > hi) {
      errors.push(`"generations" is ${JSON.stringify(doc.generations)}; use a whole number from ${lo} to ${hi} for the ${doc.layout || 'descendant'} layout`);
    }
  }

  // People.
  if (!Array.isArray(doc.people) || doc.people.length === 0) {
    errors.push('"people" is required and must be a list with at least one person');
    return { errors, warnings };
  }
  if (doc.people.length > MAX_PEOPLE) errors.push(`"people" has ${doc.people.length} entries; the limit is ${MAX_PEOPLE}`);
  const ids = new Set();
  doc.people.forEach((p, i) => {
    const at = `people[${i}]`;
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      errors.push(`${at} must be an object`);
      return;
    }
    for (const key of Object.keys(p)) if (!PERSON_FIELDS.includes(key)) warnings.push(`${at}: unknown field "${key}" is ignored`);
    if (!isText(p.id) || p.id.trim() === '') errors.push(`${at}: "id" is required and must be non-empty text`);
    else {
      if (charCount(p.id) > LIMITS.id) errors.push(`${at}: "id" is longer than ${LIMITS.id} characters`);
      if (ids.has(p.id)) errors.push(`${at}: the id "${p.id}" is used twice`);
      ids.add(p.id);
    }
    const label = isText(p.id) ? `person "${p.id}"` : at;
    for (const key of ['name', 'given', 'surname', 'sex', 'born', 'bornPlace', 'died', 'diedPlace', 'note']) {
      if (p[key] !== undefined && !isText(p[key])) errors.push(`${label}: "${key}" must be text`);
    }
    if (p.living !== undefined && typeof p.living !== 'boolean') errors.push(`${label}: "living" must be true or false`);
    if (!['name', 'given', 'surname'].some((k) => isText(p[k]) && p[k].trim())) warnings.push(`${label} has no name and shows as "Unknown"`);
    if (p.sex !== undefined && !['M', 'F', 'U'].includes(p.sex)) errors.push(`${label}: "sex" is "${p.sex}"; use M, F or U`);
    const limit = { name: LIMITS.name, given: LIMITS.name, surname: LIMITS.name, born: LIMITS.date, died: LIMITS.date, bornPlace: LIMITS.place, diedPlace: LIMITS.place, note: LIMITS.note };
    for (const [key, max] of Object.entries(limit)) {
      if (isText(p[key]) && charCount(p[key]) > max) errors.push(`${label}: "${key}" has ${charCount(p[key])} characters; the limit is ${max}`);
    }
  });

  // Families.
  const famIds = new Set();
  const parentsOf = new Map(); // child id -> [parent ids] from every family
  const birthFamilies = new Map();
  if (doc.families !== undefined && !Array.isArray(doc.families)) errors.push('"families" must be a list');
  (Array.isArray(doc.families) ? doc.families : []).forEach((f, i) => {
    const at = `families[${i}]`;
    if (!f || typeof f !== 'object' || Array.isArray(f)) {
      errors.push(`${at} must be an object`);
      return;
    }
    for (const key of Object.keys(f)) if (!FAMILY_FIELDS.includes(key)) warnings.push(`${at}: unknown field "${key}" is ignored`);
    if (!isText(f.id) || f.id.trim() === '') errors.push(`${at}: "id" is required and must be non-empty text`);
    else {
      if (famIds.has(f.id)) errors.push(`${at}: the id "${f.id}" is used twice`);
      famIds.add(f.id);
    }
    const label = isText(f.id) ? `family "${f.id}"` : at;
    const list = (key) => {
      if (f[key] === undefined) return [];
      if (!Array.isArray(f[key]) || f[key].some((x) => !isText(x))) {
        errors.push(`${label}: "${key}" must be a list of person ids`);
        return [];
      }
      return f[key];
    };
    const partners = list('partners');
    const children = list('children');
    const adopted = list('adopted');
    if (partners.length < 1 || partners.length > 2) errors.push(`${label}: "partners" needs one or two person ids`);
    if (new Set(partners).size !== partners.length) errors.push(`${label}: the same person is listed twice in "partners"`);
    for (const id of [...partners, ...children, ...adopted]) if (!ids.has(id)) errors.push(`${label}: the id "${id}" is not in "people"`);
    for (const id of children) if (partners.includes(id)) errors.push(`${label}: "${id}" is both a partner and a child`);
    for (const id of adopted) if (children.includes(id)) warnings.push(`${label}: "${id}" is in both "children" and "adopted"; shown as adopted`);
    for (const key of ['married', 'marriedPlace', 'note']) if (f[key] !== undefined && !isText(f[key])) errors.push(`${label}: "${key}" must be text`);
    if (f.divorced !== undefined && !isText(f.divorced) && typeof f.divorced !== 'boolean') errors.push(`${label}: "divorced" must be a date or true`);
    for (const c of new Set([...children, ...adopted])) {
      if (!parentsOf.has(c)) parentsOf.set(c, []);
      parentsOf.get(c).push(...partners);
      if (!adopted.includes(c)) birthFamilies.set(c, (birthFamilies.get(c) || 0) + 1);
    }
  });
  for (const [c, n] of birthFamilies) if (n > 1) warnings.push(`person "${c}" is a birth child in ${n} families; the first one is used`);

  // Cycles: nobody is their own ancestor.
  const state = new Map();
  const reported = new Set();
  const visit = (id, trail) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) {
      if (!reported.has(id)) {
        reported.add(id);
        errors.push(`person "${id}" is their own ancestor (${[...trail.slice(trail.indexOf(id)), id].join(' > ')})`);
      }
      return;
    }
    state.set(id, 1);
    for (const parent of parentsOf.get(id) || []) visit(parent, [...trail, id]);
    state.set(id, 2);
  };
  for (const id of ids) visit(id, []);

  for (const key of ['root']) {
    if (isText(doc[key]) && !ids.has(doc[key])) errors.push(`"${key}" is "${doc[key]}", which is not in "people"`);
  }
  if (isText(doc.family) && !famIds.has(doc.family)) errors.push(`"family" is "${doc.family}", which is not in "families"`);
  if (doc.layout === 'group' && !(doc.families || []).length) {
    errors.push('the group layout needs at least one family in "families"');
  }
  return { errors, warnings };
}
