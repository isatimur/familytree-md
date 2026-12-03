// Drawing: turn a layout into SVG markup. Every piece of user text goes through
// esc() on its way in. Themes style the result with CSS classes and a few hooks.

import { esc, fitText, textDir } from './text.mjs';
import { polar } from './layout-fan.mjs';
import { inkOn } from '../themes/util.mjs';

export const f2 = (n) => String(Math.round(n * 100) / 100);
const rad = (deg) => (deg * Math.PI) / 180;

/** A text element. dir is set from the first strong letter so mixed scripts read right. */
export function textEl(x, y, str, cls, fs, anchor, extra = '') {
  const dir = textDir(str);
  return `<text x="${f2(x)}" y="${f2(y)}" class="${cls}" font-size="${f2(fs)}" text-anchor="${anchor}"${dir === 'rtl' ? ' direction="rtl"' : ''}${extra}>${esc(str)}</text>`;
}

/** A polyline as a path, with rounded corners of radius r. */
export function pathD(points, r = 0) {
  const p = points.filter((pt, i) => i === 0 || pt[0] !== points[i - 1][0] || pt[1] !== points[i - 1][1]);
  if (p.length < 2) return '';
  let d = `M${f2(p[0][0])} ${f2(p[0][1])}`;
  for (let i = 1; i < p.length; i++) {
    if (r > 0 && i < p.length - 1) {
      const [px, py] = p[i - 1];
      const [cx, cy] = p[i];
      const [nx, ny] = p[i + 1];
      const l1 = Math.hypot(cx - px, cy - py);
      const l2 = Math.hypot(nx - cx, ny - cy);
      const rr = Math.min(r, l1 / 2, l2 / 2);
      const ax = cx - ((cx - px) / l1) * rr;
      const ay = cy - ((cy - py) / l1) * rr;
      const bx = cx + ((nx - cx) / l2) * rr;
      const by = cy + ((ny - cy) / l2) * rr;
      d += ` L${f2(ax)} ${f2(ay)} Q${f2(cx)} ${f2(cy)} ${f2(bx)} ${f2(by)}`;
    } else d += ` L${f2(p[i][0])} ${f2(p[i][1])}`;
  }
  return d;
}

const branchStyle = (theme, branch) => {
  if (!theme.palette || branch < 0) return '';
  const c = theme.palette[branch % theme.palette.length];
  return ` style="--b:${c};--bi:${inkOn(c)}"`;
};
const sexClass = (sex) => (sex === 'M' ? 'sex-m' : sex === 'F' ? 'sex-f' : 'sex-u');

/** Boxes, edges and labels for a descendant or pedigree layout. */
export function drawTree(lay, model, theme, track) {
  const L = model.labels;
  const k = theme.widthK;
  const out = [];
  const r = theme.edgeRadius || 0;
  // Edges first so the boxes sit on top. Lower generations first so branches overlap in a steady order.
  for (const e of [...lay.edges].sort((a, b) => a.level - b.level)) {
    const cls = `edge e-${e.kind}${e.adopted ? ' e-adopted' : ''} lv-${Math.min(e.level, 8)}`;
    out.push(`<path class="${cls}" d="${pathD(e.pts, r)}"${branchStyle(theme, e.branch ?? -1)}/>`);
  }
  for (const lb of lay.labels) {
    track(2.4);
    out.push(textEl(lb.x, lb.y, lb.text, lb.cls, 2.4, lb.anchor || 'middle'));
  }
  const late = [];
  for (const b of lay.badges) {
    track(2.4);
    late.push(`<g class="badge"${branchStyle(theme, b.branch ?? -1)}><circle cx="${f2(b.x)}" cy="${f2(b.y)}" r="2.3"/>${textEl(b.x, b.y + 0.85, String(b.n), 'badge-n', 2.4, 'middle')}</g>`);
  }
  for (const b of lay.boxes) {
    const unknown = b.role === 'unknown' || !b.pid;
    const v = unknown ? { name: lay.kind === 'descendant' ? L.partnerUnknown : L.unknown, life: '', place: '', sex: 'U', hidden: false } : model.view(b.pid);
    const cls = ['person', `role-${b.role}`, sexClass(v.sex), `gen-${b.gen}`, v.hidden ? 'hid' : '', b.adopted ? 'adopted' : ''].filter(Boolean).join(' ');
    const padX = 2.6;
    const maxW = b.w - 2 * padX;
    const name = fitText(v.name, { maxW, fs: 3.55, minFs: 2.7, maxLines: 2, k });
    const rows = name.lines.map((t) => ({ t, fs: name.fs, cls: 't-name' }));
    let life = v.life;
    if (b.adopted) life = life ? `${life} · ${L.adopted}` : L.adopted;
    if (b.role === 'ref') life = '';
    if (life) {
      const fl = fitText(life, { maxW, fs: 2.8, minFs: 2.3, maxLines: 1, k });
      rows.push({ t: fl.lines[0], fs: fl.fs, cls: 't-life', gap: 0.5 });
    }
    if (v.place && b.role !== 'ref') {
      const fp = fitText(v.place, { maxW, fs: 2.5, minFs: 2.1, maxLines: 1, k });
      rows.push({ t: fp.lines[0], fs: fp.fs, cls: 't-place' });
    }
    const lh = (fs) => fs * 1.22;
    const total = rows.reduce((s, row) => s + lh(row.fs) + (row.gap || 0), 0);
    let y = b.y + (b.h - total) / 2;
    const texts = rows.map((row) => {
      y += row.gap || 0;
      const base = y + row.fs * 0.84;
      y += lh(row.fs);
      track(row.fs);
      return textEl(b.x + b.w / 2, base, row.t, row.cls, row.fs, 'middle');
    });
    let more = '';
    if (b.more) {
      track(2.6);
      if (b.moreAt === 'right') more = textEl(b.x + b.w + 1.4, b.y + b.h / 2 + 0.9, `+${b.more}`, 't-more', 2.6, 'start');
      else if (b.moreAt === 'left') more = textEl(b.x - 1.4, b.y + b.h / 2 + 0.9, `+${b.more}`, 't-more', 2.6, 'end');
      else more = textEl(b.x + b.w / 2, b.y + b.h + 3.4, `+${b.more}`, 't-more', 2.6, 'middle');
    }
    const attrs = `data-box="${f2(b.x)},${f2(b.y)},${f2(b.w)},${f2(b.h)}"${b.pid && !unknown ? ` data-id="${esc(b.pid)}" data-name="${esc(v.name)}"` : ''}`;
    out.push(`<g class="${cls}" ${attrs}${branchStyle(theme, b.branch)}>${theme.box(b, { sex: v.sex, role: b.role, gen: b.gen, branch: b.branch })}${texts.join('')}${more}</g>`);
  }
  return [...out, ...late].join('\n');
}

const FAN_FS = [0, 0, 4.4, 4.0, 3.7, 3.45, 3.25, 2.9];

/** Wedge path for a ring sector. Angles in degrees clockwise from 12 o'clock. */
export function wedgePath(cx, cy, r0, r1, a0, a1) {
  const [x0, y0] = polar(cx, cy, r1, a0);
  const [x1, y1] = polar(cx, cy, r1, a1);
  const [x2, y2] = polar(cx, cy, r0, a1);
  const [x3, y3] = polar(cx, cy, r0, a0);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${f2(x0)} ${f2(y0)} A${f2(r1)} ${f2(r1)} 0 ${large} 1 ${f2(x1)} ${f2(y1)} L${f2(x2)} ${f2(y2)} A${f2(r0)} ${f2(r0)} 0 ${large} 0 ${f2(x3)} ${f2(y3)}Z`;
}

/** Arc path at a radius from angle a to b (sweep 1 is clockwise). */
function arcPath(cx, cy, r, a, b, clockwise) {
  const [x0, y0] = polar(cx, cy, r, a);
  const [x1, y1] = polar(cx, cy, r, b);
  const large = Math.abs(b - a) > 180 ? 1 : 0;
  return `M${f2(x0)} ${f2(y0)} A${f2(r)} ${f2(r)} 0 ${large} ${clockwise ? 1 : 0} ${f2(x1)} ${f2(y1)}`;
}

/** The fan chart: wedges, text on arcs for wide sectors, text along the radius for narrow ones. */
export function drawFan(lay, model, theme, track, uid) {
  const L = model.labels;
  const k = theme.widthK;
  const { cx, cy } = lay;
  const defs = [];
  const out = [];
  let pid = 0;
  const path = (d, len) => {
    const id = `${uid}-p${pid++}`;
    defs.push(`<path id="${id}" d="${d}" data-len="${f2(len)}"/>`);
    return id;
  };
  const onPath = (id, str, cls, fs, len) => {
    track(fs);
    const dir = textDir(str);
    return `<text class="${cls}" font-size="${f2(fs)}"${dir === 'rtl' ? ' direction="rtl"' : ''}><textPath href="#${id}" startOffset="50%" text-anchor="middle" data-len="${f2(len)}">${esc(str)}</textPath></text>`;
  };

  for (const s of lay.sectors) {
    const unknown = s.role === 'unknown' || !s.pid;
    const v = unknown ? null : model.view(s.pid);
    const cls = ['sector', `gen-${s.gen}`, `role-${s.role}`, v ? sexClass(v.sex) : 'sex-u', v?.hidden ? 'hid' : '', s.adopted ? 'adopted' : ''].filter(Boolean).join(' ');
    const tone = theme.sector ? theme.sector({ gen: s.gen, idx: s.idx, branch: s.branch, sex: v?.sex || 'U', role: s.role }) : null;
    const style = tone ? ` style="fill:${tone.fill};--ink:${tone.ink}${theme.palette ? `;--b:${theme.palette[s.branch % theme.palette.length]}` : ''}"` : branchStyle(theme, s.branch);
    const g = [`<path class="wedge" d="${wedgePath(cx, cy, s.r0, s.r1, s.a0, s.a1)}"/>`];
    if (v) {
      const span = s.a1 - s.a0;
      const mid = (s.a0 + s.a1) / 2;
      const t = s.r1 - s.r0;
      const rm = (s.r0 + s.r1) / 2;
      const arcLen = rm * rad(span);
      const arcMode = arcLen >= t * 1.45;
      const fsName = FAN_FS[s.gen] || 2.6;
      let lifeText = v.life;
      if (s.adopted) lifeText = lifeText ? `${lifeText} · ${L.adopted}` : L.adopted;
      const upper = Math.cos(rad(mid)) >= 0; // top half reads outward-up
      if (arcMode) {
        let fs = fsName;
        let plan = null;
        for (let tries = 0; tries < 8 && !plan; tries++, fs *= 0.93) {
          const lhh = fs * 1.25;
          for (const nLines of [1, 2]) {
            const lifeFs = fs * 0.8;
            const blockH = nLines * lhh + (lifeText ? lifeFs * 1.25 : 0);
            if (blockH > t - 2.4) continue;
            const rIn = rm - blockH / 2;
            const pathSpan = Math.min(span * 0.94, 168);
            const maxW = rIn * rad(pathSpan) - 3.4;
            const nm = fitText(v.name, { maxW, fs, minFs: fs * 0.8, maxLines: nLines, k });
            if (!nm.cut && nm.lines.length <= nLines) {
              plan = { nm, blockH, lifeFs, lhh, pathSpan, maxW };
              break;
            }
          }
        }
        if (!plan) {
          const fsx = fsName * 0.7;
          const rIn = rm - t * 0.4;
          const pathSpan = Math.min(span * 0.94, 168);
          const maxW = rIn * rad(pathSpan) - 3.4;
          const nm = fitText(v.name, { maxW, fs: fsx, minFs: fsx * 0.85, maxLines: 2, k });
          plan = { nm, blockH: nm.lines.length * fsx * 1.25, lifeFs: fsx * 0.8, lhh: fsx * 1.25, pathSpan, maxW };
          lifeText = '';
        }
        const items = plan.nm.lines.map((ln) => ({ t: ln, fs: plan.nm.fs, cls: 'fan-name' }));
        if (lifeText) {
          const fl = fitText(lifeText, { maxW: plan.maxW, fs: plan.lifeFs, minFs: plan.lifeFs * 0.8, maxLines: 1, k });
          items.push({ t: fl.lines[0], fs: fl.fs, cls: 'fan-life' });
        }
        const total = items.reduce((sum, it) => sum + it.fs * 1.25, 0);
        let off = total / 2; // distance of the block's outer edge from rm
        items.forEach((it) => {
          const lineH = it.fs * 1.25;
          const centre = upper ? rm + off - lineH / 2 : rm - off + lineH / 2;
          const base = upper ? centre - it.fs * 0.34 : centre + it.fs * 0.34;
          off -= lineH;
          const half = plan.pathSpan / 2;
          const d = upper ? arcPath(cx, cy, base, mid - half, mid + half, true) : arcPath(cx, cy, base, mid + half, mid - half, false);
          const len = base * rad(plan.pathSpan);
          g.push(onPath(path(d, len), it.t, it.cls, it.fs, len));
        });
      } else {
        // Radial: lines run along the radius, read from the centre outwards on the right half.
        const rightHalf = Math.sin(rad(mid)) >= 0;
        const pad = 2.2;
        const len = t - 2 * pad;
        let fs = fsName;
        let items = [];
        for (let tries = 0; tries < 8; tries++, fs *= 0.93) {
          const lhh = fs * 1.22;
          const maxLines = 2;
          const crossAvail = (s.r0 + pad) * rad(span) - 1.6;
          const nm = fitText(v.name, { maxW: len, fs, minFs: fs * 0.8, maxLines, k });
          const lifeFs = fs * 0.8;
          const count = nm.lines.length + (lifeText ? 1 : 0);
          const need = nm.lines.length * lhh + (lifeText ? lifeFs * 1.22 : 0);
          if (!nm.cut && need <= crossAvail) {
            items = nm.lines.map((ln) => ({ t: ln, fs: nm.fs, cls: 'fan-name' }));
            if (lifeText) {
              const fl = fitText(lifeText, { maxW: len, fs: lifeFs, minFs: lifeFs * 0.8, maxLines: 1, k });
              items.push({ t: fl.lines[0], fs: fl.fs, cls: 'fan-life' });
            }
            void count;
            break;
          }
          if (tries === 7) {
            const nm2 = fitText(v.name, { maxW: len, fs, minFs: fs * 0.8, maxLines: 1, k });
            items = [{ t: nm2.lines[0], fs: nm2.fs, cls: 'fan-name' }];
          }
        }
        const total = items.reduce((sum, it) => sum + it.fs * 1.22, 0);
        const dirX = Math.sin(rad(mid));
        const dirY = -Math.cos(rad(mid));
        // Unit vector along the text, and "up" (to the left of the reading direction).
        const ux = rightHalf ? dirX : -dirX;
        const uy = rightHalf ? dirY : -dirY;
        const upx = uy;
        const upy = -ux;
        let off = total / 2;
        const [mx, my] = polar(cx, cy, rm, mid);
        items.forEach((it) => {
          const lineH = it.fs * 1.22;
          const centre = off - lineH / 2;
          const base = centre - it.fs * 0.34;
          off -= lineH;
          const bx = mx + upx * base;
          const by = my + upy * base;
          const x0 = bx - (ux * len) / 2;
          const y0 = by - (uy * len) / 2;
          const x1 = bx + (ux * len) / 2;
          const y1 = by + (uy * len) / 2;
          g.push(onPath(path(`M${f2(x0)} ${f2(y0)} L${f2(x1)} ${f2(y1)}`, len), it.t, it.cls, it.fs, len));
        });
      }
    }
    const tag = v ? ` data-id="${esc(s.pid)}" data-name="${esc(v.name)}"` : '';
    out.push(`<g class="${cls}"${tag}${style}>${g.join('')}</g>`);
  }

  // Centre disc.
  const root = model.view(lay.root.pid);
  const R = lay.centerR;
  const nm = fitText(root.name, { maxW: R * 1.55, fs: 4.2, minFs: 3, maxLines: 3, k });
  const rows = nm.lines.map((t) => ({ t, fs: nm.fs, cls: 'fan-root-name' }));
  if (root.life) {
    const fl = fitText(root.life, { maxW: R * 1.6, fs: 3, minFs: 2.4, maxLines: 1, k });
    rows.push({ t: fl.lines[0], fs: fl.fs, cls: 'fan-root-life' });
  }
  const total = rows.reduce((s, rw) => s + rw.fs * 1.25, 0);
  let y = cy - total / 2;
  const rootTexts = rows.map((rw) => {
    y += rw.fs * 1.25;
    track(rw.fs);
    return textEl(cx, y - rw.fs * 0.3, rw.t, rw.cls, rw.fs, 'middle');
  });
  out.push(`<g class="person root-disc ${sexClass(root.sex)}" data-id="${esc(lay.root.pid)}" data-name="${esc(root.name)}"><circle class="disc" cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(R)}"/>${rootTexts.join('')}</g>`);
  return { svg: out.join('\n'), defs: defs.join('') };
}

/** The group sheet: rectangles, rules and text, already placed by the layout. */
export function drawGroup(lay, theme, track) {
  const out = [];
  for (const r of lay.rects) out.push(`<rect class="${r.cls}" x="${f2(r.x)}" y="${f2(r.y)}" width="${f2(r.w)}" height="${f2(r.h)}"/>`);
  for (const l of lay.lines) out.push(`<line class="${l.cls}" x1="${f2(l.x1)}" y1="${f2(l.y1)}" x2="${f2(l.x2)}" y2="${f2(l.y2)}"/>`);
  for (const t of lay.texts) {
    track(t.fs);
    out.push(textEl(t.x, t.y, t.text, t.cls, t.fs, t.anchor));
  }
  return out.join('\n');
}
