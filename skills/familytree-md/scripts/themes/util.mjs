// Small helpers the themes share: colour mixing and ornament geometry.

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** Mix colour a toward colour b by t (0 to 1). Both are #rrggbb. */
export function mix(a, b, t) {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  return toHex([r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t]);
}

/** Black or white, whichever reads better on the colour. */
export function inkOn(c, dark = '#111111', light = '#ffffff') {
  const [r, g, b] = hex(c).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? dark : light;
}

export const n2 = (n) => String(Math.round(n * 100) / 100);

/**
 * A wave along a straight line, as a short path: quadratic segments mirrored with "t".
 * x0,y0 start; length along the x axis; period and amplitude in mm; rotate by 90 degrees for vertical sides.
 */
export function wavePath(x0, y0, length, period, amp, phase = 1, vertical = false) {
  const n = Math.max(1, Math.round(length / (period / 2)));
  const half = length / n;
  const first = vertical ? `q${n2(phase * amp)} ${n2(half / 2)} 0 ${n2(half)}` : `q${n2(half / 2)} ${n2(phase * amp)} ${n2(half)} 0`;
  const step = vertical ? `t0 ${n2(half)}` : `t${n2(half)} 0`;
  return `M${n2(x0)} ${n2(y0)}${first}${(' ' + step).repeat(n - 1)}`;
}
