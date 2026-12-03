// Branches: a bold graphic poster. White sheet, heavy condensed type, and one
// saturated colour for each branch of the family, carried from the grandparents
// down to the youngest cousin along thick rounded lines.

import { mix, inkOn, n2 } from './util.mjs';

const INK = '#0f0f12';
const PALETTE = ['#ff4b2b', '#00a99d', '#ffb400', '#6c3cff', '#ff3f8e', '#1fa85a', '#1d6bff'];
const SANS = '"Archivo","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans JP",sans-serif';
const MONO = '"DM Mono","SF Mono",Menlo,Consolas,"Noto Sans Arabic",monospace';

export default {
  id: 'branches',
  label: 'Branches',
  mood: 'Bold graphic poster: heavy condensed type, one saturated colour per branch of the family.',
  fonts: ['Archivo:wdth,wght@62..125,400..900', 'DM+Mono:wght@400;500', 'Noto+Sans+Arabic:wght@400;700'],
  widthK: 0.95,
  titleK: 0.86,
  inset: 12.5,
  titleAlign: 'start',
  titleSize: 15,
  subSize: 4,
  headTop: 7.5,
  headGap: 6.5,
  footGap: 1,
  footBase: 1,
  edgeRadius: 5,
  palette: PALETTE,

  box(b, ctx) {
    const { x, y, w, h } = b;
    const rx = ctx.sex === 'F' ? Math.min(h / 2, 6.5) : 1.4;
    return `<rect class="box" x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(rx)}"/>`;
  },

  sector({ gen, branch }) {
    const fill = mix(PALETTE[branch % PALETTE.length], '#ffffff', Math.min(0.5, (gen - 2) * 0.085));
    return { fill, ink: inkOn(fill, INK, '#ffffff') };
  },

  frame({ W, H, k }) {
    const bar = 5.5 * k;
    const seg = W / PALETTE.length;
    const blocks = PALETTE.map((c, i) => `<rect x="${n2(i * seg)}" y="0" width="${n2(seg + 0.05)}" height="${n2(bar)}" style="fill:${c}"/>`).join('');
    return `<g class="frame">${blocks}<rect class="base" x="${n2(12.5 * k)}" y="${n2(H - 10.5 * k)}" width="${n2(W - 25 * k)}" height="${n2(0.7 * k)}"/></g>`;
  },

  css: `
.theme-branches .paper{fill:#ffffff}
.theme-branches .frame .base{fill:${INK}}
.theme-branches .t-title{font-family:${SANS};font-weight:900;font-stretch:72%;letter-spacing:-.01em;text-transform:uppercase;fill:${INK}}
.theme-branches .t-sub{font-family:${MONO};font-weight:500;letter-spacing:.04em;fill:${INK}}
.theme-branches .t-legend{font-family:${MONO};fill:#5b5f68}
.theme-branches .t-foot{font-family:${MONO};font-weight:500;fill:${INK}}
.theme-branches .edge{fill:none;stroke:var(--b,${INK});stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.theme-branches .e-marriage{stroke:${INK};stroke-width:1.1}
.theme-branches .e-adopted{stroke-dasharray:.1 2.6;stroke-width:1.6}
.theme-branches .box{fill:var(--b,${INK});stroke:none}
.theme-branches .gen-1 .box{fill:${INK}}
.theme-branches .role-spouse .box{fill:#fff;stroke:var(--b,${INK});stroke-width:1}
.theme-branches .role-ref .box{fill:#fff;stroke:var(--b,${INK});stroke-width:.8;stroke-dasharray:1.5 1.2}
.theme-branches .role-unknown .box{fill:none;stroke:#b5b8c0;stroke-width:.6;stroke-dasharray:1.2 1.4}
.theme-branches .t-name{font-family:${SANS};font-weight:800;font-stretch:88%;fill:var(--bi,#fff)}
.theme-branches .t-life{font-family:${MONO};font-weight:400;fill:var(--bi,#fff);opacity:.88}
.theme-branches .t-place{font-family:${SANS};font-weight:500;fill:var(--bi,#fff);opacity:.8}
.theme-branches .gen-1 .t-name{fill:#fff}
.theme-branches .gen-1 .t-life,.theme-branches .gen-1 .t-place{fill:#fff}
.theme-branches .role-spouse .t-name,.theme-branches .role-ref .t-name{fill:${INK}}
.theme-branches .role-spouse .t-life,.theme-branches .role-spouse .t-place,.theme-branches .role-ref .t-life{fill:#4a4e57}
.theme-branches .role-unknown .t-name{fill:#8b8f98;font-weight:600}
.theme-branches .t-more{font-family:${MONO};font-weight:500;fill:${INK}}
.theme-branches .mlabel{font-family:${MONO};fill:${INK};paint-order:stroke;stroke:#fff;stroke-width:1;stroke-linejoin:round}
.theme-branches .badge circle{fill:${INK};stroke:#fff;stroke-width:.6}
.theme-branches .badge-n{font-family:${MONO};font-weight:500;fill:#fff}
.theme-branches .wedge{stroke:#fff;stroke-width:1.1;stroke-linejoin:round}
.theme-branches .sector.role-unknown .wedge{fill:none;stroke:#c9ccd3;stroke-width:.5;stroke-dasharray:1 1.2}
.theme-branches .sector.adopted .wedge{stroke:${INK};stroke-dasharray:2 1.2}
.theme-branches .fan-name{font-family:${SANS};font-weight:800;font-stretch:88%;fill:var(--ink)}
.theme-branches .fan-life{font-family:${MONO};fill:var(--ink);opacity:.88}
.theme-branches .disc{fill:${INK}}
.theme-branches .fan-root-name{font-family:${SANS};font-weight:900;font-stretch:80%;text-transform:uppercase;fill:#fff}
.theme-branches .fan-root-life{font-family:${MONO};fill:#d6d8de}
.theme-branches .g-head{fill:${INK}}
.theme-branches .g-role{font-family:${MONO};font-weight:500;letter-spacing:.16em;fill:#fff}
.theme-branches .g-panel{fill:#f3f3f1}
.theme-branches .g-name{font-family:${SANS};font-weight:900;font-stretch:78%;text-transform:uppercase;fill:${INK}}
.theme-branches .g-label{font-family:${MONO};fill:#5b5f68}
.theme-branches .g-value{font-family:${SANS};font-weight:600;font-stretch:92%;fill:${INK}}
.theme-branches .g-hair{stroke:#d3d4d8;stroke-width:.22}
.theme-branches .g-strip{fill:${PALETTE[0]}}
.theme-branches .g-strip-text{font-family:${SANS};font-weight:700;fill:#fff}
.theme-branches .g-role-dark{font-family:${MONO};font-weight:500;letter-spacing:.16em;fill:${INK}}
.theme-branches .g-th{fill:${INK}}
.theme-branches .g-thtext{font-family:${MONO};font-weight:500;letter-spacing:.1em;fill:#fff}
.theme-branches .g-zebra{fill:#f3f3f1}
.theme-branches .g-num{font-family:${SANS};font-weight:900;fill:${PALETTE[0]}}
.theme-branches .g-cname{font-family:${SANS};font-weight:800;font-stretch:90%;fill:${INK}}
.theme-branches .g-sex{font-family:${SANS};fill:${PALETTE[3]}}
.theme-branches .g-cell{font-family:${MONO};fill:${INK}}
.theme-branches .g-cell-sub{font-family:${SANS};fill:#5b5f68}
.theme-branches .g-body{fill:none}
.theme-branches .g-rule{stroke:${INK};stroke-width:.7}
`,
};
