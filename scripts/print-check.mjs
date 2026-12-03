// Prove the print layout: render every example in every theme on every paper,
// print each to PDF in Chromium, and require:
//   - exactly one page;
//   - every line of text inside its box (boxes) or inside its arc (fan chart);
//   - text at a readable size on the paper the example names.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadPlaywright, countPdfPages } from './load-playwright.mjs';
import { renderChart } from '../skills/familytree-md/scripts/lib/render.mjs';
import { validate } from '../skills/familytree-md/scripts/lib/validate.mjs';
import { parseGedcom } from '../skills/familytree-md/scripts/lib/gedcom.mjs';
import { PAPER_IDS } from '../skills/familytree-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/familytree-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// The smallest text, in points, on the paper the example names; on any other paper it only has to exist.
const MIN_PT_OWN_PAPER = 4.5;
const MIN_PT_ANY = 2;
const SLACK = 0.35; // mm of rounding between the estimate and the real font

const files = readdirSync(path.join(root, 'examples')).filter((f) => /\.(json|ged)$/.test(f)).sort();
if (!files.length) throw new Error('no examples to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of files) {
  const text = readFileSync(path.join(root, 'examples', file), 'utf8');
  const doc = file.endsWith('.ged') ? { title: 'Tamm', ...parseGedcom(text).doc } : JSON.parse(text);
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const own = doc.paper || 'a3';
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const name = `${path.basename(file).replace(/\.\w+$/, '')}-${theme}-${paper}`;
      const html = path.join(outDir, `${name}.html`);
      const { info } = (() => {
        const r = renderChart(doc, { theme, paper });
        writeFileSync(html, r.html);
        return r;
      })();
      await page.goto(pathToFileURL(html).href, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.emulateMedia({ media: 'print' });
      const probe = await page.evaluate((slack) => {
        const out = { loose: [], arcs: [], sheet: 0 };
        const svg = document.querySelector('svg.ft');
        for (const g of svg.querySelectorAll('g.person[data-box]')) {
          const [x, y, w, h] = g.dataset.box.split(',').map(Number);
          for (const t of g.querySelectorAll('text')) {
            const b = t.getBBox();
            if (b.x < x - slack || b.x + b.width > x + w + slack || b.y < y - slack || b.y + b.height > y + h + slack) {
              out.loose.push(`${t.textContent} (${(b.width).toFixed(1)} wide in ${w})`);
            }
          }
        }
        for (const tp of svg.querySelectorAll('textPath[data-len]')) {
          const len = Number(tp.dataset.len);
          const real = tp.getComputedTextLength();
          if (real > len + slack) out.arcs.push(`${tp.textContent} (${real.toFixed(1)} > ${len})`);
        }
        out.sheet = svg.getBoundingClientRect().width;
        return out;
      }, SLACK);
      const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
      await page.emulateMedia({ media: 'screen' });
      const pages = countPdfPages(pdf);
      const minOk = info.minPt >= (paper === own ? MIN_PT_OWN_PAPER : MIN_PT_ANY);
      const ok = pages === 1 && !probe.loose.length && !probe.arcs.length && minOk;
      total++;
      if (!ok) failures++;
      const why = [probe.loose.length && `text outside box: ${probe.loose.slice(0, 2).join('; ')}`, probe.arcs.length && `text past arc: ${probe.arcs.slice(0, 2).join('; ')}`, !minOk && 'text too small'].filter(Boolean).join(' | ');
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page${pages === 1 ? '' : 's'}, ${info.orientation}, smallest ${info.minPt} pt${why ? ` (${why})` : ''}`);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print on one page with text inside its boxes (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
