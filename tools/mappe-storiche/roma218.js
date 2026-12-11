// Aggiunge a js/scenario-data.js la terra e i confini del Mediterraneo occidentale nella primavera del 218 a.C. (Natural Earth 50m, pubblico dominio)
const t = require('world-atlas/countries-50m.json'), tc = require('topojson-client');
const feats = tc.feature(t, t.objects.countries).features;
// Mappa grande (dicembre 2026): 90 × 63 cm alla stessa scala di prima (circa 60 km per cm), dal Portogallo ad Alessandria
// e dal Sahara alla Manica. La mappa di prima (60 × 42) resta in "old", per le partite salvate prima.
const V = [-9.8, 37.15, 55.5, 30.0], SZ = 90, CW = SZ * 4, CH = Math.round(SZ * 7 / 10) * 4;
const lonOf = i => V[0] + (i + .5) / CW * (V[1] - V[0]), latOf = j => V[2] + (j + .5) / CH * (V[3] - V[2]);
function inR(r, x, y) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
// A Annibale (Spagna cartaginese), B Cartagine, C Roma, D Siracusa, E Galli, F Numidi, G Macedonia
// I confini (più o meno) come negli atlanti storici della primavera del 218 a.C.
const { inP, wob, lineAt } = require('./hist.js');
// la Spagna dei Barca: a sud di questa linea (la valle del Guadiana, il Tago vicino a Toledo, la costa fino all'Ebro)
const IBERIA = [[-9.5, 37.75], [-7.5, 38.0], [-6.5, 38.6], [-5.5, 39.3], [-4.5, 39.9], [-3.5, 40.15], [-2.5, 40.45], [-1.5, 40.55], [-0.6, 40.85], [0.3, 40.95], [0.9, 40.75], [5, 40.75]];
// il confine nord di Roma: la Magra, l'Appennino e il Rubicone (Rimini è romana)
const ROMA_N = [[9.5, 44.0], [10.0, 44.05], [10.6, 44.18], [11.3, 44.12], [11.9, 44.02], [12.3, 44.02], [12.45, 44.2], [13, 44.2]];
// i Veneti, alleati di Roma ma indipendenti: oltre l'Adige
const VENETI = [[11.2, 45.15], [11.4, 45.6], [11.8, 46.1], [12.6, 46.25], [13.6, 46.2], [13.8, 45.6], [12.5, 45.0], [11.6, 45.05]];
// il regno di Gerone: Siracusa, Leontini, Akrai e Tauromenio
const GERONE = [[15.35, 37.92], [15.05, 37.8], [14.78, 37.45], [14.62, 37.0], [14.85, 36.55], [15.4, 36.55]];
// Marsiglia e la sua costa (alleata di Roma)
const MASSALIA = [[4.55, 43.55], [5.0, 43.62], [5.6, 43.52], [6.2, 43.35], [6.9, 43.62], [7.25, 43.78], [7.45, 43.6], [7.45, 42.9], [4.55, 42.9]];
// Cartagine e i Numidi: a est di questa linea, Cartagine
const NUMIDIA = [[8.75, 37.2], [8.85, 36.5], [8.95, 36.0], [8.8, 35.4], [9.3, 34.8], [10.0, 34.2], [10.5, 33.5]];
// la Macedonia di Filippo V: la Macedonia, la Tessaglia fino alle Termopili (a est del Pindo) e l'Eubea; più la rocca di Corinto
const MACEDONIA = [[19.9, 42.3], [21.0, 42.35], [22.4, 42.35], [23.1, 41.75], [23.8, 41.3], [24.35, 41.0], [24.4, 40.6], [23.8, 39.9], [23.3, 39.1], [22.6, 38.75], [22.2, 38.85], [21.6, 39.3], [21.15, 39.9], [20.7, 40.5], [20.5, 41.1], [20.4, 41.75]];
const EUBEA = [[22.8, 39.1], [23.5, 39.1], [24.7, 38.15], [24.5, 37.9], [23.9, 38.25], [23.2, 38.75]];
// il protettorato romano in Illiria (dal 229 a.C.): la costa da Epidamno ad Apollonia, fino ai monti
const ILLIRIA = [[19.3, 41.6], [19.85, 41.6], [19.95, 41.0], [19.95, 40.45], [19.3, 40.45]];
const lonOn = (L, la) => { for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i]; if (la <= b && la >= d) return a + (c - a) * (la - b) / (d - b); } return la > L[0][1] ? L[0][0] : L[L.length - 1][0]; };
// i monti dell'Atlante: a nord i Numidi, a sud il deserto
const ATLANTE = [[-2.5, 34.6], [0, 35.0], [2, 35.3], [4, 35.4], [6, 35.15], [8.3, 34.95], [9, 34.7]];
// la costa degli Emporia (Leptis), di Cartagine fino agli Altari dei Fileni
const SIRTE = [[11.5, 32.4], [13.5, 32.3], [15.0, 31.9], [16.6, 30.8], [18.6, 30.2], [19.5, 30.2]];
function who(n, lo0, la0) {
  const [lo, la] = wob(lo0, la0, .1);
  switch (n) {
    case 'Spain': case 'Portugal': case 'Gibraltar':
      if (lo0 > 1 && la0 < 40.2) return 'B';                    // le Baleari: di Cartagine
      return la < lineAt(IBERIA, lo) ? 'A' : 'N';               // il sud e la costa fino all'Ebro: Annibale; il resto: Celtiberi e Lusitani
    case 'Italy': case 'San Marino': case 'Vatican':
      if (inP(GERONE, lo, la)) return 'D';
      if (la0 < 38.5 || lo0 < 10 && la0 < 41.5) return 'C';      // Sicilia e Sardegna: romane dopo la prima guerra
      if (la < lineAt(ROMA_N, lo)) return 'C';
      if (inP(VENETI, lo, la)) return 'N';
      return 'E';                                               // la pianura del Po, la Liguria e le Alpi: i Galli
    case 'France':
      if (lo0 > 8 && la0 < 43.1) return 'C';                    // la Corsica
      if (inP(MASSALIA, lo, la)) return 'C';
      return 'E';
    case 'Switzerland': case 'Liechtenstein': case 'Monaco': case 'Belgium': case 'Luxembourg': return 'E';   // tutta la Gallia
    case 'Germany': return la < 48.6 || (lo < 7.6 + (la - 47.5) * .1 && la < 51.0) ? 'E' : 'N';   // fino al Reno e a Colonia (e a sud del Danubio, i Celti delle Alpi)
    case 'Albania': case 'Montenegro': return inP(ILLIRIA, lo, la) ? 'C' : 'N';
    case 'Greece': case 'Macedonia': case 'North Macedonia': case 'Bulgaria':
      if (inP(EUBEA, lo, la) || Math.hypot(lo0 - 22.88, la0 - 37.9) < .22) return 'G';
      return inP(MACEDONIA, lo, la) ? 'G' : 'N';
    case 'Slovenia': case 'Croatia': return 'N';
    case 'Tunisia': return la > 33.6 ? (lo > lonOn(NUMIDIA, la) ? 'B' : 'F') : 'N';
    case 'Libya': return la > lineAt(SIRTE, lo) && lo0 < 19 ? 'B' : 'N';
    case 'Malta': return 'B';
    case 'Algeria': return la > lineAt(ATLANTE, lo) ? 'F' : 'N';   // il deserto: di nessuno
    default: return 'N';
  }
}
const rings = [];
feats.forEach(f => {
  const g = f.geometry; if (!g) return;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  polys.forEach(p => {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; p[0].forEach(([x, y]) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); });
    if (b - a > 300) {   // la Russia passa il meridiano 180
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
const prev = out.match(/\n    roma218: (\{[^\n]*\})/), pv = prev && prev[1].match(/^\{ view: (\[[^\]]*\]), (?:sz: \d+, )?rle: ("[^"]*")/);
const oldPart = prev && prev[1].includes('old: {') ? prev[1].match(/, old: (\{[^}]*\})/)[1] : pv ? `{ view: ${pv[1]}, rle: ${pv[2]} }` : null;
out = out.replace(/,\n    roma218: \{[^\n]*\}/, '');
out = out.replace(/(    secessione1861: \{[^\n]*\})/, `$1,\n    roma218: { view: ${JSON.stringify(V)}, sz: ${SZ}, rle: ${JSON.stringify(rle.join(';'))}, terr: ${JSON.stringify(prow.join(';'))}${oldPart ? ', old: ' + oldPart : ''} }`);
out = out.replace('// roma218 (primavera del 218 a.C.): A Annibale (Spagna cartaginese), B Cartagine, C Roma, D Siracusa, E Galli, F Numidi.\n', '// roma218 (primavera del 218 a.C.): A Annibale (Spagna cartaginese), B Cartagine, C Roma, D Siracusa, E Galli, F Numidi, G Macedonia.\n');
require('fs').writeFileSync(process.argv[2], out);
const c = {}; pol.forEach(v => c[v] = (c[v] || 0) + 1); console.log(c);
let s = ''; for (let j = 0; j < CH; j += 3) { for (let i = 0; i < CW; i += 2) { const v = pol[j * CW + i]; s += v === 'S' ? '.' : v; } s += '\n'; } require('fs').writeFileSync(require('path').join(require('os').tmpdir(), 'rom.txt'), s);
