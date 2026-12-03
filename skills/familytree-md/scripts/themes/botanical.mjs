// Botanical: a herbarium page. Pale sage paper, forest ink, branches that taper,
// leaf-shaped cards (men lean one way, women the other), a vine round the sheet.

import { mix, wavePath, n2 } from './util.mjs';

const PAPER = '#eef1e1';
const INK = '#1f3a2c';
const WOOD = '#6e5240';
const BERRY = '#a3405a';
const LEAF_A = '#4d7a4b';
const LEAF_B = '#86a96b';
const SERIF = '"Lora","Iowan Old Style","Palatino Linotype",Georgia,"Noto Naskh Arabic","Noto Serif JP",serif';
const DISPLAY = '"Fraunces","Lora","Iowan Old Style",Georgia,"Noto Naskh Arabic",serif';
const PALETTE = ['#8fb287', '#c4cf86', '#6fa58f', '#d6c98a'];

/** A leaf of length len, pointing along +x from the origin, as path data. */
const leafD = (len) => {
  const l = len;
  return `M0 0C${n2(l * 0.22)} ${n2(-l * 0.34)} ${n2(l * 0.74)} ${n2(-l * 0.3)} ${n2(l)} 0C${n2(l * 0.74)} ${n2(l * 0.3)} ${n2(l * 0.22)} ${n2(l * 0.34)} 0 0Z`;
};

function leaf(x, y, angle, len, tone) {
  return `<g transform="translate(${n2(x)} ${n2(y)}) rotate(${n2(angle)})"><path class="leaf l${tone}" d="${leafD(len)}"/><path class="vein" d="M0 0L${n2(len * 0.82)} 0"/></g>`;
}

export default {
  id: 'botanical',
  label: 'Botanical',
  mood: 'Herbarium page: sage paper, tapering branches, leaf-shaped cards, a leafy vine border.',
  fonts: ['Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500', 'Lora:ital,wght@0,400;0,500;0,600;1,400', 'Noto+Naskh+Arabic:wght@400;600'],
  widthK: 1.0,
  titleK: 1.1,
  inset: 17,
  titleAlign: 'middle',
  titleSize: 10.2,
  subSize: 3.9,
  headTop: 2.5,
  headGap: 11,
  footGap: 1,
  footBase: 1.5,
  edgeRadius: 6,
  palette: PALETTE,

  box(b, ctx) {
    const { x, y, w, h } = b;
    const big = 6.2;
    const small = 1.2;
    const [tl, tr, br, bl] = ctx.sex === 'F' ? [small, big, small, big] : [big, small, big, small];
    const d = `M${n2(x + tl)} ${n2(y)}H${n2(x + w - tr)}Q${n2(x + w)} ${n2(y)} ${n2(x + w)} ${n2(y + tr)}V${n2(y + h - br)}Q${n2(x + w)} ${n2(y + h)} ${n2(x + w - br)} ${n2(y + h)}H${n2(x + bl)}Q${n2(x)} ${n2(y + h)} ${n2(x)} ${n2(y + h - bl)}V${n2(y + tl)}Q${n2(x)} ${n2(y)} ${n2(x + tl)} ${n2(y)}Z`;
    return `<path class="box" d="${d}"/>`;
  },

  sector({ gen, branch }) {
    const base = PALETTE[branch % PALETTE.length];
    return { fill: mix(base, PAPER, Math.min(0.62, 0.08 + (gen - 2) * 0.12)), ink: INK };
  },

  frame({ W, H, k, headEnd, align }) {
    const o = 8.4 * k;
    const x0 = o + 9 * k;
    const lenX = W - 2 * x0;
    const lenY = H - 2 * x0;
    const amp = 0.85 * k;
    const per = 9 * k;
    const vine = [
      wavePath(x0, o, lenX, per, amp, 1),
      wavePath(x0, H - o, lenX, per, amp, -1),
      wavePath(o, x0, lenY, per, amp, -1, true),
      wavePath(W - o, x0, lenY, per, amp, 1, true),
    ].join(' ');
    const leaves = [];
    const L = 4.4 * k;
    const gap = 10.5 * k;
    const side = (x1, y1, dx, dy, len, inward) => {
      const n = Math.max(2, Math.floor(len / gap));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const px = x1 + dx * len * t;
        const py = y1 + dy * len * t;
        const sgn = i % 2 === 0 ? 1 : -1;
        const base = Math.atan2(dy, dx) * (180 / Math.PI);
        const ang = base + sgn * 52 * (inward ? 1 : -1);
        leaves.push(leaf(px, py, ang, L, i % 3 === 0 ? 2 : 1));
      }
    };
    side(x0, o, 1, 0, lenX, true);
    side(x0, H - o, 1, 0, lenX, false);
    side(o, x0, 0, 1, lenY, false);
    side(W - o, x0, 0, 1, lenY, true);
    const cluster = (cx, cy, base) => {
      const out = [];
      for (let i = 0; i < 5; i++) out.push(leaf(cx, cy, base - 60 + i * 30, (i % 2 ? 6.2 : 8) * k, i % 2 ? 1 : 2));
      out.push(`<circle class="berry" cx="${n2(cx + Math.cos((base * Math.PI) / 180) * 3.4 * k)}" cy="${n2(cy + Math.sin((base * Math.PI) / 180) * 3.4 * k)}" r="${n2(1.2 * k)}"/>`);
      out.push(`<circle class="berry" cx="${n2(cx + Math.cos(((base + 24) * Math.PI) / 180) * 5.6 * k)}" cy="${n2(cy + Math.sin(((base + 24) * Math.PI) / 180) * 5.6 * k)}" r="${n2(0.9 * k)}"/>`);
      return out.join('');
    };
    const sprig =
      align === 'middle'
        ? `<g class="sprig"><path class="vinelet" d="M${n2(W / 2 - 22 * k)} ${n2(headEnd - 3.4 * k)}H${n2(W / 2 + 22 * k)}"/>${leaf(W / 2, headEnd - 3.4 * k, -50, 6 * k, 1)}${leaf(W / 2, headEnd - 3.4 * k, -130, 6 * k, 2)}${leaf(W / 2, headEnd - 3.4 * k, 50, 5 * k, 2)}${leaf(W / 2, headEnd - 3.4 * k, 130, 5 * k, 1)}</g>`
        : '';
    return `<g class="frame"><path class="vine" d="${vine}" style="stroke-width:${n2(0.5 * k)}px"/>${leaves.join('')}${cluster(o, o, 45)}${cluster(W - o, o, 135)}${cluster(o, H - o, -45)}${cluster(W - o, H - o, -135)}${sprig}</g>`;
  },

  css: `
.theme-botanical .paper{fill:${PAPER}}
.theme-botanical .frame .vine{fill:none;stroke:${WOOD};stroke-linecap:round}
.theme-botanical .frame .vinelet{fill:none;stroke:${WOOD};stroke-width:.5;stroke-linecap:round}
.theme-botanical .frame .leaf{stroke:none}
.theme-botanical .frame .l1{fill:${LEAF_A}}
.theme-botanical .frame .l2{fill:${LEAF_B}}
.theme-botanical .frame .vein{stroke:${PAPER};stroke-width:.25;opacity:.7}
.theme-botanical .frame .berry{fill:${BERRY}}
.theme-botanical .t-title{font-family:${DISPLAY};font-style:italic;font-weight:500;letter-spacing:-.005em;fill:${INK}}
.theme-botanical .t-sub{font-family:${SERIF};font-weight:500;letter-spacing:.14em;text-transform:uppercase;fill:${BERRY}}
.theme-botanical .t-legend{font-family:${SERIF};font-style:italic;fill:#5b6f5e}
.theme-botanical .t-foot{font-family:${SERIF};font-style:italic;fill:${INK}}
.theme-botanical .edge{fill:none;stroke:${WOOD};stroke-linecap:round;stroke-linejoin:round;stroke-width:.6}
.theme-botanical .e-child.lv-1{stroke-width:1.5}
.theme-botanical .e-child.lv-2{stroke-width:1.15}
.theme-botanical .e-child.lv-3{stroke-width:.9}
.theme-botanical .e-child.lv-4{stroke-width:.72}
.theme-botanical .e-marriage{stroke:${BERRY};stroke-width:.55}
.theme-botanical .e-adopted{stroke-dasharray:1.6 1.5}
.theme-botanical .box{fill:#f8faee;stroke:${LEAF_A};stroke-width:.5}
.theme-botanical .sex-m .box{fill:#eaf1d9}
.theme-botanical .sex-f .box{fill:#f7ebe8;stroke:#a86a73}
.theme-botanical .gen-1 .box{stroke-width:.9}
.theme-botanical .role-ref .box{stroke-dasharray:1.6 1.2}
.theme-botanical .role-unknown .box{fill:none;stroke-dasharray:1.2 1.4;opacity:.7}
.theme-botanical .role-unknown .t-name{font-style:italic;opacity:.6}
.theme-botanical .t-name{font-family:${SERIF};font-weight:600;fill:${INK}}
.theme-botanical .t-life{font-family:${SERIF};font-weight:400;font-style:italic;fill:#4b6350}
.theme-botanical .t-place{font-family:${SERIF};fill:#6b7f6c}
.theme-botanical .t-more{font-family:${SERIF};font-style:italic;fill:${BERRY}}
.theme-botanical .mlabel{font-family:${SERIF};font-style:italic;fill:${BERRY};paint-order:stroke;stroke:${PAPER};stroke-width:.9;stroke-linejoin:round}
.theme-botanical .badge circle{fill:${BERRY};stroke:${PAPER};stroke-width:.5}
.theme-botanical .badge-n{font-family:${SERIF};font-weight:600;fill:#fff}
.theme-botanical .wedge{stroke:${PAPER};stroke-width:.6;stroke-linejoin:round}
.theme-botanical .sector.role-unknown .wedge{fill:none;stroke:${LEAF_B};stroke-dasharray:1 1.2;stroke-width:.35}
.theme-botanical .sector.adopted .wedge{stroke:${BERRY};stroke-dasharray:2 1.2}
.theme-botanical .fan-name{font-family:${SERIF};font-weight:600;fill:${INK}}
.theme-botanical .fan-life{font-family:${SERIF};font-style:italic;fill:#34503f}
.theme-botanical .disc{fill:${BERRY};stroke:${PAPER};stroke-width:.8}
.theme-botanical .fan-root-name{font-family:${DISPLAY};font-style:italic;font-weight:500;fill:#fff}
.theme-botanical .fan-root-life{font-family:${SERIF};font-style:italic;fill:#f4dfe3}
.theme-botanical .g-head{fill:${INK}}
.theme-botanical .g-role{font-family:${SERIF};font-weight:600;letter-spacing:.18em;fill:#dfe9cc}
.theme-botanical .g-panel{fill:#f8faee;stroke:${LEAF_A};stroke-width:.4}
.theme-botanical .g-name{font-family:${DISPLAY};font-style:italic;font-weight:500;fill:${INK}}
.theme-botanical .g-label{font-family:${SERIF};font-weight:600;letter-spacing:.06em;fill:${BERRY}}
.theme-botanical .g-value{font-family:${SERIF};fill:${INK}}
.theme-botanical .g-hair{stroke:#c3d0ae;stroke-width:.22}
.theme-botanical .g-strip{fill:${LEAF_A}}
.theme-botanical .g-strip-text{font-family:${SERIF};font-style:italic;fill:#fff}
.theme-botanical .g-role-dark{font-family:${SERIF};font-weight:600;letter-spacing:.18em;fill:${BERRY}}
.theme-botanical .g-th{fill:${INK}}
.theme-botanical .g-thtext{font-family:${SERIF};font-weight:600;letter-spacing:.1em;fill:#dfe9cc}
.theme-botanical .g-zebra{fill:#dfe8cb;opacity:.6}
.theme-botanical .g-num{font-family:${DISPLAY};font-style:italic;fill:${BERRY}}
.theme-botanical .g-cname{font-family:${SERIF};font-weight:600;fill:${INK}}
.theme-botanical .g-sex{font-family:${SERIF};fill:${BERRY}}
.theme-botanical .g-cell{font-family:${SERIF};fill:${INK}}
.theme-botanical .g-cell-sub{font-family:${SERIF};font-style:italic;fill:#5b6f5e}
.theme-botanical .g-body{fill:none}
.theme-botanical .g-rule{stroke:${INK};stroke-width:.5}
`,
};
