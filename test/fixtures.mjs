// A seeded generator of messy families for the layout tests: several marriages,
// half-siblings, adopted children, partners nobody knows, long names, other scripts.

/** mulberry32: small, fast, deterministic. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GIVEN = ['Ana', 'Bruno', 'Clara', 'Diogo', 'Eva', 'Filipe', 'Graça', 'Hugo', 'Inês', 'João', 'Maria da Conceição', 'Mohammed', 'Nadia', 'Olof', 'Åsa', '太郎', 'مريم', 'Александр'];
const FAMILY = ['Silva', 'Oliveira', 'de Albuquerque Menezes e Castelo Branco', 'Lindqvist', 'Tamm', 'المصري', '田中', 'Иванов', "O'Brien", 'Ng'];

/** A random family of exactly n people. Every person has a birth year later than their parents'. */
export function randomFamily(seed, n) {
  const r = rng(seed);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const people = [];
  const families = [];
  const gens = new Map();
  const famCount = new Map();
  const add = (gen, sexBias) => {
    const id = `p${people.length + 1}`;
    const sex = r() < sexBias ? 'M' : 'F';
    people.push({ id, name: `${pick(GIVEN)} ${pick(FAMILY)}`, sex, born: String(1800 + gen * 27 + Math.floor(r() * 10)), bornPlace: pick(['Braga', 'Tartu', 'Cairo', 'Leeds']) });
    gens.set(id, gen);
    return id;
  };
  add(0, 0.5);
  let guard = 0;
  while (people.length < n && guard++ < n * 50) {
    const parent = people[Math.floor(r() * people.length)];
    const gen = gens.get(parent.id);
    if (gen >= 7 || (famCount.get(parent.id) || 0) >= 3) continue;
    const room = n - people.length;
    const partner = r() < 0.75 && room > 1 ? add(gen, parent.sex === 'M' ? 0 : 1) : null;
    const left = n - people.length;
    const kids = [];
    const adopted = [];
    const count = Math.min(left, Math.floor(r() * 5));
    for (let i = 0; i < count; i++) {
      const kid = add(gen + 1, 0.5);
      (r() < 0.1 ? adopted : kids).push(kid);
    }
    famCount.set(parent.id, (famCount.get(parent.id) || 0) + 1);
    const fam = { id: `f${families.length + 1}`, partners: partner ? [parent.id, partner] : [parent.id] };
    if (r() < 0.6) fam.married = String(1800 + gen * 27 + 20 + Math.floor(r() * 5));
    if (kids.length) fam.children = kids;
    if (adopted.length) fam.adopted = adopted;
    if (!partner && !kids.length && !adopted.length) continue;
    families.push(fam);
  }
  return { title: `Random ${seed}`, people, families };
}
