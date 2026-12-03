// GEDCOM 5.5.1 reader. Turns INDI and FAM records into the people JSON the
// engine uses. It reads what it knows (NAME, SEX, BIRT, DEAT, MARR, DIV, NOTE,
// FAMS, FAMC, HUSB, WIFE, CHIL, PEDI, ADOP) and skips every other tag, so files
// from any program load.

/** Decode file bytes: UTF-8 (with or without a BOM) or UTF-16. */
export function decodeBytes(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.toString('utf16le').slice(1);
  if (buf[0] === 0xfe && buf[1] === 0xff) {
    const swapped = Buffer.from(buf.subarray(2));
    swapped.swap16();
    return swapped.toString('utf16le');
  }
  const text = buf.toString('utf8');
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** True when the text looks like a GEDCOM file. */
export function looksLikeGedcom(text) {
  return /^\s*0\s+HEAD\b/m.test(String(text).slice(0, 2000));
}

const LINE = /^\s*(\d{1,2})\s+(?:(@[^@\s]+@)\s+)?([A-Za-z0-9_]+)(?:\s(.*))?$/;

/** Read the lines into a tree of { level, xref, tag, value, children }. */
function parseTree(text, warnings) {
  const roots = [];
  const stack = [];
  let bad = 0;
  for (const raw of text.split(/\r\n|\r|\n/)) {
    if (!raw.trim()) continue;
    const m = raw.match(LINE);
    if (!m) {
      bad++;
      continue;
    }
    const node = { level: Number(m[1]), xref: m[2] || null, tag: m[3].toUpperCase(), value: m[4] ?? '', children: [] };
    if (node.tag === 'CONC' || node.tag === 'CONT') {
      const parent = stack[stack.length - 1];
      if (parent) parent.value += (node.tag === 'CONT' ? '\n' : '') + node.value;
      continue;
    }
    while (stack.length && stack[stack.length - 1].level >= node.level) stack.pop();
    if (node.level === 0 || !stack.length) {
      roots.push(node);
      stack.length = 0;
    } else stack[stack.length - 1].children.push(node);
    stack.push(node);
  }
  if (bad) warnings.push(`${bad} GEDCOM line${bad === 1 ? '' : 's'} could not be read and were skipped`);
  return roots;
}

const sub = (node, tag) => node.children.find((c) => c.tag === tag);
const subs = (node, tag) => node.children.filter((c) => c.tag === tag);
const idOf = (xref) => String(xref || '').replace(/^@|@$/g, '');

function cleanDate(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

/** Name parts from "Given /Surname/ Suffix", preferring GIVN and SURN when present. */
function readName(node) {
  const n = sub(node, 'NAME');
  if (!n) return { name: '', given: '', surname: '' };
  const m = n.value.match(/^([^/]*)\/([^/]*)\/?(.*)$/);
  let given = (m ? m[1] : n.value).trim();
  let surname = (m ? m[2] : '').trim();
  const givn = sub(n, 'GIVN')?.value.trim();
  const surn = sub(n, 'SURN')?.value.trim();
  if (givn) given = givn;
  if (surn) surname = surn;
  const name = [given, surname].filter(Boolean).join(' ').replace(/\s+/g, ' ');
  return { name, given, surname };
}

function readEvent(node, tags) {
  for (const tag of tags) {
    const ev = sub(node, tag);
    if (ev) {
      return { date: cleanDate(sub(ev, 'DATE')?.value), place: String(sub(ev, 'PLAC')?.value || '').trim(), yes: ev.value.trim().toUpperCase() === 'Y' };
    }
  }
  return null;
}

/** Parse GEDCOM text. Returns { doc, warnings } where doc holds people and families. */
export function parseGedcom(text) {
  const warnings = [];
  const roots = parseTree(text, warnings);
  const head = roots.find((r) => r.tag === 'HEAD');
  const charset = sub(head || { children: [] }, 'CHAR')?.value.trim().toUpperCase();
  if (charset && !['UTF-8', 'UNICODE', 'UTF8'].includes(charset)) {
    warnings.push(`the file says its character set is ${charset}; the engine reads UTF-8, so accents may look wrong. Save the file as UTF-8 and try again`);
  }
  const notes = new Map(roots.filter((r) => r.tag === 'NOTE' && r.xref).map((r) => [idOf(r.xref), r.value]));
  const people = [];
  const personIds = new Set();
  const families = [];
  const famIds = new Set();
  const adoptedBy = new Map(); // person id -> Set of family ids
  const childOf = new Map(); // person id -> Set of family ids from FAMC

  for (const r of roots.filter((x) => x.tag === 'INDI' && x.xref)) {
    const id = idOf(r.xref);
    if (personIds.has(id)) continue;
    personIds.add(id);
    const { name, given, surname } = readName(r);
    const sexValue = String(sub(r, 'SEX')?.value || '').trim().toUpperCase()[0];
    const birt = readEvent(r, ['BIRT', 'CHR', 'BAPM']);
    const deat = readEvent(r, ['DEAT', 'BURI', 'CREM']);
    const p = { id, name: name || given || surname || '' };
    if (given) p.given = given;
    if (surname) p.surname = surname;
    p.sex = sexValue === 'M' || sexValue === 'F' ? sexValue : 'U';
    if (birt?.date) p.born = birt.date;
    if (birt?.place) p.bornPlace = birt.place;
    if (deat) {
      if (deat.date) p.died = deat.date;
      if (deat.place) p.diedPlace = deat.place;
      if (!deat.date) p.living = false;
    }
    const noteNode = sub(r, 'NOTE');
    if (noteNode) {
      const ref = noteNode.value.match(/^@([^@]+)@$/);
      const t = ref ? notes.get(ref[1]) : noteNode.value;
      if (t && t.trim()) p.note = t.trim().replace(/\s*\n\s*/g, ' ');
    }
    for (const famc of subs(r, 'FAMC')) {
      const fid = idOf(famc.value);
      if (!childOf.has(id)) childOf.set(id, new Set());
      childOf.get(id).add(fid);
      const pedi = sub(famc, 'PEDI')?.value.trim().toLowerCase();
      if (pedi === 'adopted' || pedi === 'foster') {
        if (!adoptedBy.has(id)) adoptedBy.set(id, new Set());
        adoptedBy.get(id).add(fid);
      }
    }
    for (const adop of subs(r, 'ADOP')) {
      const famc = sub(adop, 'FAMC');
      if (famc) {
        const fid = idOf(famc.value);
        if (!adoptedBy.has(id)) adoptedBy.set(id, new Set());
        adoptedBy.get(id).add(fid);
        if (!childOf.has(id)) childOf.set(id, new Set());
        childOf.get(id).add(fid);
      }
    }
    people.push(p);
  }

  const famRecords = roots.filter((x) => x.tag === 'FAM' && x.xref);
  for (const r of famRecords) famIds.add(idOf(r.xref));
  let dropped = 0;
  for (const r of famRecords) {
    const id = idOf(r.xref);
    const partners = [sub(r, 'HUSB'), sub(r, 'WIFE')].map((n) => (n ? idOf(n.value) : null)).filter((x) => x && personIds.has(x));
    const kids = subs(r, 'CHIL').map((n) => idOf(n.value));
    for (const [pid, set] of childOf) if (set.has(id) && !kids.includes(pid)) kids.push(pid);
    const children = [];
    for (const k of kids) {
      if (!personIds.has(k)) dropped++;
      else if (!children.includes(k)) children.push(k);
    }
    if (!partners.length && !children.length) continue;
    if (!partners.length) {
      warnings.push(`family ${id} has children but no partner, so it is skipped`);
      continue;
    }
    const f = { id, partners };
    const adopted = children.filter((c) => adoptedBy.get(c)?.has(id));
    const born = children.filter((c) => !adopted.includes(c));
    if (born.length) f.children = born;
    if (adopted.length) f.adopted = adopted;
    const marr = readEvent(r, ['MARR']);
    if (marr?.date) f.married = marr.date;
    if (marr?.place) f.marriedPlace = marr.place;
    const div = readEvent(r, ['DIV']);
    if (div) f.divorced = div.date || true;
    const noteNode = sub(r, 'NOTE');
    if (noteNode && !/^@/.test(noteNode.value) && noteNode.value.trim()) f.note = noteNode.value.trim().replace(/\s*\n\s*/g, ' ');
    families.push(f);
  }
  if (dropped) warnings.push(`${dropped} child link${dropped === 1 ? '' : 's'} named a person who is not in the file and were skipped`);
  return { doc: { people, families }, warnings };
}
