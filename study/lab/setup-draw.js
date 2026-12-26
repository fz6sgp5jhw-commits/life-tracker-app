// Small drawing helpers shared by the physics set-up scenes (setup-motion.js, setup-thermo.js).
// Everything returns an SVG string for a 340 × 250 picture. No DOM, so node can test the scenes.
export const D = Math.PI / 180;
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const INK = 'var(--ink,#222)', MUT = 'var(--muted,#777)', LINE = 'var(--line,#ccc)', CARD = 'var(--card,#fff)';
export const COL = { W: '#b3261e', N: '#1d6fa5', T: '#7a4fb0', f: '#b36b00', F: '#1b7a3a', hot: '#c2410c', cold: '#1d6fa5', gas: '#8a5cc2' };
export const P = (x) => Math.round(x * 10) / 10;
export const num3 = (x) => { const a = Math.abs(x); if (a === 0) return '0'; if (a >= 1e5 || a < 1e-3) { const e = Math.floor(Math.log10(a)); return `${+(x / 10 ** e).toPrecision(3)}×10${sup(e)}`; } return String(+x.toPrecision(a >= 1000 ? 6 : 3)); };
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n) => String(n).split('').map((c) => SUP[c] || c).join('');
export const line = (x1, y1, x2, y2, w = 2, c = INK, ex = '') => `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${ex}/>`;
export const dash = (x1, y1, x2, y2, c = MUT, w = 1.5) => line(x1, y1, x2, y2, w, c, 'stroke-dasharray="4 3"');
export const text = (x, y, s, c = INK, fs = 13, anchor = 'middle') => `<text x="${P(x)}" y="${P(y)}" font-size="${fs}" font-weight="700" fill="${c}" text-anchor="${anchor}">${esc(s)}</text>`;
export const rect = (x, y, w, h, fill = CARD, stroke = INK, sw = 2, rx = 0, ex = '') => `<rect x="${P(x)}" y="${P(y)}" width="${P(w)}" height="${P(h)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${ex}/>`;
export const circ = (x, y, r, fill = CARD, stroke = INK, sw = 2) => `<circle cx="${P(x)}" cy="${P(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const dot = (x, y, c = INK, r = 4) => `<circle cx="${P(x)}" cy="${P(y)}" r="${r}" fill="${c}"/>`;
// an arrow between two points, with the head at (x2, y2) and an optional label beyond the tip
export function arr(x1, y1, x2, y2, c, label, o = {}) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), h = o.h || 7, sp = 0.45;
  const hx = [x2 - h * Math.cos(a - sp), y2 - h * Math.sin(a - sp), x2 - h * Math.cos(a + sp), y2 - h * Math.sin(a + sp)];
  const lx = x2 + (dx / L) * 12 + (o.lx || 0), ly = y2 + (dy / L) * 12 + (o.ly || 0) + 4;
  return `<g class="su-arrow">${line(x1, y1, x2 - (dx / L) * 2, y2 - (dy / L) * 2, o.w || 2.6, c, o.dash ? 'stroke-dasharray="4 3"' : '')}`
    + `<polygon points="${P(x2)},${P(y2)} ${P(hx[0])},${P(hx[1])} ${P(hx[2])},${P(hx[3])}" fill="${c}"/>`
    + (label ? text(lx, ly, label, c, o.fs || 14) : '') + '</g>';
}
// an arrow by angle (maths convention, up = 90) and length
export const arrA = (x, y, ang, len, c, label, o) => arr(x, y, x + len * Math.cos(ang * D), y - len * Math.sin(ang * D), c, label, o);
export const floor = (x1, x2, y) => rect(x1, y, x2 - x1, 10, LINE, INK, 2, 0, 'fill-opacity=".55"');
// numbered-axes helper for graphs: returns {X, Y} scalers from data to picture coordinates
export const scaler = (d0, d1, p0, p1) => (v) => p0 + ((v - d0) / (d1 - d0 || 1)) * (p1 - p0);
// parse "a,b;c,d" into [[a,b],[c,d]]
export const pairs = (s) => String(s).split(';').map((p) => p.split(',').map(Number));
// a label token from a spec: underscores are spaces ("1.5×10⁵_Pa" → "1.5×10⁵ Pa")
export const lab = (s) => String(s).replace(/_/g, ' ');
export const one = (o, k, d) => (o[k] ? o[k][0] : d);
export const numOf = (o, k, d) => (o[k] && o[k][0] !== '?' ? parseFloat(o[k][0]) : d);
