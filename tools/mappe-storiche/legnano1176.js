// Aggiunge a js/scenario-data.js la terra e i confini della Lombardia nella primavera del 1176 (Natural Earth 50m, pubblico dominio)
// A Impero, B Monferrato, C Lega Lombarda, D Lega Veronese, E Venezia, F Cremona
// I confini seguono i fiumi e le montagne: ogni pezzo di terra va alla città più vicina, ma passare un fiume o un crinale
// "allunga la strada", così i confini cadono quasi sempre sui fiumi (come i contadi veri delle città).
const t = require('world-atlas/countries-50m.json'), tc = require('topojson-client');
const feats = tc.feature(t, t.objects.countries).features;
const V = [6.9, 13.1, 46.8, 43.85], CW = 240, CH = 168;
const lonOf = i => V[0] + (i + .5) / CW * (V[1] - V[0]), latOf = j => V[2] + (j + .5) / CH * (V[3] - V[2]);
function inR(r, x, y) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const { inP, wob } = require('./hist.js');
// i fiumi del gioco (gli stessi di js/secret.js, mappa 'lombardia'): Po, Ticino, Adda, Mincio, Adige, Tanaro
const RIVERS = [
  [[7.3, 44.75], [7.6, 45.02], [7.89, 45.155], [8.2, 45.14], [8.45, 45.12], [8.64, 45.03], [8.73, 45.0], [9.0, 45.08], [9.27, 45.12], [9.5, 45.1], [9.69, 45.08], [9.88, 45.1], [10.02, 45.105], [10.25, 45.04], [10.45, 44.99], [10.8, 45.0], [11.13, 45.06], [11.4, 44.98], [11.62, 44.92], [12.0, 44.93], [12.25, 44.95], [12.45, 44.96]],   // Po
  [[8.63, 45.73], [8.72, 45.55], [8.8, 45.47], [8.9, 45.37], [9.02, 45.25], [9.16, 45.165], [9.27, 45.12]],   // Ticino
  [[9.4, 45.84], [9.45, 45.74], [9.52, 45.6], [9.52, 45.52], [9.535, 45.31], [9.65, 45.24], [9.79, 45.19], [9.88, 45.1]],   // Adda
  [[10.69, 45.44], [10.67, 45.3], [10.71, 45.2], [10.76, 45.19], [10.84, 45.17], [10.95, 45.05], [11.0, 45.04]],   // Mincio
  [[11.35, 46.5], [11.2, 46.25], [11.1, 46.07], [11.03, 45.89], [10.95, 45.72], [10.88, 45.56], [11.0, 45.435], [11.1, 45.38], [11.31, 45.19], [11.7, 45.1], [12.08, 45.14], [12.31, 45.15]],   // Adige
  [[7.9, 44.55], [8.05, 44.75], [8.2, 44.885], [8.45, 44.92], [8.6, 44.97], [8.73, 45.0]]   // Tanaro
];
// altri fiumi e crinali che fanno da confine (non si disegnano: allungano solo la strada)
const BORDERS = [
  [[8.26, 45.82], [8.38, 45.6], [8.45, 45.32], [8.53, 45.12]],   // Sesia (Vercelli di qua, Novara di là)
  [[10.07, 45.66], [9.97, 45.5], [10.0, 45.35], [10.25, 45.2], [10.45, 45.07], [10.55, 45.03]],   // Oglio
  [[11.75, 45.9], [11.73, 45.77], [11.8, 45.5], [11.95, 45.4], [12.2, 45.2]],   // Brenta
  [[12.25, 46.1], [12.2, 45.95], [12.35, 45.75], [12.65, 45.5]],   // Piave
  [[9.4, 46.05], [9.8, 46.03], [10.2, 46.05], [10.45, 46.15]],   // le Orobie (la Valtellina di là)
  [[7.6, 44.3], [8.3, 44.43], [8.9, 44.55], [9.5, 44.5], [10.0, 44.35], [10.6, 44.25], [11.2, 44.1], [11.6, 44.05], [12.2, 43.9]],   // l'Appennino
  [[10.75, 45.95], [11.0, 45.8], [11.3, 45.85], [11.6, 45.95], [12.0, 46.05]]   // i monti tra Verona, Vicenza e Trento
];
const LINES = RIVERS.map((l, i) => ({ l, p: i === 0 ? 40 : 28 })).concat(BORDERS.map((l, i) => ({ l, p: i >= 4 ? 45 : 22 })));
// i semi: [lon, lat, chi] (le città del 1176 e i loro borghi)
const SEEDS = [
  // A Impero: Pavia e l'Oltrepò, Como e il Ticino, la Valtellina, Trento e Bolzano, il Friuli del patriarca di Aquileia
  [9.16, 45.19, 'A'], [9.01, 44.99, 'A'], [9.08, 45.81, 'A'], [8.95, 46.0, 'A'], [9.02, 46.19, 'A'], [9.87, 46.17, 'A'], [9.4, 46.32, 'A'],
  [11.12, 46.07, 'A'], [11.35, 46.5, 'A'], [11.04, 45.89, 'A'], [12.22, 46.14, 'A'], [12.66, 45.96, 'A'], [13.0, 46.1, 'A'], [12.95, 45.85, 'A'],
  // B Monferrato
  [7.89, 45.19, 'B'], [8.26, 45.05, 'B'], [8.45, 45.13, 'B'], [8.1, 44.95, 'B'],
  // C Lega Lombarda: Milano, Monza, il Seprio, Lecco, Lodi, Bergamo, Brescia e le sue valli, Novara, Vercelli, Biella, Tortona, Alessandria, Acqui, Piacenza, Bobbio, Parma, Reggio
  [9.19, 45.46, 'C'], [9.27, 45.58, 'C'], [8.82, 45.82, 'C'], [9.4, 45.85, 'C'], [9.5, 45.31, 'C'], [9.67, 45.7, 'C'], [10.22, 45.54, 'C'], [10.3, 45.95, 'C'], [10.5, 45.6, 'C'],
  [8.62, 45.45, 'C'], [8.42, 45.32, 'C'], [8.05, 45.57, 'C'], [8.86, 44.9, 'C'], [8.61, 44.91, 'C'], [8.47, 44.68, 'C'], [9.69, 45.05, 'C'], [9.39, 44.77, 'C'], [10.33, 44.8, 'C'], [10.63, 44.7, 'C'],
  // D Lega Veronese: Verona, Vicenza, Padova, Treviso, Mantova, Ferrara, Modena, Bologna, Legnago, Bassano, Este, Rovigo, Feltre, Conegliano
  [10.99, 45.44, 'D'], [11.55, 45.55, 'D'], [11.88, 45.41, 'D'], [12.24, 45.67, 'D'], [10.79, 45.16, 'D'], [11.62, 44.84, 'D'], [10.93, 44.65, 'D'], [11.34, 44.49, 'D'],
  [11.31, 45.19, 'D'], [11.73, 45.77, 'D'], [11.66, 45.23, 'D'], [11.79, 45.07, 'D'], [11.9, 46.02, 'D'], [12.3, 45.89, 'D'],
  // E Venezia (il Dogado: le lagune da Cavarzere a Grado)
  [12.33, 45.44, 'E'], [12.28, 45.22, 'E'], [12.88, 45.6, 'E'],
  // F Cremona (Crema è distrutta: le sue terre sono dei Cremonesi)
  [10.02, 45.13, 'F'], [9.69, 45.36, 'F'], [10.42, 44.99, 'F'], [9.95, 45.27, 'F'],
  // N di nessuno: Torino, Ivrea, Aosta, Asti, Cuneo, Genova, Savona, la Lunigiana, Lucca, Pistoia, la Romagna
  [7.68, 45.07, 'N'], [7.87, 45.47, 'N'], [7.32, 45.74, 'N'], [8.2, 44.9, 'N'], [7.55, 44.39, 'N'], [8.93, 44.41, 'N'], [8.48, 44.31, 'N'],
  [9.82, 44.1, 'N'], [10.5, 43.84, 'N'], [10.92, 43.93, 'N'], [12.2, 44.42, 'N'], [11.71, 44.35, 'N'], [11.88, 44.29, 'N'], [12.57, 44.06, 'N'], [11.25, 43.85, 'N']
];
const DOGADO = [[12.13, 45.12], [12.2, 45.3], [12.24, 45.45], [12.35, 45.56], [12.6, 45.63], [12.9, 45.73], [13.2, 45.78], [13.2, 45.5], [12.6, 45.38], [12.4, 45.05]];
// la laguna di Venezia: acqua (le città sono sulla riva)
const LAGUNA = [[12.15, 45.2], [12.25, 45.17], [12.3, 45.24], [12.42, 45.4], [12.55, 45.48], [12.45, 45.52], [12.33, 45.5], [12.26, 45.45], [12.22, 45.32]];
const KX = 78, KY = 111;   // km per grado
function crosses(ax, ay, bx, by, L) { let n = 0; for (let i = 1; i < L.length; i++) { const [cx, cy] = L[i - 1], [dx, dy] = L[i]; const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx), d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); if ((d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0)) n++; } return n; }
function plain(lo, la) {
  let best = 'N', bd = 1e9;
  for (const [sx, sy, w] of SEEDS) {
    let d = Math.hypot((lo - sx) * KX, (la - sy) * KY);
    if (d >= bd) continue;
    for (const L of LINES) d += crosses(lo, la, sx, sy, L.l) * L.p;
    if (d < bd) { bd = d; best = w; }
  }
  return best;
}
function who(n, lo0, la0) {
  const [lo, la] = wob(lo0, la0, .035);
  switch (n) {
    case 'Switzerland': case 'Austria': case 'Liechtenstein': case 'Slovenia': case 'Croatia': return 'A';   // l'Impero, oltre le Alpi
    case 'Italy': case 'San Marino': case 'Vatican': {
      if (inP(DOGADO, lo, la)) return 'E';
      return plain(lo, la);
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
  if (!inR(LAGUNA, lo, la)) for (const R of rings) {
    if (lo < R.bb[0] || lo > R.bb[1] || la < R.bb[2] || la > R.bb[3]) continue;
    if (inR(R.p[0], lo, la) && !R.p.slice(1).some(h => inR(h, lo, la))) { v = who(R.n, lo, la); break; }
  }
  pol.push(v);
}
const rle = []; for (let j = 0; j < CH; j++) { const row = []; let cur = 0, n = 0; for (let i = 0; i < CW; i++) { const v = pol[j * CW + i] === 'S' ? 0 : 1; if (v === cur) n++; else { row.push(n.toString(36)); cur = v; n = 1; } } row.push(n.toString(36)); rle.push(row.join(',')); }
const prow = []; for (let j = 0; j < CH; j++) { let s = '', cur = pol[j * CW], n = 0; for (let i = 0; i < CW; i++) { const v = pol[j * CW + i]; if (v === cur) n++; else { s += cur + n.toString(36); cur = v; n = 1; } } s += cur + n.toString(36); prow.push(s); }
let out = require('fs').readFileSync(process.argv[2], 'utf8');
out = out.replace(/,\n    legnano1176: \{[^\n]*\}/, '');
out = out.replace(/(    roma218: \{[^\n]*\})/, `$1,\n    legnano1176: { view: ${JSON.stringify(V)}, maker: 'lombardia', rle: ${JSON.stringify(rle.join(';'))}, terr: ${JSON.stringify(prow.join(';'))} }`);
if (!out.includes('// legnano1176')) out = out.replace("(function (DM) {", "// legnano1176 (primavera del 1176): A Impero, B Monferrato, C Lega Lombarda, D Lega Veronese, E Venezia, F Cremona.\n(function (DM) {");
require('fs').writeFileSync(process.argv[2], out);
const c = {}; pol.forEach(v => c[v] = (c[v] || 0) + 1); console.log(c);
let s = ''; for (let j = 0; j < CH; j += 3) { for (let i = 0; i < CW; i += 2) { const v = pol[j * CW + i]; s += v === 'S' ? '.' : v; } s += '\n'; } require('fs').writeFileSync(require('path').join(require('os').tmpdir(), 'legnano1176.txt'), s);
