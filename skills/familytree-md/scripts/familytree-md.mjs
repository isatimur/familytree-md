#!/usr/bin/env node
// familytree-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LAYOUTS, DETAILS, generationRange } from './lib/validate.mjs';
import { renderChart, renderPreview } from './lib/render.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER, ORIENTATIONS } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';
import { decodeBytes, looksLikeGedcom, parseGedcom } from './lib/gedcom.mjs';

export const VERSION = '0.1.0';
// The smallest text on a printed chart, in points, before the CLI warns.
const MIN_READABLE_PT = 5.5;
const PREVIEW_THEMES = ['heirloom', 'botanical', 'branches'];

const HELP = `familytree-md ${VERSION}: a family tree chart to print, frame or share

Usage:
  familytree-md validate <family.json|family.ged>
  familytree-md render   <family.json|family.ged> [options] [--out chart.html]
  familytree-md preview  <family.json|family.ged> [--themes a,b,c|all] [--out previews.html]
  familytree-md convert  <family.ged> [--out family.json]      GEDCOM 5.5.1 to people JSON
  familytree-md pdf      <chart.html> [--out chart.pdf]         (needs Playwright)
  familytree-md themes [--json]
  familytree-md help | --version

Render options:
  --layout ${LAYOUTS.join('|')}     (default descendant)
  --theme ${THEME_IDS.join('|')}     (default ${DEFAULT_THEME})
  --paper ${PAPER_IDS.join('|')}              (default ${DEFAULT_PAPER}); --orientation ${ORIENTATIONS.join('|')}
  --root <person id>   the person the chart starts from
  --generations <n>    descendants 2-10, pedigree and fan 3-7
  --family <id>        the family for the group sheet
  --details ${DETAILS.join('|')}   what each box shows below the name
  --hide-living        hide dates, places and notes of living people
  --web                write the pan and zoom web version
  --title "<text>"     override the title (useful for GEDCOM files)
  --no-webfonts        do not link Google Fonts; use local fonts only

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'hide-living', 'show-living', 'web']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

/** Read a JSON or GEDCOM file into a document. Warnings from GEDCOM go to stderr. */
export function readDoc(file, { title } = {}) {
  if (!file) throw new UsageError('Missing the family file (JSON or GEDCOM).');
  let buf;
  try {
    buf = fs.readFileSync(file);
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  const text = decodeBytes(buf);
  if (/\.(ged|gedcom)$/i.test(file) || looksLikeGedcom(text)) {
    const { doc, warnings } = parseGedcom(text);
    for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
    return { title: title || 'Family tree', ...doc };
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}. For a GEDCOM file, use the .ged extension.`);
  }
}

/** Read, apply command-line overrides, validate, and print warnings; throw with every error listed. */
function checked(file, args) {
  const doc = readDoc(file, { title: typeof args.title === 'string' ? args.title : undefined });
  if (doc && typeof doc === 'object' && !Array.isArray(doc)) {
    if (typeof args.title === 'string') doc.title = args.title;
    if (args.generations !== undefined) {
      const n = Number(args.generations);
      doc.generations = Number.isFinite(n) ? n : args.generations;
    }
  }
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: tree.json -> tree.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.(json|ged|gedcom)$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

function renderOptions(args, doc) {
  const opts = {
    layout: option(args.layout, LAYOUTS, 'layout'),
    theme: option(args.theme, THEME_IDS, 'theme'),
    paper: option(args.paper, PAPER_IDS, 'paper'),
    orientation: option(args.orientation, ORIENTATIONS, 'orientation'),
    details: option(args.details, DETAILS, 'details'),
    webfonts: !args['no-webfonts'],
  };
  if (args.root !== undefined) {
    if (typeof args.root !== 'string' || !doc.people.some((p) => p.id === args.root)) throw new UsageError(`--root needs the id of a person in the file (for example "${doc.people[0].id}")`);
    opts.root = args.root;
  }
  if (args.family !== undefined) {
    if (typeof args.family !== 'string' || !(doc.families || []).some((f) => f.id === args.family)) throw new UsageError('--family needs the id of a family in the file');
    doc.family = args.family;
  }
  if (args['hide-living'] && args['show-living']) throw new UsageError('Use --hide-living or --show-living, not both.');
  if (args['hide-living']) opts.privacy = 'hide-living';
  if (args['show-living']) opts.privacy = 'public';
  const layout = opts.layout || doc.layout || 'descendant';
  if (doc.generations !== undefined) {
    const [lo, hi] = generationRange(layout);
    if (doc.generations < lo || doc.generations > hi) throw new UsageError(`--generations needs a whole number from ${lo} to ${hi} for the ${layout} layout`);
  }
  return opts;
}

function report(info, out, theme) {
  const paper = PAPERS[info.paper]?.label || info.paper;
  process.stdout.write(`wrote ${out}: ${info.layout} chart, theme ${theme}, ${paper} ${info.orientation}, ${info.shown} of ${info.total} people shown\n`);
  if (info.minPt < MIN_READABLE_PT) {
    process.stderr.write(`warning: the smallest text prints at ${info.minPt} pt. Use a larger paper (--paper a2), fewer --generations, or start from another person with --root.\n`);
  }
  if (info.shown < info.total && info.layout !== 'group') {
    process.stderr.write(`note: ${info.total - info.shown} people are not on this chart (other branches or beyond the generation limit). Use --root to start elsewhere.\n`);
  }
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  switch (cmd) {
    case 'validate': {
      const doc = checked(file, args);
      process.stdout.write(`ok: ${file} is valid (${doc.people.length} people, ${(doc.families || []).length} families)\n`);
      return;
    }
    case 'convert': {
      if (!file) throw new UsageError('Missing the GEDCOM file.');
      const doc = readDoc(file, { title: typeof args.title === 'string' ? args.title : undefined });
      if (!Array.isArray(doc.people)) throw new Error(`${file} is not a GEDCOM file, so there is nothing to convert`);
      const { errors, warnings } = validate(doc);
      for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
      if (errors.length) throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.json');
      write(out, JSON.stringify(doc, null, 2) + '\n');
      process.stdout.write(`wrote ${out}: ${doc.people.length} people, ${doc.families.length} families\n`);
      return;
    }
    case 'render': {
      const doc = checked(file, args);
      const opts = renderOptions(args, doc);
      opts.web = Boolean(args.web);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, opts.web ? '-web.html' : '.html');
      const { html, info } = renderChart(doc, opts);
      write(out, html);
      report({ ...info, paper: opts.paper || doc.paper || DEFAULT_PAPER, total: doc.people.length }, out, opts.theme || doc.theme || DEFAULT_THEME);
      return;
    }
    case 'preview': {
      const doc = checked(file, args);
      const opts = renderOptions(args, doc);
      let themes = PREVIEW_THEMES;
      if (typeof args.themes === 'string') themes = args.themes === 'all' ? THEME_IDS : args.themes.split(',').map((s) => s.trim()).filter(Boolean);
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      const { html } = renderPreview(doc, { ...opts, themes });
      write(out, html);
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
