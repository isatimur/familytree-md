// The family graph. Turns a validated document into lookups the layouts use:
// who the parents are, who the partners and children are, who is living.
// The privacy rule lives here, so no layout can show a hidden date by accident.

import { yearOf, shortDate, longDate, langDir } from './text.mjs';
import { labelsFor } from './labels.mjs';

/** A person with no death record counts as living when born within this many years. */
export const LIVING_YEARS = 110;

export function buildModel(doc, opts = {}) {
  const lang = opts.lang || doc.lang || 'en';
  const refYear = opts.refYear ?? new Date().getFullYear();
  const privacy = opts.privacy || doc.privacy || 'public';
  const details = opts.details || doc.details || 'dates';
  const labels = labelsFor(lang, opts.labels);
  const hide = privacy === 'hide-living';

  const people = new Map();
  doc.people.forEach((p, i) => {
    const name = String(p.name || [p.given, p.surname].filter(Boolean).join(' ') || '').replace(/\s+/g, ' ').trim();
    people.set(p.id, { ...p, name, sex: p.sex || 'U', index: i });
  });

  const families = new Map();
  (doc.families || []).forEach((f, i) => {
    const adopted = new Set(f.adopted || []);
    const kids = [...new Set([...(f.children || []), ...adopted])];
    families.set(f.id, { ...f, partners: [...f.partners], kids, adoptedSet: adopted, index: i });
  });

  const by = (id) => yearOf(people.get(id)?.born);
  const famsOf = new Map();
  const childOf = new Map();
  for (const f of families.values()) {
    for (const pid of f.partners) {
      if (!famsOf.has(pid)) famsOf.set(pid, []);
      famsOf.get(pid).push(f);
    }
    for (const c of f.kids) {
      if (!childOf.has(c)) childOf.set(c, []);
      childOf.get(c).push({ fam: f, adopted: f.adoptedSet.has(c) });
    }
  }
  for (const list of famsOf.values()) {
    list.sort((a, b) => (yearOf(a.married) ?? 99999) - (yearOf(b.married) ?? 99999) || a.index - b.index);
  }

  const model = {
    doc, lang, dir: langDir(lang), labels, people, families, famsOf, childOf, refYear, privacy, details, hide,
    labelKey: (k) => labels[k],

    isLiving(id) {
      const p = people.get(id);
      if (!p) return false;
      if (typeof p.living === 'boolean') return p.living;
      if (p.died !== undefined && p.died !== '') return false;
      const y = by(id);
      return y !== null && y > refYear - LIVING_YEARS;
    },
    isHidden(id) {
      return hide && model.isLiving(id);
    },

    /** The family that holds this person as a child: the birth family first. Null when unknown. */
    parentsOf(id) {
      const links = childOf.get(id);
      if (!links || !links.length) return null;
      const link = links.find((l) => !l.adopted) || links[0];
      const [a, b] = model.roles(link.fam);
      return { fam: link.fam, adopted: link.adopted, father: a, mother: b };
    },

    /** The two partner ids of a family in a steady order: men first, then women, then file order. */
    roles(fam) {
      const rank = (id) => (people.get(id)?.sex === 'M' ? 0 : people.get(id)?.sex === 'F' ? 1 : 2);
      const sorted = fam.partners.map((id, i) => ({ id, i })).sort((x, y) => rank(x.id) - rank(y.id) || x.i - y.i).map((x) => x.id);
      return [sorted[0] ?? null, sorted[1] ?? null];
    },

    /** Children of a family: by birth year when every year is known, else in the order listed. */
    childrenOf(fam) {
      const kids = fam.kids.map((id, i) => ({ id, adopted: fam.adoptedSet.has(id), i }));
      if (kids.every((k) => by(k.id) !== null)) kids.sort((a, b) => by(a.id) - by(b.id) || a.i - b.i);
      return kids;
    },

    partnerOf(fam, id) {
      return fam.partners.find((p) => p !== id) ?? null;
    },

    /** How a person shows on the chart. Hidden people show no dates, places or notes. */
    view(id) {
      const p = people.get(id);
      if (!p) return { id, name: labels.unknown, sex: 'U', hidden: false, life: '', place: '', unknown: true };
      const hidden = model.isHidden(id);
      const b = hidden ? '' : shortDate(p.born);
      const d = hidden ? '' : shortDate(p.died);
      let life = '';
      if (hidden) life = labels.living;
      else if (b && d) life = `${b}–${d}`;
      else if (b) life = `${labels.born} ${b}`;
      else if (d) life = `${labels.died} ${d}`;
      return {
        id, name: p.name || labels.unknown, sex: p.sex, hidden, living: model.isLiving(id), unknown: false,
        life, born: hidden ? '' : longDate(p.born || ''), died: hidden ? '' : longDate(p.died || ''),
        bornPlace: hidden ? '' : p.bornPlace || '', diedPlace: hidden ? '' : p.diedPlace || '',
        place: !hidden && details === 'places' ? p.bornPlace || '' : '',
        note: hidden ? '' : p.note || '', year: by(id),
      };
    },

    /** Marriage text for a family. Hidden when a hidden person is a partner. */
    marriage(fam) {
      if (fam.partners.some((id) => model.isHidden(id))) return { date: '', place: '', short: '', divorced: false };
      const date = longDate(fam.married || '');
      return {
        date, place: fam.marriedPlace || '', short: shortDate(fam.married || ''),
        divorced: Boolean(fam.divorced), divorcedDate: typeof fam.divorced === 'string' ? longDate(fam.divorced) : '',
      };
    },

    /** Everyone below a person, once each. */
    descendants(id) {
      const seen = new Set();
      const walk = (pid) => {
        for (const f of famsOf.get(pid) || []) for (const c of f.kids) if (!seen.has(c)) { seen.add(c); walk(c); }
      };
      walk(id);
      return seen;
    },

    /** Count of known ancestors within a number of generations. */
    ancestorCount(id, gens) {
      let n = 0;
      const walk = (pid, g) => {
        if (g >= gens) return;
        const par = model.parentsOf(pid);
        if (!par) return;
        for (const x of [par.father, par.mother]) if (x) { n++; walk(x, g + 1); }
      };
      walk(id, 1);
      return n;
    },

    /** The default focus person for a layout. */
    guessRoot(layout, gens = 5) {
      const ids = [...people.keys()];
      const score = (id) => (layout === 'descendant' ? model.descendants(id).size : model.ancestorCount(id, gens));
      let best = null;
      for (const id of ids) {
        const s = score(id);
        const y = by(id);
        if (!best || s > best.s) best = { id, s, y };
        else if (s === best.s) {
          if (layout === 'descendant' ? (y ?? 9999) < (best.y ?? 9999) : (y ?? -1) > (best.y ?? -1)) best = { id, s, y };
        }
      }
      return best?.id;
    },

    /** The family a group sheet shows. */
    pickFamily() {
      if (doc.family && families.has(doc.family)) return families.get(doc.family);
      if (doc.root && famsOf.get(doc.root)?.length) return famsOf.get(doc.root)[0];
      let best = null;
      for (const f of families.values()) if (!best || f.kids.length > best.kids.length) best = f;
      return best;
    },
  };
  return model;
}
