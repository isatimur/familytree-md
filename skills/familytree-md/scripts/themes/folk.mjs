// Folk: a Scandinavian festival poster. Deep indigo ground, cream cards, red and
// mustard, a stitched star border. Stars mark the corners and the middle of each side.

import { mix, inkOn, n2 } from './util.mjs';

const NAVY = '#1b2650';
const RED = '#d8344a';
const MUSTARD = '#eab04a';
const SKY = '#86b8de';
const CREAM = '#f6efdd';
const PALETTE = [RED, MUSTARD, SKY, '#ecd9b8'];
const SANS = '"Work Sans","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans JP",sans-serif';
const DISPLAY = '"Young Serif","Work Sans",Georgia,"Noto Naskh Arabic",serif';

/** A star with `points` points, outer radius r, inner radius r*ratio. */
function star(cx, cy, r, ratio = 0.46, points = 8) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const rr = i % 2 ? r * ratio : r;
    pts.push(`${n2(cx + Math.cos(a) * rr)} ${n2(cy + Math.sin(a) * rr)}`);
  }
  return `M${pts.join('L')}Z`;
}

const diamond = (cx, cy, s) => `M${n2(cx)} ${n2(cy - s)}L${n2(cx + s)} ${n2(cy)}L${n2(cx)} ${n2(cy + s)}L${n2(cx - s)} ${n2(cy)}Z`;

export default {
  id: 'folk',
  label: 'Folk',
  mood: 'Scandinavian poster: indigo ground, cream cards, red and mustard, a stitched star border.',
  fonts: ['Young+Serif', 'Work+Sans:wght@400;500;600;700', 'Noto+Sans+Arabic:wght@400;600'],
  widthK: 1.02,
  titleK: 1.1,
  inset: 17,
  titleAlign: 'middle',
  titleSize: 10,
  subSize: 3.7,
  headTop: 2.5,
  headGap: 7,
  footGap: 1,
  footBase: 1.5,
  edgeRadius: 0,
  palette: PALETTE,

  box(b) {
    const { x, y, w, h } = b;
    return `<rect class="box" x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="1.1"/><path class="bar" d="M${n2(x + 1.1)} ${n2(y)}H${n2(x + w - 1.1)}Q${n2(x + w)} ${n2(y)} ${n2(x + w)} ${n2(y + 1.1)}V${n2(y + 1.9)}H${n2(x)}V${n2(y + 1.1)}Q${n2(x)} ${n2(y)} ${n2(x + 1.1)} ${n2(y)}Z"/><rect class="stitch" x="${n2(x + 1)}" y="${n2(y + 2.9)}" width="${n2(w - 2)}" height="${n2(h - 3.9)}" rx=".6"/>`;
  },

  sector({ gen, branch }) {
    const fill = mix(PALETTE[branch % PALETTE.length], CREAM, Math.min(0.55, (gen - 2) * 0.09));
    return { fill, ink: inkOn(fill, NAVY, '#ffffff') };
  },

  frame({ W, H, k, headEnd, align }) {
    const a = 5 * k;
    const b = 10 * k;
    const m = 7.5 * k;
    const s = 1.25 * k;
    const step = 3.3 * k;
    const red = [];
    const gold = [];
    const run = (x1, y1, dx, dy, len) => {
      const n = Math.max(1, Math.floor(len / step));
      const gapAdj = len / n;
      for (let i = 0; i <= n; i++) {
        const cx = x1 + dx * gapAdj * i;
        const cy = y1 + dy * gapAdj * i;
        (i % 2 ? gold : red).push(diamond(cx, cy, i % 2 ? s * 0.78 : s));
      }
    };
    const c = 6.2 * k;
    run(m + c, m, 1, 0, W - 2 * m - 2 * c);
    run(m + c, H - m, 1, 0, W - 2 * m - 2 * c);
    run(m, m + c, 0, 1, H - 2 * m - 2 * c);
    run(W - m, m + c, 0, 1, H - 2 * m - 2 * c);
    const corners = [[m, m], [W - m, m], [m, H - m], [W - m, H - m]];
    const mids = [[W / 2, m], [W / 2, H - m], [m, H / 2], [W - m, H / 2]];
    const cornerStars = corners.map(([x, y]) => `<path class="star-r" d="${star(x, y, 5.2 * k)}"/><path class="star-y" d="${star(x, y, 3 * k, 0.5)}"/><circle class="dot-c" cx="${n2(x)}" cy="${n2(y)}" r="${n2(0.9 * k)}"/>`).join('');
    const midStars = mids.map(([x, y]) => `<path class="star-y" d="${star(x, y, 3.3 * k)}"/><circle class="dot-n" cx="${n2(x)}" cy="${n2(y)}" r="${n2(1 * k)}"/>`).join('');
    const sprig =
      align === 'middle'
        ? `<g class="sprig"><path class="star-r" d="${star(W / 2, headEnd - 3.2 * k, 2.2 * k)}"/><path class="star-y" d="${star(W / 2 - 9 * k, headEnd - 3.2 * k, 1.5 * k)}"/><path class="star-y" d="${star(W / 2 + 9 * k, headEnd - 3.2 * k, 1.5 * k)}"/><path class="stem" d="M${n2(W / 2 - 30 * k)} ${n2(headEnd - 3.2 * k)}H${n2(W / 2 - 12 * k)}M${n2(W / 2 + 12 * k)} ${n2(headEnd - 3.2 * k)}H${n2(W / 2 + 30 * k)}"/></g>`
        : '';
    return `<g class="frame">
<rect class="rule" x="${n2(a)}" y="${n2(a)}" width="${n2(W - 2 * a)}" height="${n2(H - 2 * a)}" style="stroke-width:${n2(0.3 * k)}px"/>
<rect class="rule" x="${n2(b)}" y="${n2(b)}" width="${n2(W - 2 * b)}" height="${n2(H - 2 * b)}" style="stroke-width:${n2(0.3 * k)}px"/>
<path class="d-red" d="${red.join('')}"/><path class="d-gold" d="${gold.join('')}"/>
${midStars}${cornerStars}${sprig}
</g>`;
  },

  css: `
.theme-folk .paper{fill:${NAVY}}
.theme-folk .frame .rule{fill:none;stroke:${CREAM}}
.theme-folk .frame .d-red{fill:${RED}}
.theme-folk .frame .d-gold{fill:${MUSTARD}}
.theme-folk .frame .star-r{fill:${RED};stroke:${NAVY};stroke-width:.9}
.theme-folk .frame .star-y{fill:${MUSTARD};stroke:${NAVY};stroke-width:.6}
.theme-folk .frame .dot-c{fill:${CREAM}}
.theme-folk .frame .dot-n{fill:${NAVY}}
.theme-folk .frame .stem{fill:none;stroke:${CREAM};stroke-width:.5}
.theme-folk .t-title{font-family:${DISPLAY};font-weight:400;letter-spacing:.005em;fill:${CREAM}}
.theme-folk .t-sub{font-family:${SANS};font-weight:600;letter-spacing:.16em;text-transform:uppercase;fill:${MUSTARD}}
.theme-folk .t-legend{font-family:${SANS};fill:#aeb8dc}
.theme-folk .t-foot{font-family:${SANS};font-weight:600;letter-spacing:.14em;text-transform:uppercase;fill:${CREAM}}
.theme-folk .edge{fill:none;stroke:#f0e6cf;stroke-width:.6;stroke-linejoin:round}
.theme-folk .e-marriage{stroke:${MUSTARD};stroke-width:.9}
.theme-folk .e-adopted{stroke-dasharray:.6 1.5;stroke-linecap:round;stroke-width:.9}
.theme-folk .box{fill:${CREAM}}
.theme-folk .bar{fill:#b9bdd0}
.theme-folk .sex-f .bar{fill:${RED}}
.theme-folk .sex-m .bar{fill:${MUSTARD}}
.theme-folk .stitch{fill:none;stroke:${NAVY};stroke-width:.22;stroke-dasharray:.9 .8;opacity:.45}
.theme-folk .gen-1 .box{fill:#f3d58e}
.theme-folk .role-ref .box{fill:#d8d4c6}
.theme-folk .role-unknown .box{fill:none;stroke:#8f9bcc;stroke-width:.3;stroke-dasharray:1.2 1.4}
.theme-folk .role-unknown .bar,.theme-folk .role-unknown .stitch{display:none}
.theme-folk .role-unknown .t-name{fill:#aeb8dc;font-style:italic}
.theme-folk .t-name{font-family:${SANS};font-weight:600;fill:${NAVY}}
.theme-folk .t-life{font-family:${SANS};font-weight:500;fill:#9b2638}
.theme-folk .t-place{font-family:${SANS};fill:#4d5886}
.theme-folk .t-more{font-family:${SANS};font-weight:600;fill:${MUSTARD}}
.theme-folk .mlabel{font-family:${SANS};font-weight:600;fill:${MUSTARD};paint-order:stroke;stroke:${NAVY};stroke-width:1;stroke-linejoin:round}
.theme-folk .badge circle{fill:${MUSTARD};stroke:${NAVY};stroke-width:.5}
.theme-folk .badge-n{font-family:${SANS};font-weight:700;fill:${NAVY}}
.theme-folk .wedge{stroke:${NAVY};stroke-width:.9;stroke-linejoin:round}
.theme-folk .sector.role-unknown .wedge{fill:none;stroke:#5a679c;stroke-dasharray:1 1.2;stroke-width:.4}
.theme-folk .sector.adopted .wedge{stroke:${CREAM};stroke-dasharray:2 1.2}
.theme-folk .fan-name{font-family:${SANS};font-weight:600;fill:var(--ink)}
.theme-folk .fan-life{font-family:${SANS};font-weight:500;fill:var(--ink);opacity:.82}
.theme-folk .disc{fill:${CREAM};stroke:${MUSTARD};stroke-width:1.1}
.theme-folk .fan-root-name{font-family:${DISPLAY};fill:${NAVY}}
.theme-folk .fan-root-life{font-family:${SANS};font-weight:500;fill:#9b2638}
.theme-folk .g-head{fill:${RED}}
.theme-folk .g-role{font-family:${SANS};font-weight:700;letter-spacing:.2em;fill:${CREAM}}
.theme-folk .g-panel{fill:${CREAM}}
.theme-folk .g-name{font-family:${DISPLAY};fill:${NAVY}}
.theme-folk .g-label{font-family:${SANS};font-weight:600;letter-spacing:.08em;text-transform:uppercase;fill:#9b2638}
.theme-folk .g-value{font-family:${SANS};font-weight:500;fill:${NAVY}}
.theme-folk .g-hair{stroke:#c9c2ab;stroke-width:.22}
.theme-folk .g-strip{fill:${MUSTARD}}
.theme-folk .g-strip-text{font-family:${SANS};font-weight:600;fill:${NAVY}}
.theme-folk .g-role-dark{font-family:${SANS};font-weight:700;letter-spacing:.2em;fill:${MUSTARD}}
.theme-folk .g-body{fill:${CREAM}}
.theme-folk .g-th{fill:${NAVY};stroke:${CREAM};stroke-width:.3}
.theme-folk .g-thtext{font-family:${SANS};font-weight:700;letter-spacing:.14em;text-transform:uppercase;fill:${MUSTARD}}
.theme-folk .g-zebra{fill:#e8dfc4}
.theme-folk .g-num{font-family:${DISPLAY};fill:#9b2638}
.theme-folk .g-cname{font-family:${SANS};font-weight:600;fill:${NAVY}}
.theme-folk .g-sex{font-family:${SANS};fill:#9b2638}
.theme-folk .g-cell{font-family:${SANS};font-weight:500;fill:${NAVY}}
.theme-folk .g-cell-sub{font-family:${SANS};fill:#4d5886}
.theme-folk .g-rule{stroke:${CREAM};stroke-width:.5}
`,
};
