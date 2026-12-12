// Aggiunge a js/scenario-data.js la terra e i confini della Francia nella primavera del 1429 (Natural Earth 50m, pubblico dominio)
// Mappa grande (dicembre 2026): 90 × 63 cm alla stessa scala di prima (circa 20 km per cm), dall'Irlanda alla Slovenia
// e dalle Midlands a Barcellona. La mappa di prima (60 × 42) resta in "old", per le partite salvate prima.
const t = require('world-atlas/countries-50m.json'), tc = require('topojson-client');
const feats = tc.feature(t, t.objects.countries).features;
const V = [-8.8, 15.5, 53.0, 41.45], SZ = 90, CW = SZ * 4, CH = Math.round(SZ * 7 / 10) * 4;
const lonOf = i => V[0] + (i + .5) / CW * (V[1] - V[0]), latOf = j => V[2] + (j + .5) / CH * (V[3] - V[2]);
function inR(r, x, y) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
// A Inghilterra, B Borgogna, C Francia, D Angiò, E Bretagna, F Lorena
// I confini (più o meno) come negli atlanti storici della primavera del 1429.
const { inP, wob, lineAt } = require('./hist.js');
const CALAIS = [[1.6, 50.95], [1.72, 50.83], [1.95, 50.8], [2.15, 50.9], [2.12, 51.05], [1.85, 51.05]];
// l'Artois, le Fiandre francesi e il Boulonnais (Borgogna): a nord di questa linea
const ARTOIS = [[1.4, 50.38], [2.0, 50.3], [2.4, 50.15], [2.9, 49.97], [3.3, 49.86], [3.7, 49.92], [4.2, 49.98], [4.7, 50.05]];
// l'Alsazia (dell'Impero): la pianura del Reno, a est della cresta dei Vosgi
const ALSAZIA = [[7.35, 49.12], [8.4, 49.12], [7.7, 47.45], [7.15, 47.45], [7.0, 47.7], [7.15, 48.0], [7.2, 48.4], [7.3, 48.75]];
// la Lorena e il Barrois (con Metz, Toul e Verdun)
const LORENA = [[4.95, 48.95], [5.1, 49.25], [5.45, 49.45], [5.8, 49.58], [6.4, 49.5], [6.85, 49.22], [7.5, 49.1], [7.5, 48.6], [7.4, 48.0], [6.85, 47.9], [6.4, 47.95], [5.95, 48.1], [5.6, 48.32], [5.3, 48.42], [5.0, 48.58]];
// il ducato di Borgogna, la Franca Contea, l'Auxerrois, il Charolais e il Mâconnais
const BORGOGNA = [[3.15, 47.95], [3.6, 48.05], [4.0, 47.97], [4.4, 47.95], [4.75, 47.97], [5.2, 47.87], [5.6, 47.95], [6.0, 47.95], [6.4, 47.86], [6.8, 47.6], [7.05, 47.45], [6.9, 47.2], [6.4, 46.75],
  [6.0, 46.45], [5.6, 46.38], [5.2, 46.33], [4.9, 46.22], [4.6, 46.25], [4.2, 46.37], [3.95, 46.57], [3.88, 46.9], [3.6, 47.2], [3.35, 47.45], [3.05, 47.65]];
// la Savoia (con la Bresse e il Bugey)
const SAVOIA = [[4.95, 46.47], [5.4, 46.52], [6.1, 46.45], [6.5, 46.5], [7.6, 46.6], [7.6, 44.9], [6.9, 45.05], [6.6, 45.3], [6.1, 45.42], [5.8, 45.6], [5.55, 45.84], [5.3, 45.86], [5.05, 45.97], [4.95, 46.2]];
// la Bretagna: dalla baia di Mont-Saint-Michel a Fougères, Vitré, Châteaubriant, Ancenis e il paese di Retz
const BRETAGNA = [[-6, 48.95], [-2.05, 48.76], [-1.55, 48.66], [-1.42, 48.47], [-1.1, 48.4], [-1.05, 48.15], [-1.15, 47.95], [-1.35, 47.7], [-1.17, 47.45], [-1.1, 47.35],
  [-1.3, 47.18], [-1.38, 47.0], [-1.75, 46.94], [-2.25, 46.93], [-6, 46.9]];
// l'Angiò: Angers, Saumur, Château-Gontier e La Flèche
const ANGIO = [[-1.45, 47.76], [-0.85, 47.86], [-0.45, 47.83], [-0.1, 47.76], [0.2, 47.62], [0.25, 47.35], [0.1, 47.1], [-0.3, 47.0], [-0.75, 46.97], [-1.1, 47.05], [-1.45, 47.25]];
// la Guienna inglese: il Bordolese, l'Entre-deux-Mers, il Bazadais e le Lande
const GUIENNA = [[-1.6, 45.72], [-0.78, 45.62], [-0.52, 45.3], [-0.12, 45.08], [0.25, 44.93], [0.12, 44.4], [-0.2, 44.0], [-0.5, 43.7], [-0.9, 43.45], [-1.3, 43.2], [-1.8, 43.3], [-1.6, 44.3]];   // fino a Dax e Bayonne
// la Provenza (del duca d'Angiò): a est del Rodano, a sud della Durance, fino al Varo (Nizza è dei Savoia dal 1388)
const PROVENZA = [[4.65, 43.4], [4.75, 43.9], [5.3, 44.2], [5.8, 44.45], [6.4, 44.5], [6.9, 44.4], [6.95, 44.0], [7.2, 43.7], [7.0, 43.5], [6.2, 43.1], [5.0, 43.3]];
// il fronte: a nord gli Inglesi (Normandia, Maine, Parigi, la Beauce e la Champagne), a sud il re di Bourges con Orléans, Blois, Gien e Montargis
const FRONTE = [[-1.3, 47.78], [-0.85, 47.87], [-0.45, 47.84], [-0.1, 47.77], [0.25, 47.7], [0.6, 47.86], [1.0, 47.98], [1.35, 48.06], [1.6, 48.12], [1.9, 48.16], [2.2, 48.13], [2.5, 48.1], [2.8, 48.08], [3.15, 47.98], [3.3, 47.95], [9, 47.95]];
function who(n, lo0, la0) {
  const [lo, la] = wob(lo0, la0);
  switch (n) {
    case 'United Kingdom': return la0 < 55 ? 'A' : 'N';    // l'Inghilterra e il Galles (la Scozia no)
    case 'Ireland': return lo > -6.9 && la > 53.0 && la < 53.9 ? 'A' : 'N';   // il Pale intorno a Dublino
    case 'Jersey': case 'Guernsey': return 'A';
    case 'Belgium': return lo < 4.6 ? 'B' : 'N';           // le Fiandre e l'Hainaut
    case 'Netherlands': return (la > 51.75 && lo < 5.0) || (lo < 4.2 && la > 51.2) ? 'B' : 'N';   // l'Olanda e la Zelanda: dal 1428 del duca di Borgogna
    case 'France': {
      if (inP(CALAIS, lo0, la0)) return 'A';                          // Calais
      if (la > lineAt(ARTOIS, lo)) return 'B';                        // l'Artois e le Fiandre francesi (Arras, Lilla)
      if (inP(ALSAZIA, lo, la)) return 'N';
      if (inP(LORENA, lo, la)) return 'F';
      if (inP(BORGOGNA, lo, la)) return 'B';
      if (inP(SAVOIA, lo, la)) return 'N';
      if (inP(BRETAGNA, lo, la)) return 'E';
      if (inP(ANGIO, lo, la)) return 'D';
      if (inP(GUIENNA, lo, la)) return 'A';
      if (inP(PROVENZA, lo, la)) return 'D';
      if (la < 42.9 && lo > 2.0) return 'N';                         // il Rossiglione è del re d'Aragona
      if (la > lineAt(FRONTE, lo)) return 'A';
      return 'C';                                                      // il regno di Bourges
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
const prev = out.match(/\n    francia1429: (\{[^\n]*\})/), pv = prev && prev[1].match(/^\{ view: (\[[^\]]*\]), (?:sz: \d+, )?rle: ("[^"]*")/);
const oldPart = prev && prev[1].includes('old: {') ? prev[1].match(/, old: (\{[^}]*\})/)[1] : pv ? `{ view: ${pv[1]}, rle: ${pv[2]} }` : null;
out = out.replace(/,\n    francia1429: \{[^\n]*\}/, '');
out = out.replace(/(    roma218: \{[^\n]*\})/, `$1,\n    francia1429: { view: ${JSON.stringify(V)}, sz: ${SZ}, rle: ${JSON.stringify(rle.join(';'))}, terr: ${JSON.stringify(prow.join(';'))}${oldPart ? ', old: ' + oldPart : ''} }`);
if (!out.includes('// francia1429')) out = out.replace("(function (DM) {", "// francia1429 (primavera del 1429): A Inghilterra, B Borgogna, C Francia, D Angiò, E Bretagna, F Lorena.\n(function (DM) {");
require('fs').writeFileSync(process.argv[2], out);
const c = {}; pol.forEach(v => c[v] = (c[v] || 0) + 1); console.log(c);
let s = ''; for (let j = 0; j < CH; j += 3) { for (let i = 0; i < CW; i += 2) { const v = pol[j * CW + i]; s += v === 'S' ? '.' : v; } s += '\n'; } require('fs').writeFileSync(require('path').join(require('os').tmpdir(), 'fra1429.txt'), s);
