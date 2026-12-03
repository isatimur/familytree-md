// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html       the print page, in the example's own theme
//   site/examples/<example>-web.html   the same chart with pan and zoom
//   site/shots/<example>.jpg           a screenshot of the sheet
//   site/sitemap.xml                   the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderChart } from '../skills/familytree-md/scripts/lib/render.mjs';
import { validate } from '../skills/familytree-md/scripts/lib/validate.mjs';
import { parseGedcom } from '../skills/familytree-md/scripts/lib/gedcom.mjs';

const SITE_URL = 'https://isatimur.github.io/familytree-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const files = readdirSync(path.join(root, 'examples')).filter((f) => /\.(json|ged)$/.test(f)).sort();
const pages = [];
for (const file of files) {
  const name = file.replace(/\.\w+$/, '');
  const text = readFileSync(path.join(root, 'examples', file), 'utf8');
  const doc = file.endsWith('.ged') ? { title: 'The Tamm family', ...parseGedcom(text).doc } : JSON.parse(text);
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const print = path.join(exDir, `${name}.html`);
  writeFileSync(print, renderChart(doc).html);
  pages.push({ out: print, name, shot: !file.endsWith('.ged') });
  if (!file.endsWith('.ged')) {
    const web = path.join(exDir, `${name}-web.html`);
    writeFileSync(web, renderChart(doc, { web: true }).html);
    pages.push({ out: web, name: `${name}-web`, shot: false });
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 1000 }, deviceScaleFactor: 1.6 });
  for (const p of pages.filter((x) => x.shot)) {
    await page.goto(pathToFileURL(p.out).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const box = await (await page.$('.sheet')).boundingBox();
    const target = path.join(shotDir, `${p.name}.jpg`);
    await (await page.$('.sheet')).screenshot({ path: target, type: 'jpeg', quality: 84 });
    console.log(`shot site/shots/${p.name}.jpg ${Math.round(box.width)}x${Math.round(box.height)}`);
  }
  await browser.close();
}
