// Aiuti per i confini storici (si usano in tutti i generatori degli scenari).
// I confini sono linee di punti [lon, lat] prese dagli atlanti storici (fiumi, montagne, vecchi confini),
// e il punto da controllare viene spostato di poco con un'onda dolce: così le linee non sembrano tirate col righello.
function inP(r, x, y) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
// onda: A gradi di ampiezza (circa un quadratino e mezzo della mappa)
const wob = (lo, la, A = .07) => [
  lo + A * (Math.sin(la * 7.3 + lo * 2.1) + .55 * Math.sin(la * 15.7 - lo * 11.3 + 1.3) + .3 * Math.sin(la * 31.1 + lo * 27.7 + 2.9)) / 1.85,
  la + A * .7 * (Math.sin(lo * 6.7 - la * 2.9 + .7) + .55 * Math.sin(lo * 14.3 + la * 12.1 + 2.2) + .3 * Math.sin(lo * 29.3 - la * 25.9 + .4)) / 1.85];
// la latitudine di una linea [[lon, lat], ...] (ordinata per lon) a una certa lon
function lineAt(L, lo) {
  if (lo <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++) if (lo <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * (lo - a) / (c - a); }
  return L[L.length - 1][1];
}
module.exports = { inP, wob, lineAt };
