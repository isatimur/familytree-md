// Heirloom: an engraved certificate. Bone paper, deep sepia ink, oxblood seals.
// Small-caps title, Garamond names, a guilloche band and rosettes round the page.

import { wavePath, n2 } from './util.mjs';

const INK = '#2a2017';
const PAPER = '#ece5d2';
const CARD = '#f6f1e3';
const OX = '#7a2232';
const SERIF = '"EB Garamond","Cormorant Garamond","Iowan Old Style","Palatino Linotype",Georgia,"Amiri","Noto Naskh Arabic","Noto Serif JP",serif';
const CAPS = '"Cormorant SC","Cormorant Garamond","Iowan Old Style",Georgia,"Amiri","Noto Naskh Arabic",serif';

function rosette(cx, cy, k) {
  const r = (v) => n2(v * k);
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `M${n2(cx + Math.cos(a) * 1.5 * k)} ${n2(cy + Math.sin(a) * 1.5 * k)}L${n2(cx + Math.cos(a) * 3.2 * k)} ${n2(cy + Math.sin(a) * 3.2 * k)}`;
  }).join('');
  return `<g class="rosette"><circle cx="${n2(cx)}" cy="${n2(cy)}" r="${r(4.3)}"/><circle cx="${n2(cx)}" cy="${n2(cy)}" r="${r(3.4)}" class="thin"/><path d="${spokes}" class="thin"/><circle cx="${n2(cx)}" cy="${n2(cy)}" r="${r(1.3)}" class="thin"/><circle cx="${n2(cx)}" cy="${n2(cy)}" r="${r(0.55)}" class="dot"/></g>`;
}

export default {
  id: 'heirloom',
  label: 'Heirloom',
  mood: 'Engraved certificate: bone paper, sepia ink, small capitals, a guilloche border.',
  fonts: ['Cormorant+SC:wght@500;600;700', 'EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500', 'Amiri:wght@400;700'],
  widthK: 0.9,
  titleK: 1.45,
  inset: 15.5,
  titleAlign: 'middle',
  titleSize: 9.6,
  subSize: 3.9,
  headTop: 1.5,
  headGap: 6.5,
  footGap: 1,
  footBase: 1.5,
  edgeRadius: 0,
  palette: null,

  box(b) {
    const { x, y, w, h } = b;
    return `<rect class="box" x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx=".5"/><rect class="box-in" x="${n2(x + 0.9)}" y="${n2(y + 0.9)}" width="${n2(w - 1.8)}" height="${n2(h - 1.8)}" rx=".2"/>`;
  },

  frame({ W, H, k, headEnd, align }) {
    const a = 6 * k;
    const b = 7.7 * k;
    const c = 10.7 * k;
    const mid = 9.2 * k;
    const amp = 0.8 * k;
    const per = 4.4 * k;
    const x0 = c + 3 * k;
    const lenX = W - 2 * x0;
    const lenY = H - 2 * x0;
    const waves = [1, -1]
      .map((p) => [
        wavePath(x0, mid, lenX, per, amp, p),
        wavePath(x0, H - mid, lenX, per, amp, p),
        wavePath(mid, x0, lenY, per, amp, p, true),
        wavePath(W - mid, x0, lenY, per, amp, p, true),
      ])
      .flat();
    const diamond = (cx, cy) => `<path class="gem" d="M${n2(cx)} ${n2(cy - 1.9 * k)}L${n2(cx + 1.9 * k)} ${n2(cy)}L${n2(cx)} ${n2(cy + 1.9 * k)}L${n2(cx - 1.9 * k)} ${n2(cy)}Z"/>`;
    const flourish =
      align === 'middle'
        ? `<g class="flourish"><path d="M${n2(W / 2 - 34 * k)} ${n2(headEnd - 3 * k)}H${n2(W / 2 - 4.5 * k)}M${n2(W / 2 + 4.5 * k)} ${n2(headEnd - 3 * k)}H${n2(W / 2 + 34 * k)}"/><path class="gem" d="M${n2(W / 2)} ${n2(headEnd - 4.6 * k)}L${n2(W / 2 + 1.6 * k)} ${n2(headEnd - 3 * k)}L${n2(W / 2)} ${n2(headEnd - 1.4 * k)}L${n2(W / 2 - 1.6 * k)} ${n2(headEnd - 3 * k)}Z"/></g>`
        : '';
    return `<g class="frame">
<rect class="rule heavy" x="${n2(a)}" y="${n2(a)}" width="${n2(W - 2 * a)}" height="${n2(H - 2 * a)}" style="stroke-width:${n2(0.55 * k)}px"/>
<rect class="rule" x="${n2(b)}" y="${n2(b)}" width="${n2(W - 2 * b)}" height="${n2(H - 2 * b)}" style="stroke-width:${n2(0.18 * k)}px"/>
<rect class="rule" x="${n2(c)}" y="${n2(c)}" width="${n2(W - 2 * c)}" height="${n2(H - 2 * c)}" style="stroke-width:${n2(0.18 * k)}px"/>
<path class="wave" d="${waves.join(' ')}" style="stroke-width:${n2(0.16 * k)}px"/>
${diamond(W / 2, mid)}${diamond(W / 2, H - mid)}${diamond(mid, H / 2)}${diamond(W - mid, H / 2)}
${rosette(mid, mid, k)}${rosette(W - mid, mid, k)}${rosette(mid, H - mid, k)}${rosette(W - mid, H - mid, k)}
${flourish}
</g>`;
  },

  css: `
.theme-heirloom .paper{fill:${PAPER}}
.theme-heirloom .frame .rule{fill:none;stroke:${INK}}
.theme-heirloom .frame .wave{fill:none;stroke:${OX}}
.theme-heirloom .frame .gem{fill:${OX};stroke:${INK};stroke-width:.2}
.theme-heirloom .frame .rosette circle{fill:${PAPER};stroke:${INK};stroke-width:.3}
.theme-heirloom .frame .rosette .thin{fill:none;stroke:${OX};stroke-width:.18}
.theme-heirloom .frame .rosette .dot{fill:${OX};stroke:none}
.theme-heirloom .frame .rosette path{stroke:${OX};stroke-width:.2}
.theme-heirloom .frame .flourish path{fill:none;stroke:${OX};stroke-width:.35}
.theme-heirloom .frame .flourish .gem{fill:${OX};stroke:none}
.theme-heirloom .t-title{font-family:${CAPS};font-weight:600;letter-spacing:.075em;fill:${INK}}
.theme-heirloom .t-sub{font-family:${SERIF};font-style:italic;font-weight:400;letter-spacing:.02em;fill:${OX}}
.theme-heirloom .t-legend{font-family:${SERIF};font-style:italic;fill:#6a5742}
.theme-heirloom .t-foot{font-family:${CAPS};font-weight:600;letter-spacing:.14em;fill:${INK}}
.theme-heirloom .edge{fill:none;stroke:${INK};stroke-width:.32;stroke-linejoin:round}
.theme-heirloom .e-marriage{stroke:${OX};stroke-width:.42}
.theme-heirloom .e-adopted{stroke-dasharray:1.8 1.3}
.theme-heirloom .box{fill:${CARD};stroke:${INK};stroke-width:.4}
.theme-heirloom .box-in{fill:none;stroke:${OX};stroke-width:.14}
.theme-heirloom .gen-1 .box{fill:#e6dcc2}
.theme-heirloom .role-ref .box,.theme-heirloom .role-ref .box-in{stroke-dasharray:1.6 1.2}
.theme-heirloom .role-unknown .box{fill:none;stroke-dasharray:1.2 1.4;opacity:.7}
.theme-heirloom .role-unknown .box-in{display:none}
.theme-heirloom .role-unknown .t-name{font-style:italic;opacity:.6}
.theme-heirloom .t-name{font-family:${SERIF};font-weight:500;fill:${INK}}
.theme-heirloom .t-life{font-family:${SERIF};font-style:italic;font-weight:400;fill:#5a4836}
.theme-heirloom .t-place{font-family:${SERIF};font-style:italic;fill:#7a6650}
.theme-heirloom .t-more{font-family:${SERIF};font-style:italic;fill:${OX}}
.theme-heirloom .mlabel{font-family:${SERIF};font-style:italic;fill:${OX};paint-order:stroke;stroke:${PAPER};stroke-width:.9;stroke-linejoin:round}
.theme-heirloom .badge circle{fill:${OX};stroke:${PAPER};stroke-width:.5}
.theme-heirloom .badge-n{font-family:${SERIF};font-weight:600;fill:#f7efe0}
.theme-heirloom .wedge{fill:#f3edde;stroke:${INK};stroke-width:.3;stroke-linejoin:round}
.theme-heirloom .gen-2 .wedge{fill:#e2d6b9}
.theme-heirloom .gen-3 .wedge{fill:#e9dfc6}
.theme-heirloom .gen-4 .wedge{fill:#efe7d3}
.theme-heirloom .gen-5 .wedge{fill:#f3ecdb}
.theme-heirloom .gen-6 .wedge,.theme-heirloom .gen-7 .wedge{fill:#f6f1e3}
.theme-heirloom .sector.role-unknown .wedge{fill:none;stroke-dasharray:1 1.2;opacity:.55}
.theme-heirloom .sector.adopted .wedge{stroke-dasharray:2.2 1.2}
.theme-heirloom .fan-name{font-family:${SERIF};font-weight:500;fill:${INK}}
.theme-heirloom .fan-life{font-family:${SERIF};font-style:italic;fill:#5a4836}
.theme-heirloom .disc{fill:${OX};stroke:${INK};stroke-width:.5}
.theme-heirloom .fan-root-name{font-family:${CAPS};font-weight:700;letter-spacing:.04em;fill:#f7efe0}
.theme-heirloom .fan-root-life{font-family:${SERIF};font-style:italic;fill:#ead9bd}
.theme-heirloom .g-head{fill:${INK}}
.theme-heirloom .g-role{font-family:${CAPS};font-weight:600;letter-spacing:.2em;fill:${PAPER}}
.theme-heirloom .g-panel{fill:${CARD};stroke:${INK};stroke-width:.3}
.theme-heirloom .g-name{font-family:${SERIF};font-weight:600;fill:${INK}}
.theme-heirloom .g-label{font-family:${CAPS};font-weight:600;letter-spacing:.1em;fill:${OX}}
.theme-heirloom .g-value{font-family:${SERIF};fill:${INK}}
.theme-heirloom .g-hair{stroke:#bba98a;stroke-width:.2}
.theme-heirloom .g-strip{fill:${OX}}
.theme-heirloom .g-strip-text{font-family:${SERIF};font-style:italic;fill:#f7efe0}
.theme-heirloom .g-role-dark{font-family:${CAPS};font-weight:700;letter-spacing:.2em;fill:${OX}}
.theme-heirloom .g-th{fill:${INK}}
.theme-heirloom .g-thtext{font-family:${CAPS};font-weight:600;letter-spacing:.14em;fill:${PAPER}}
.theme-heirloom .g-zebra{fill:#e2d8bf;opacity:.6}
.theme-heirloom .g-num{font-family:${SERIF};font-style:italic;fill:${OX}}
.theme-heirloom .g-cname{font-family:${SERIF};font-weight:600;fill:${INK}}
.theme-heirloom .g-sex{font-family:${SERIF};fill:${OX}}
.theme-heirloom .g-cell{font-family:${SERIF};fill:${INK}}
.theme-heirloom .g-cell-sub{font-family:${SERIF};font-style:italic;fill:#6a5742}
.theme-heirloom .g-body{fill:none}
.theme-heirloom .g-rule{stroke:${INK};stroke-width:.5}
`,
};
