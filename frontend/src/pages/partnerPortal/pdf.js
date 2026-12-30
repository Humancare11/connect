// Makes a small, clean A4 PDF (bill or medical report) in the browser, without a library.
const map = { '‘': '\x91', '’': '\x92', '“': '\x93', '”': '\x94', '–': '\x96', '—': '\x97', '€': '\x80', '\u00a0': ' ' };
// eslint-disable-next-line no-control-regex
const enc = (t) => String(t).replace(/[‘’“”–—€\u00a0]/g, (c) => map[c]).replace(/[^\x00-\xff]/g, (c) => { const p = c.normalize('NFD')[0]; return p <= '\xff' ? p : '?'; }).replace(/[\\()]/g, '\\$&');
// Helvetica letter widths, enough to wrap lines and line up numbers on the right
const W = { ' ': 278, i: 222, j: 222, l: 222, f: 278, t: 278, r: 333, I: 278, '.': 278, ',': 278, ':': 278, '-': 333, '/': 278, m: 833, w: 722, M: 833, W: 944, s: 500, c: 500, k: 500, v: 500, x: 500, y: 500, z: 500, J: 500, A: 667, B: 667, E: 667, K: 667, P: 667, S: 667, V: 667, X: 667, Y: 667, C: 722, D: 722, H: 722, N: 722, R: 722, U: 722, G: 778, O: 778, Q: 778, F: 611, T: 611, Z: 611, '(': 333, ')': 333 };
const width = (t, size, bold) => ([...t].reduce((n, c) => n + (W[c] ?? 556), 0) / 1000) * size * (bold ? 1.06 : 1);
// A word that is wider than the line is cut into pieces, so nothing runs off the page
const pieces = (word, size, max, bold) => { const out = ['']; for (const c of word) { if (out.at(-1) && width(out.at(-1) + c, size, bold) > max) out.push(''); out[out.length - 1] += c; } return out; };
export function wrap(text, size, max, bold) {
  const out = [];
  for (const line of String(text).split('\n')) { let now = ''; for (const w of line.split(/\s+/).flatMap((x) => pieces(x, size, max, bold))) { const next = now ? now + ' ' + w : w; if (now && width(next, size, bold) > max) { out.push(now); now = w; } else now = next; } out.push(now); }
  return out;
}
export function makePdf(draw) {
  const pages = [[]]; let y = 780;
  const put = (s) => pages[pages.length - 1].push(s);
  const room = (h) => { if (y - h < 56) { pages.push([]); y = 780; } };
  const api = {
    text(t, { size = 11, bold, color = '0.04 0.08 0.2', x = 56, right, max = 483, gap = 1.45 } = {}) { for (const l of right ? [t] : wrap(t, size, max, bold)) { room(size * gap); y -= size * gap; put(`BT /${bold ? 'B' : 'F'} ${size} Tf ${color} rg ${(right ? 539 - width(String(l), size, bold) : x).toFixed(1)} ${y.toFixed(1)} Td (${enc(l)}) Tj ET`); } return api; },
    row(a, b, o = {}) { room(24); api.text(a, { ...o, color: '0.29 0.33 0.45', max: 150 }); const end = y; y += (o.size || 11) * 1.45; api.text(b, { ...o, x: 200, max: 339 }); y = Math.min(y, end) - 5; return api; },
    sum(a, b, o = {}) { room(30); const top = y; api.text(a, { ...o, max: 380 }); const end = y; y = top; api.text(b, { ...o, right: true }); y = Math.min(y, end) - 5; return api; },
    sign(lines) { const w = 190, ys = lines.flat().map((q) => q[1]), top = Math.min(...ys), h = Math.max(20, ((Math.max(...ys) - top) * w) / 1000); room(h + 12); const y0 = y - 6; put('0.04 0.08 0.2 RG 1.3 w 1 J 1 j'); for (const l of lines) put(l.map(([px, py], i) => `${(56 + (px * w) / 1000).toFixed(1)} ${(y0 - ((py - top) * w) / 1000).toFixed(1)} ${i ? 'l' : 'm'}`).join(' ') + ' S'); y = y0 - h - 6; return api; },
    line() { y -= 12; put(`0.83 0.86 0.93 RG 0.8 w 56 ${y} m 539 ${y} l S`); y -= 8; return api; },
    space(n = 12) { y -= n; return api; },
    band(t) { put(`0.063 0.255 0.784 rg 0 806 595 36 re f`); put(`BT /B 13 Tf 1 1 1 rg 56 819 Td (${enc(t)}) Tj ET`); return api; },
  };
  draw(api);
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  const kids = pages.map((p) => { const s = p.join('\n'); objs.push(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`); objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${objs.length} 0 R /Resources << /Font << /F 3 0 R /B 4 0 R >> >> >>`); return `${objs.length} 0 R`; });
  objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n'; const at = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([Uint8Array.from(out, (c) => c.charCodeAt(0))], { type: 'application/pdf' });
}
