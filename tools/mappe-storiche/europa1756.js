// Aggiunge a js/scenario-data.js la terra e i confini dell'Europa nell'agosto del 1756 (Natural Earth 50m, pubblico dominio)
// A Prussia, B Gran Bretagna e Hannover, C Austria, D Francia, E Russia, F Svezia, G Sassonia
// Mappa grande (dicembre 2026): 90 × 63 cm alla stessa scala di prima (circa 27 km per cm), dalla Manica a San Pietroburgo
// e da Milano a Stoccolma. La mappa di prima (60 × 42) resta in "old", per le partite salvate prima.
// Come per Legnano: ogni pezzo di terra va alla città più vicina, ma passare un fiume o una catena di monti "allunga la strada",
// così i confini cadono sui fiumi e sui crinali. Gli stati di oggi aiutano dove i confini non sono cambiati (Francia, Svezia, Ungheria…).
const t = require('world-atlas/countries-50m.json'), tc = require('topojson-client');
const feats = tc.feature(t, t.objects.countries).features;
const V = [-3.3, 31.2, 60.5, 44.3], SZ = 90, CW = SZ * 4, CH = Math.round(SZ * 7 / 10) * 4;
const lonOf = i => V[0] + (i + .5) / CW * (V[1] - V[0]), latOf = j => V[2] + (j + .5) / CH * (V[3] - V[2]);
function inR(r, x, y) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const { wob } = require('./hist.js');
// i fiumi del gioco (gli stessi di js/secret.js, mappa 'europa1756'): Reno, Weser, Elba, Oder, Vistola, Danubio
const RIVERS = [
  [[8.6, 47.6], [7.6, 47.57], [7.55, 47.8], [7.83, 48.58], [8.2, 49.0], [8.45, 49.5], [8.27, 50.0], [7.6, 50.35], [7.1, 50.73], [6.99, 50.94], [6.78, 51.23], [6.58, 51.66], [6.15, 51.85], [5.2, 51.95], [4.5, 51.9]],   // Reno
  [[9.65, 51.42], [9.45, 51.75], [9.36, 52.1], [9.0, 52.25], [8.92, 52.3], [9.15, 52.8], [8.8, 53.08], [8.55, 53.55], [8.4, 53.9]],   // Weser
  [[15.83, 50.25], [15.0, 50.15], [14.47, 50.35], [14.1, 50.55], [13.95, 50.95], [13.74, 51.065], [13.4, 51.18], [13.0, 51.56], [12.65, 51.86], [12.2, 51.9], [11.85, 51.95], [11.68, 52.13], [11.85, 52.5], [11.75, 53.0], [11.3, 53.15], [10.6, 53.38], [9.99, 53.54], [9.3, 53.75], [8.7, 53.88]],   // Elba
  [[17.6, 49.6], [18.2, 50.09], [17.92, 50.67], [17.47, 50.86], [17.03, 51.135], [16.08, 51.66], [15.1, 52.05], [14.58, 52.35], [14.62, 52.58], [14.28, 53.06], [14.64, 53.42], [14.6, 53.7]],   // Oder
  [[19.0, 50.0], [19.94, 50.04], [21.75, 50.68], [21.97, 51.42], [21.03, 52.24], [19.7, 52.55], [19.07, 52.65], [18.6, 53.01], [18.1, 53.12], [18.75, 53.48], [18.85, 53.73], [18.95, 54.3], [18.95, 54.36]],   // Vistola
  [[8.5, 47.95], [9.99, 48.4], [11.42, 48.76], [12.1, 49.02], [13.47, 48.57], [14.29, 48.33], [15.3, 48.2], [16.4, 48.25], [17.11, 48.12], [18.1, 47.76], [18.75, 47.8], [19.07, 47.75], [19.07, 47.5], [18.95, 46.4]],   // Danubio
  // solo nella mappa grande
  [[18.95, 46.4], [18.85, 45.9], [19.1, 45.5], [20.3, 45.2], [20.5, 44.82], [21.4, 44.75], [22.0, 44.6], [22.6, 44.6], [22.7, 44.2]],   // Danubio fino alle Porte di Ferro
  [[4.9, 47.9], [4.06, 48.3], [3.3, 48.4], [2.9, 48.55], [2.45, 48.8], [2.35, 48.86], [2.1, 48.95], [1.75, 49.07], [1.3, 49.3], [0.75, 49.42], [0.3, 49.46]],   // Senna
  [[4.05, 46.0], [4.1, 46.6], [3.1, 47.0], [2.85, 47.5], [2.4, 47.85], [1.9, 47.9], [1.33, 47.4], [0.7, 47.39], [-0.55, 47.47], [-1.55, 47.21], [-2.15, 47.28]],   // Loira
  [[-2.0, 51.7], [-1.25, 51.75], [-0.9, 51.55], [-0.5, 51.45], [-0.12, 51.5], [0.3, 51.47], [0.7, 51.5]],   // Tamigi
  [[7.3, 44.75], [7.6, 45.02], [7.89, 45.155], [8.2, 45.14], [8.45, 45.12], [8.64, 45.03], [8.73, 45.0], [9.0, 45.08], [9.27, 45.12], [9.5, 45.1], [9.69, 45.08], [9.88, 45.1], [10.02, 45.105], [10.25, 45.04], [10.45, 44.99], [10.8, 45.0], [11.13, 45.06], [11.4, 44.98], [11.62, 44.92], [12.0, 44.93], [12.25, 44.95], [12.45, 44.96]],   // Po
  [[30.2, 55.6], [28.8, 55.85], [27.5, 55.95], [26.5, 55.9], [25.9, 56.3], [25.0, 56.6], [24.1, 56.95], [24.0, 57.05]],   // Dvina
  [[26.6, 53.6], [25.4, 53.6], [24.4, 53.9], [24.0, 54.3], [23.95, 54.85], [23.6, 55.0], [22.8, 55.07], [22.0, 55.07], [21.5, 55.25], [21.25, 55.3]],   // Niemen
  [[30.4, 54.55], [30.33, 53.9], [30.1, 53.0], [30.4, 52.35], [30.55, 51.3], [30.55, 50.45], [31.2, 49.9]],   // Dnepr
  [[31.2, 59.9], [30.5, 59.85], [30.25, 59.93]]   // Neva
];
// monti che fanno da confine (non si disegnano come fiumi)
const RIDGES = [
  [[12.2, 50.3], [13.0, 50.55], [13.8, 50.75], [14.3, 50.85]],   // Monti Metalliferi
  [[14.6, 50.85], [15.5, 50.8], [16.3, 50.5], [17.2, 50.2], [17.6, 49.9]],   // Sudeti
  [[12.4, 49.9], [12.9, 49.3], [13.6, 48.85], [14.3, 48.6], [15.0, 48.7]],   // Selva Boema
  [[17.6, 49.6], [18.5, 49.4], [19.8, 49.25], [21.0, 49.35], [22.3, 49.1], [23.5, 48.5], [24.5, 47.9], [25.3, 47.3], [25.6, 46.6]],   // Carpazi
  [[6.0, 46.6], [7.5, 46.6], [9.0, 46.6], [10.5, 46.9], [12.0, 47.1], [13.5, 47.1], [15.0, 47.4], [16.0, 47.4]],   // Alpi
  [[7.0, 47.6], [7.1, 48.3], [7.4, 49.0]],   // Vosgi
  [[25.6, 46.5], [25.9, 45.8], [25.3, 45.45], [24.0, 45.4], [22.8, 45.3], [22.4, 44.9]]   // Carpazi del sud
];
const LINES = RIVERS.map(l => ({ l, p: 60 })).concat(RIDGES.map(l => ({ l, p: 90 })));
// [lon, lat, chi]: le città del 1756 e i loro dintorni
const S = (who, list) => list.map(([a, b]) => [a, b, who]);
const SEEDS = [].concat(
  // A Prussia: il Brandeburgo, la Pomerania, la Slesia con Glatz, Magdeburgo e Halberstadt, la Prussia orientale, i paesi sul Reno e in Vestfalia, la Frisia orientale
  S('A', [[13.4, 52.52], [12.55, 52.4], [11.63, 52.13], [11.05, 51.9], [11.97, 51.48], [14.65, 52.58], [14.55, 52.35], [13.86, 53.32], [12.5, 53.0], [14.55, 53.43], [15.57, 54.18], [16.18, 54.19], [17.03, 54.46], [15.2, 53.5], [16.0, 53.0], [15.24, 52.73],
    [17.03, 51.11], [16.48, 50.84], [16.08, 51.66], [16.16, 51.21], [17.92, 50.67], [16.65, 50.43], [17.33, 50.47], [18.4, 50.3], [17.5, 51.4], [15.5, 51.6], [14.33, 51.76],
    [20.51, 54.71], [21.13, 55.71], [21.88, 55.08], [21.8, 54.63], [22.36, 53.82], [21.77, 54.03], [19.95, 54.3], [20.9, 53.6],
    [8.92, 52.29], [8.53, 52.02], [6.62, 51.66], [6.14, 51.79], [7.32, 52.52], [7.21, 53.37], [7.6, 51.5]]),
  // B Hannover (con Brunswick e l'Assia-Kassel, alleati)
  S('B', [[9.73, 52.37], [10.52, 52.27], [9.93, 51.54], [10.08, 52.62], [10.41, 53.25], [9.48, 53.6], [9.23, 52.92], [9.49, 51.31], [8.77, 50.81], [9.36, 52.1], [10.57, 53.37], [8.9, 51.0]]),
  // C Austria: l'Austria, il Tirolo, la Boemia, la Moravia, la Slesia austriaca, l'Ungheria, la Transilvania, la Brisgovia; i Paesi Bassi austriaci si danno a parte
  S('C', [[16.37, 48.21], [14.29, 48.31], [15.44, 47.07], [11.39, 47.27], [11.35, 46.5], [13.85, 46.6], [14.42, 50.08], [16.6, 49.2], [17.25, 49.59], [13.38, 49.75], [14.47, 48.97], [15.83, 50.21], [12.37, 50.08], [15.6, 49.5], [13.4, 50.4],
    [17.9, 49.94], [18.63, 49.75], [17.11, 48.15], [19.04, 47.5], [21.26, 48.72], [21.63, 47.53], [17.63, 47.69], [19.15, 48.75], [20.3, 46.9], [18.2, 46.8], [16.6, 46.9], [22.29, 48.62], [21.92, 47.05], [23.6, 46.77], [23.0, 47.8], [24.5, 47.0], [7.85, 47.99], [9.6, 47.9], [9.8, 47.25]]),
  // D Francia (con la Lorena del re Stanislao, che è già come francese)
  S('D', [[7.75, 48.58], [6.18, 49.12], [6.18, 48.69], [3.06, 50.63], [4.03, 49.26], [5.04, 47.32], [6.02, 47.24], [7.36, 48.08], [4.95, 49.7], [3.5, 47.5], [5.5, 46.6]]),
  // E Russia: la Livonia e l'Estonia (Riga), oltre la Dvina
  S('E', [[24.1, 56.95], [25.3, 57.2], [26.0, 56.9]]),
  // F Svezia: la Pomerania svedese (Stralsund, Rügen, Greifswald) e Wismar
  S('F', [[13.08, 54.31], [13.38, 54.09], [13.4, 54.45], [13.69, 53.86], [11.47, 53.89]]),
  // G Sassonia (con la Lusazia)
  S('G', [[13.74, 51.05], [12.37, 51.34], [13.94, 50.96], [12.92, 50.83], [13.34, 50.92], [12.5, 50.72], [12.65, 51.87], [14.42, 51.18], [14.99, 51.15], [13.0, 51.56], [13.9, 51.45], [12.1, 51.1]]),
  // N di nessuno: la Polonia e la Lituania, la Curlandia, i Paesi Bassi, la Danimarca, il Meclemburgo, Amburgo, Brema, Lubecca, i vescovi e i principi del Reno, la Baviera, la Franconia, la Svevia, la Turingia, Salisburgo, la Svizzera
  S('N', [[16.93, 52.4], [21.0, 52.23], [18.65, 54.35], [18.6, 53.0], [19.4, 54.16], [20.48, 53.78], [19.94, 50.06], [22.57, 51.25], [23.16, 53.13], [23.83, 53.68], [25.28, 54.69], [23.9, 54.9], [19.12, 50.81], [18.09, 51.76],
    [19.7, 52.55], [24.03, 49.84], [23.7, 52.1], [23.3, 55.93], [23.72, 56.65], [21.01, 56.51], [17.9, 53.12], [18.0, 52.3], [20.0, 51.4], [22.0, 50.0], [25.0, 51.5], [25.5, 53.5], [22.3, 52.5], [17.5, 52.9], [16.6, 51.85],
    [10.13, 54.32], [9.99, 53.55], [8.8, 53.08], [10.69, 53.87], [11.41, 53.63], [12.1, 54.09], [12.4, 53.4], [11.1, 53.3], [8.21, 53.14], [7.63, 51.96], [6.96, 50.94], [6.78, 51.23], [6.08, 50.78], [6.64, 49.75], [8.27, 50.0], [8.68, 50.11],
    [8.47, 49.49], [9.18, 48.78], [9.93, 49.79], [11.08, 49.45], [10.89, 49.89], [11.58, 48.14], [12.1, 49.02], [10.9, 48.37], [11.03, 50.98], [11.33, 50.98], [10.7, 50.95], [11.58, 49.95], [13.04, 47.8], [13.45, 48.57], [12.5, 48.6],
    [10.0, 50.3], [7.4, 50.4], [8.0, 49.0], [7.0, 51.4], [8.2, 52.6], [9.2, 50.6], [10.2, 51.2], [12.0, 50.5], [9.7, 48.9], [8.5, 48.3]])
);
const KX = 70, KY = 111;   // km per grado (a 51° di latitudine)
function crosses(ax, ay, bx, by, L) { let n = 0; for (let i = 1; i < L.length; i++) { const [cx, cy] = L[i - 1], [dx, dy] = L[i]; const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx), d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); if ((d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0)) n++; } return n; }
function nearest(lo, la, only) {
  let best = 'N', bd = 1e9;
  const list = SEEDS.filter(s => !only || only.includes(s[2])).map(s => [s, Math.hypot((lo - s[0]) * KX, (la - s[1]) * KY)]).sort((a, b) => a[1] - b[1]);
  for (const [[sx, sy, w], d0] of list) {
    if (d0 >= bd) break;
    let d = d0;
    for (const L of LINES) d += crosses(lo, la, sx, sy, L.l) * L.p;
    if (d < bd) { bd = d; best = w; }
  }
  return best;
}
const DVINA = [[21, 57.1], [23.5, 57.05], [24.1, 56.95], [25.0, 56.6], [26.0, 56.3]];
function lineAt(L, lo) { if (lo <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (lo <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * (lo - a) / (c - a); } return L[L.length - 1][1]; }
function who(n, lo0, la0) {
  const [lo, la] = wob(lo0, la0, .12);
  switch (n) {
    case 'France': return lo > 5.85 && lo < 7.2 && la > 45.05 && la < 46.45 ? 'N' : 'D';   // la Savoia è del re di Sardegna
    case 'Sweden': case 'Åland': return 'F';
    case 'Finland': return lo > 26.9 ? 'E' : 'F';                         // la Finlandia è svedese, ma Viborg è russa dal 1721
    case 'United Kingdom': case 'Isle of Man': case 'Jersey': case 'Guernsey': return 'B';   // il re Giorgio II
    case 'Belgium': case 'Luxembourg': return 'C';                       // i Paesi Bassi austriaci
    case 'Hungary': case 'Slovakia': case 'Slovenia': case 'Croatia': return 'C';
    case 'Serbia': return la > 44.85 ? 'C' : 'N';                         // il Banato e la Bačka sono austriaci, Belgrado è dei Turchi
    case 'Estonia': return 'E';
    case 'Latvia': return la > lineAt(DVINA, lo) ? 'E' : 'N';             // la Curlandia è dei Polacchi
    case 'Russia': return lo < 23 ? 'A' : 'E';                            // Königsberg (oggi Kaliningrad) è prussiana
    case 'Lithuania': return lo < 21.6 && la > 55.3 ? 'A' : 'N';         // il paese di Memel
    case 'Netherlands': case 'Denmark': case 'Norway': case 'Switzerland': case 'Liechtenstein': case 'Belarus': case 'Moldova': return 'N';
    case 'Romania': return lo < 25.3 && la > 45.4 ? 'C' : 'N';           // la Transilvania e il Banato sì, la Moldavia e la Valacchia no
    case 'Ukraine': return lo > 30.0 && la > 49.6 ? 'E' : lo < 22.9 && la < 48.9 ? 'C' : 'N';   // Kiev è russa
    case 'Italy':                                                        // il Tirolo, Gorizia e Trieste, il ducato di Milano e Mantova
      return la > 46.3 || (lo > 13.3 && la > 45.55) || (lo > 8.6 && lo < 9.55 && la > 45.0 && la < 46.0) || (lo > 10.4 && lo < 11.0 && la > 44.9 && la < 45.3) ? 'C' : 'N';
    case 'Czechia': return nearest(lo, la, 'AC');                       // la Boemia e la Moravia (Glatz è prussiana)
    case 'Austria': return nearest(lo, la, 'CN');                       // Salisburgo è dell'arcivescovo
    case 'Poland': return nearest(lo, la, 'AGN');
    case 'Germany': return nearest(lo, la, 'ABCDFGN');
    default: return 'N';
  }
}
const rings = [];
feats.forEach(f => {
  const g = f.geometry; if (!g) return;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  polys.forEach(p => {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; p[0].forEach(([x, y]) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); });
    if (b - a > 300) {   // la Russia passa il meridiano 180: le longitudini negative diventano > 180, così il contorno resta intero
      p = p.map(r => r.map(([x, y]) => [x < 0 ? x + 360 : x, y]));
      a = 1e9; b = -1e9; p[0].forEach(([x]) => { a = Math.min(a, x); b = Math.max(b, x); });
    }
    if (b < V[0] - 1 || a > V[1] + 1 || d < V[3] - 1 || c > V[2] + 1) return; rings.push({ n: f.properties.name, p, bb: [a, b, c, d] });
  });
});
const pol = [];
for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
  const lo = lonOf(i), la = latOf(j); let v = 'S';
  for (const R of rings) {
    if (lo < R.bb[0] || lo > R.bb[1] || la < R.bb[2] || la > R.bb[3]) continue;
    if (inR(R.p[0], lo, la) && !R.p.slice(1).some(h => inR(h, lo, la))) { v = who(R.n, lo, la); break; }
  }
  pol.push(v);
}
const rle = []; for (let j = 0; j < CH; j++) { const row = []; let cur = 0, n = 0; for (let i = 0; i < CW; i++) { const v = pol[j * CW + i] === 'S' ? 0 : 1; if (v === cur) n++; else { row.push(n.toString(36)); cur = v; n = 1; } } row.push(n.toString(36)); rle.push(row.join(',')); }
const prow = []; for (let j = 0; j < CH; j++) { let s = '', cur = pol[j * CW], n = 0; for (let i = 0; i < CW; i++) { const v = pol[j * CW + i]; if (v === cur) n++; else { s += cur + n.toString(36); cur = v; n = 1; } } s += cur + n.toString(36); prow.push(s); }
let out = require('fs').readFileSync(process.argv[2], 'utf8');
// la mappa di prima (60 × 42): si tiene per le partite salvate prima
const prev = out.match(/\n    europa1756: (\{[^\n]*\})/), pv = prev && prev[1].match(/^\{ view: (\[[^\]]*\]), (?:sz: \d+, )?maker: 'europa1756', rle: ("[^"]*")/);
const oldPart = prev && prev[1].includes('old: {') ? prev[1].match(/, old: (\{[^}]*\})/)[1] : pv ? `{ view: ${pv[1]}, rle: ${pv[2]} }` : null;
out = out.replace(/,\n    europa1756: \{[^\n]*\}/, '');
out = out.replace(/(    francia1429: \{[^\n]*\})/, `$1,\n    europa1756: { view: ${JSON.stringify(V)}, sz: ${SZ}, maker: 'europa1756', rle: ${JSON.stringify(rle.join(';'))}, terr: ${JSON.stringify(prow.join(';'))}${oldPart ? ', old: ' + oldPart : ''} }`);
if (!out.includes('// europa1756')) out = out.replace("(function (DM) {", "// europa1756 (agosto 1756): A Prussia, B Hannover, C Austria, D Francia, E Russia, F Svezia, G Sassonia.\n(function (DM) {");
require('fs').writeFileSync(process.argv[2], out);
const c = {}; pol.forEach(v => c[v] = (c[v] || 0) + 1); console.log(c);
let s = ''; for (let j = 0; j < CH; j += 3) { for (let i = 0; i < CW; i += 2) { const v = pol[j * CW + i]; s += v === 'S' ? '.' : v; } s += '\n'; } require('fs').writeFileSync(require('path').join(require('os').tmpdir(), 'europa1756.txt'), s);
