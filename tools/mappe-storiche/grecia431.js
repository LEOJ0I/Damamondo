// Aggiunge a js/scenario-data.js la terra e i confini dell'Egeo nella primavera del 431 a.C. (Natural Earth 50m, pubblico dominio)
const t = require('world-atlas/countries-50m.json'), tc = require('topojson-client');
const feats = tc.feature(t, t.objects.countries).features;
const V = [19.2, 28.0, 41.25, 36.4], CW = 240, CH = 168;
const lonOf = i => V[0] + (i + .5) / CW * (V[1] - V[0]), latOf = j => V[2] + (j + .5) / CH * (V[3] - V[2]);
function inR(r, x, y) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
// A Atene, B Sparta, C Corinto, D Tebe, E Argo, F Macedonia
// I confini (più o meno) come negli atlanti storici della primavera del 431 a.C.; le isole tutte intere.
const { wob } = require('./hist.js'), Gr = require('./greek.js');
function who(n, lo0, la0, ring) {
  switch (n) {
    case 'North Macedonia': case 'Macedonia': return 'F';
    case 'Greece': {
      const isl = Gr.island(ring);
      if (isl) {
        if (isl === 'Leucade') return 'C';                        // colonia di Corinto
        return isl === 'Creta' ? 'N' : 'A';                       // le isole della Lega di Delo, Corcira, Cefalonia e Zacinto
      }
      const [lo, la] = wob(lo0, la0, .05);
      if (Gr.at('AMFIPOLI', lo, la)) return 'A';                  // Anfipoli, colonia di Atene
      if (Gr.at('PANGEO', lo, la)) return 'F';                    // il monte Pangeo
      if (Gr.at('PALLENE', lo0, la0)) return 'C';                 // la penisola di Pallene, con Potidea (colonia di Corinto)
      if (Gr.maced(lo, la) && lo < 23.65) return 'F';             // la Macedonia
      if (lo0 > 20.5 && lo0 < 20.8 && la0 > 38.55 && la0 < 38.9) return 'C';   // Leucade, se è attaccata alla terra
      if (Gr.at('NAUPATTO', lo, la)) return 'A';                  // Naupatto
      if (Gr.at('PLATEA', lo, la)) return 'A';                    // Platea
      if (Gr.at('BEOZIA', lo, la)) return 'D';                    // la Beozia
      if (Gr.at('MEGARIDE', lo, la)) return 'C';                  // Megara
      if (Gr.at('ATTICA', lo, la)) return 'A';                    // l'Attica
      if (Gr.pelop(lo, la)) {                                     // il Peloponneso
        if (Gr.at('CORINZIA', lo, la)) return 'C';
        if (Gr.at('ARGOLIDE', lo, la)) return 'E';
        if (Gr.acaia(lo, la)) return 'N';                         // l'Acaia resta fuori
        return 'B';
      }
      return 'N';
    }
    default: return 'N';
  }
}
const rings = [];
feats.forEach(f => {
  const g = f.geometry; if (!g) return;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  polys.forEach(p => {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; p[0].forEach(([x, y]) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); });
    if (b - a > 300) return;
    if (b < V[0] - 1 || a > V[1] + 1 || d < V[3] - 1 || c > V[2] + 1) return; rings.push({ n: f.properties.name, p, bb: [a, b, c, d] });
  });
});
const pol = [];
for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
  const lo = lonOf(i), la = latOf(j); let v = 'S';
  for (const R of rings) {
    if (lo < R.bb[0] || lo > R.bb[1] || la < R.bb[2] || la > R.bb[3]) continue;
    if (inR(R.p[0], lo, la) && !R.p.slice(1).some(h => inR(h, lo, la))) { v = who(R.n, lo, la, R); break; }
  }
  pol.push(v);
}
const rle = []; for (let j = 0; j < CH; j++) { const row = []; let cur = 0, n = 0; for (let i = 0; i < CW; i++) { const v = pol[j * CW + i] === 'S' ? 0 : 1; if (v === cur) n++; else { row.push(n.toString(36)); cur = v; n = 1; } } row.push(n.toString(36)); rle.push(row.join(',')); }
const prow = []; for (let j = 0; j < CH; j++) { let s = '', cur = pol[j * CW], n = 0; for (let i = 0; i < CW; i++) { const v = pol[j * CW + i]; if (v === cur) n++; else { s += cur + n.toString(36); cur = v; n = 1; } } s += cur + n.toString(36); prow.push(s); }
let out = require('fs').readFileSync(process.argv[2], 'utf8');
out = out.replace(/,\n    grecia431: \{[^\n]*\}/, '');
out = out.replace(/(    grecia480: \{[^\n]*\})/, `$1,\n    grecia431: { view: ${JSON.stringify(V)}, rle: ${JSON.stringify(rle.join(';'))}, terr: ${JSON.stringify(prow.join(';'))} }`);
if (!out.includes('// grecia431')) out = out.replace("(function (DM) {", "// grecia431 (primavera del 431 a.C.): A Atene, B Sparta, C Corinto, D Tebe, E Argo, F Macedonia.\n(function (DM) {");
require('fs').writeFileSync(process.argv[2], out);
const c = {}; pol.forEach(v => c[v] = (c[v] || 0) + 1); console.log(c);
let s = ''; for (let j = 0; j < CH; j += 3) { for (let i = 0; i < CW; i += 2) { const v = pol[j * CW + i]; s += v === 'S' ? '.' : v; } s += '\n'; } require('fs').writeFileSync(require('path').join(require('os').tmpdir(), 'gre431.txt'), s);
