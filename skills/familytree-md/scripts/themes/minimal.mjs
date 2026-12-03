// Minimal: a Swiss gallery print. White sheet, one blue, hairlines, mono dates.
// The title sits hard left. Crop marks stand in for a frame.

import { n2 } from './util.mjs';

const INK = '#101114';
const BLUE = '#1f3cff';
const GREY = '#8b919b';
const LINE = '#c5c9d1';
const SANS = '"Hanken Grotesk","Helvetica Neue",Helvetica,Arial,"Noto Sans Arabic","Noto Sans JP",sans-serif';
const MONO = '"IBM Plex Mono","SF Mono",Menlo,Consolas,"Noto Sans Arabic",monospace';

export default {
  id: 'minimal',
  label: 'Minimal',
  mood: 'Swiss gallery print: white sheet, hairlines, one blue, mono dates, title set hard left.',
  fonts: ['Hanken+Grotesk:wght@400;500;600;700;800', 'IBM+Plex+Mono:wght@400;500', 'Noto+Sans+Arabic:wght@400;600'],
  widthK: 1.12,
  titleK: 1.12,
  inset: 14,
  titleAlign: 'start',
  titleSize: 12.5,
  subSize: 3.9,
  headTop: 3,
  headGap: 5,
  footGap: 1,
  footBase: 1,
  edgeRadius: 0,
  palette: null,

  box(b) {
    const { x, y, w, h } = b;
    return `<rect class="box" x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}"/><rect class="tick" x="${n2(x)}" y="${n2(y)}" width="1.3" height="${n2(h)}"/>`;
  },

  frame({ W, H, k }) {
    const m = 8 * k;
    const l = 4.5 * k;
    const mark = (x, y, dx, dy) => `M${n2(x + dx * l)} ${n2(y)}H${n2(x)}V${n2(y + dy * l)}`;
    return `<g class="frame"><path class="crop" d="${mark(m, m, 1, 1)}${mark(W - m, m, -1, 1)}${mark(m, H - m, 1, -1)}${mark(W - m, H - m, -1, -1)}" style="stroke-width:${n2(0.25 * k)}px"/><rect class="accent" x="${n2(14 * k)}" y="${n2(14 * k)}" width="${n2(9 * k)}" height="${n2(1.4 * k)}"/></g>`;
  },

  css: `
.theme-minimal .paper{fill:#ffffff}
.theme-minimal .frame .crop{fill:none;stroke:${INK}}
.theme-minimal .frame .accent{fill:${BLUE}}
.theme-minimal .t-title{font-family:${SANS};font-weight:800;letter-spacing:-.025em;fill:${INK}}
.theme-minimal .t-sub{font-family:${MONO};font-weight:400;letter-spacing:.01em;fill:${BLUE}}
.theme-minimal .t-legend{font-family:${MONO};fill:${GREY}}
.theme-minimal .t-foot{font-family:${MONO};fill:${INK}}
.theme-minimal .edge{fill:none;stroke:#9aa0ab;stroke-width:.28}
.theme-minimal .e-marriage{stroke:${INK};stroke-width:.4}
.theme-minimal .e-adopted{stroke-dasharray:1.4 1.1}
.theme-minimal .box{fill:#fff;stroke:${LINE};stroke-width:.3}
.theme-minimal .tick{fill:${GREY}}
.theme-minimal .sex-m .tick{fill:${INK}}
.theme-minimal .sex-f .tick{fill:${BLUE}}
.theme-minimal .gen-1 .box{fill:${INK};stroke:${INK}}
.theme-minimal .gen-1 .t-name{fill:#fff}
.theme-minimal .gen-1 .t-life,.theme-minimal .gen-1 .t-place{fill:#c9ccd4}
.theme-minimal .gen-1 .tick{fill:${BLUE}}
.theme-minimal .role-ref .box{stroke-dasharray:1.4 1.1;stroke:${GREY}}
.theme-minimal .role-unknown .box{fill:none;stroke-dasharray:1 1.3}
.theme-minimal .role-unknown .tick{display:none}
.theme-minimal .role-unknown .t-name{fill:${GREY}}
.theme-minimal .t-name{font-family:${SANS};font-weight:600;letter-spacing:-.005em;fill:${INK}}
.theme-minimal .t-life{font-family:${MONO};font-weight:400;fill:#4a4f58}
.theme-minimal .t-place{font-family:${SANS};fill:${GREY}}
.theme-minimal .t-more{font-family:${MONO};fill:${BLUE}}
.theme-minimal .mlabel{font-family:${MONO};fill:${BLUE};paint-order:stroke;stroke:#fff;stroke-width:1;stroke-linejoin:round}
.theme-minimal .badge circle{fill:${BLUE}}
.theme-minimal .badge-n{font-family:${MONO};font-weight:500;fill:#fff}
.theme-minimal .wedge{fill:#fff;stroke:#b9bec7;stroke-width:.25}
.theme-minimal .gen-2 .wedge{fill:#e9edff}
.theme-minimal .gen-3 .wedge{fill:#f1f3ff}
.theme-minimal .gen-4 .wedge{fill:#f7f8ff}
.theme-minimal .sector.role-unknown .wedge{fill:none;stroke-dasharray:1 1.2}
.theme-minimal .sector.adopted .wedge{stroke-dasharray:2 1}
.theme-minimal .fan-name{font-family:${SANS};font-weight:600;letter-spacing:-.005em;fill:${INK}}
.theme-minimal .fan-life{font-family:${MONO};fill:#4a4f58}
.theme-minimal .disc{fill:${INK}}
.theme-minimal .fan-root-name{font-family:${SANS};font-weight:700;fill:#fff}
.theme-minimal .fan-root-life{font-family:${MONO};fill:#c9ccd4}
.theme-minimal .g-head{fill:${INK}}
.theme-minimal .g-role{font-family:${MONO};letter-spacing:.14em;fill:#fff}
.theme-minimal .g-panel{fill:#fff;stroke:${LINE};stroke-width:.3}
.theme-minimal .g-name{font-family:${SANS};font-weight:800;letter-spacing:-.02em;fill:${INK}}
.theme-minimal .g-label{font-family:${MONO};fill:${GREY}}
.theme-minimal .g-value{font-family:${SANS};font-weight:500;fill:${INK}}
.theme-minimal .g-hair{stroke:${LINE};stroke-width:.22}
.theme-minimal .g-strip{fill:${BLUE}}
.theme-minimal .g-strip-text{font-family:${MONO};fill:#fff}
.theme-minimal .g-role-dark{font-family:${MONO};letter-spacing:.14em;fill:${BLUE}}
.theme-minimal .g-th{fill:#f1f2f5}
.theme-minimal .g-thtext{font-family:${MONO};letter-spacing:.08em;fill:#4a4f58}
.theme-minimal .g-zebra{fill:#f7f8fa}
.theme-minimal .g-num{font-family:${MONO};fill:${BLUE}}
.theme-minimal .g-cname{font-family:${SANS};font-weight:700;fill:${INK}}
.theme-minimal .g-sex{font-family:${SANS};fill:${GREY}}
.theme-minimal .g-cell{font-family:${MONO};fill:${INK}}
.theme-minimal .g-cell-sub{font-family:${SANS};fill:${GREY}}
.theme-minimal .g-body{fill:none}
.theme-minimal .g-rule{stroke:${INK};stroke-width:.5}
`,
};
