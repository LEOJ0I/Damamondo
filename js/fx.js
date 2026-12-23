// Damamondo – animazioni ed effetti: truppe che viaggiano, bombe in volo, esplosioni, cantieri, dado, scosse.
// Come funziona: prima di un'azione l'interfaccia fa una "foto" della partita (snap); dopo, react() confronta
// le due foto e sceglie animazioni e suoni. Le regole (gli altri file) non sanno niente di tutto questo.
// Le animazioni si disegnano su un canvas trasparente sopra la mappa (#fxc), grande quanto la parte visibile.
// Fasi: "prima" (es. la bomba vola: la mappa mostra ancora com'era, un tocco salta) → commit (la mappa si aggiorna)
// → "dopo" (esplosione, cantiere, numeri dei danni: non bloccano il gioco).
(function (DM) {
  'use strict';
  const P = DM.Prefs, $ = id => document.getElementById(id);
  const T = DM.TROOPS, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  const lerp = (a, b, p) => a + (b - a) * p;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const FX = DM.FX = {
    hidden: { u: new Set(), s: new Set() },   // truppe ed edifici che la mappa non disegna (li disegna l'animazione)
    busy: false,                               // fase "prima": i tocchi saltano l'animazione
    get on() { return !!P.get('anim') && !FX.quick; },
    quick: false,                              // turno di un bot "più veloce": niente animazioni né suoni
    log: []                                    // ultime animazioni (per le prove)
  };

  // ---------- il motore ----------
  let cv = null, cx = null, anims = [], raf = 0, run = null, shakeA = 0, shake0 = 0, shakeDur = 1;
  const now = () => performance.now();
  function overlay() {
    if (!cv) cv = $('fxc');
    return cv;
  }
  // trasformazione: centimetri della mappa → pixel del canvas delle animazioni
  function frame() {
    const c = overlay(), map = $('c');
    if (!c || !map) return null;
    const r = c.getBoundingClientRect(), m = map.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    cx = c.getContext('2d');
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, w, h);
    const Z = DM.ui.Z;
    return { Z, d, ox: m.left - r.left, oy: m.top - r.top, w: r.width, h: r.height, world: () => cx.setTransform(d * Z, 0, 0, d * Z, d * (m.left - r.left), d * (m.top - r.top)), screen: () => cx.setTransform(d, 0, 0, d, 0, 0) };
  }
  // quando si muove solo il tempo (pioggia, onde, sabbia) bastano 30 disegni al secondo: la batteria dura di più
  let calm = false, last = 0, seen = '';
  function loop() {
    raf = 0;
    const t = now(), vp = $('vp'), pos = vp ? vp.scrollLeft + ',' + vp.scrollTop + ',' + DM.ui.Z : '';
    if (calm && !anims.length && !trails.length && shakeA <= 0 && t - last < 30 && t >= last && pos === seen) { raf = requestAnimationFrame(loop); return; }
    last = t; seen = pos;
    const F = frame();
    // scossa dello schermo
    const box = $('vpw');
    if (box) {
      const p = (t - shake0) / shakeDur;
      if (p < 1 && shakeA > 0) {
        const a = shakeA * (1 - p) * (1 - p);
        box.style.transform = `translate(${rnd(-a, a).toFixed(1)}px, ${rnd(-a, a).toFixed(1)}px)`;
      } else if (box.style.transform) { box.style.transform = ''; shakeA = 0; }
    }
    // ambiente (Classico: pioggia, nebbia, vento): si disegna a ogni fotogramma finché c'è
    const amb = F && FX.ambientDraw && FX.on && !document.hidden && FX.ambientDraw();
    if (amb) { F.world(); cx.save(); try { amb(cx, t / 1000, F); } catch (e) { /* niente */ } cx.restore(); }
    // sopra la mappa, a ogni fotogramma: la Stella cometa (premio del Creatore) che gira attorno alla Capitale
    const ov = F && FX.on && !document.hidden && DM.game && !$('game').hidden && DM.cometSites && DM.cometSites(DM.game);
    if (ov && ov.length) { F.world(); cx.save(); try { ov.forEach(s => DM.drawComet(cx, s, t / 1000, F.Z)); } catch (e) { /* niente */ } cx.restore(); }
    // 🧪 Assedio: fuoco, fumo e bandiere al vento (siegeart.js)
    const sg = F && FX.on && !document.hidden && DM.game && !$('game').hidden && DM.siegeLive && DM.siegeLive(DM.game);
    if (sg) { F.world(); cx.save(); try { sg(cx, t / 1000, F); } catch (e) { /* niente */ } cx.restore(); }
    // tracce che restano un po' e svaniscono da sole (orme della Marcia): non bloccano il gioco
    trails = trails.filter(a => {
      const p = (t - a.t0) / a.life;
      if (p >= 1) return false;
      if (F) { F.world(); cx.save(); try { a.draw(cx, p, F); } catch (e) { /* niente */ } cx.restore(); }
      return true;
    });
    anims = anims.filter(a => {
      const p = a.dur > 0 ? (t - a.t0) / a.dur : 1;
      if (p >= 1 || a.run.dead) { a.done(); return false; }
      if (p >= 0 && F && a.draw) { F.world(); cx.save(); try { a.draw(cx, Math.max(0, p), F); } catch (e) { if (!FX.err) { FX.err = e; console.warn('animazione:', e); } } cx.restore(); }
      return true;
    });
    calm = !!amb && !sg && !(ov && ov.length);
    if (anims.length || shakeA > 0 || amb || sg || trails.length || (ov && ov.length)) raf = requestAnimationFrame(loop);
    else if (F) cx.setTransform(1, 0, 0, 1, 0, 0);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  let trails = [];
  FX.trail = (life, draw) => { if (!FX.on) return; trails.push({ t0: now(), life: life * 1000, draw }); kick(); };

  // Un'esecuzione: le animazioni di una sola azione
  function newRun(commit) {
    const R = {
      dead: false, skipping: false, committed: false, hides: [],
      commit() {
        if (R.committed) return;
        R.committed = true; FX.busy = false;
        commit();
      },
      // animazione di "dur" secondi: draw(cx, p da 0 a 1, F) in centimetri della mappa
      anim(dur, draw, delay) {
        if (R.dead || R.skipping || !FX.on || document.hidden) return Promise.resolve();
        return new Promise(done => { anims.push({ t0: now() + (delay || 0) * 1000, dur: dur * 1000, draw, done, run: R }); kick(); });
      },
      wait: s => R.anim(s, null),
      sfx(name, o, delay) { if (!R.dead && !R.skipping && (!FX.quick || name === 'turn')) DM.Sfx.play(name, o, delay); },
      buzz(name) { if (!R.dead && !R.skipping) DM.Sfx.buzz(name); },
      shake(px, s) {
        if (R.dead || R.skipping || !FX.on) return;
        if (px >= shakeA * .6) { shakeA = px; shake0 = now(); shakeDur = s * 1000; kick(); }
      },
      hideU(ids) { if (!FX.on || R.skipping || R.dead) return; ids.forEach(id => { FX.hidden.u.add(id); R.hides.push(['u', id]); }); },
      hideS(ids) { if (!FX.on || R.skipping || R.dead) return; ids.forEach(id => { FX.hidden.s.add(id); R.hides.push(['s', id]); }); },
      unhide() {
        if (!R.hides.length) return;
        R.hides.forEach(([k, id]) => FX.hidden[k].delete(id)); R.hides = [];
        if (R.committed && DM.redraw) DM.redraw();
      }
    };
    return R;
  }
  // Ferma subito tutto (nuova azione, menu, animazioni spente)
  FX.ambient = () => kick();   // riaccende il ciclo (dopo ogni disegno della mappa)
  FX.finish = function () {
    if (run) { run.dead = true; if (!run.committed) run.commit(); run.unhide(); }
    anims.forEach(a => a.done()); anims = [];
    FX.hidden.u.clear(); FX.hidden.s.clear();
    shakeA = 0; const box = $('vpw'); if (box) box.style.transform = '';
    hideDice(); FX.busy = false;
    if (cx && cv) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); }
  };
  // Un tocco durante la fase "prima": salta (senza suoni) fino alla fine
  FX.skip = function () {
    if (!run || run.dead) return;
    run.skipping = true;
    anims.filter(a => a.run === run).forEach(a => { a.run = { dead: true }; a.done(); });
    anims = anims.filter(a => !a.run.dead);
    hideDice();
    shakeA = 0;
  };
  // Esegue lo "script" di un'azione. commit: aggiorna la mappa e i pannelli.
  FX.play = async function (script, commit) {
    FX.finish();
    const R = run = newRun(commit);
    FX.busy = true;
    try { await script(R); } catch (e) { /* in caso di errore la partita si aggiorna lo stesso */ }
    R.commit();
    await Promise.resolve();
    R.unhide();
    if (run === R) run = null;
  };

  // ---------- disegni riutilizzabili ----------
  const minCm = (F, px) => px / F.Z;   // misura minima in cm per non sparire quando la mappa è piccola
  function puff(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
  function parts(n, f) { const a = []; for (let i = 0; i < n; i++) a.push(f(i)); return a; }
  function text(c, F, x, y, s, col, p) {
    F.screen();
    const sx = F.ox + x * F.Z, sy = F.oy + y * F.Z - 10 - 26 * easeOut(p);
    c.globalAlpha = p < .7 ? 1 : 1 - (p - .7) / .3;
    c.font = 'bold 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(s, sx, sy); c.fillStyle = col; c.fillText(s, sx, sy);
    c.globalAlpha = 1; F.world();
  }
  function sparkle(R, x, y, col, n, size) {
    const ps = parts(n || 8, i => ({ a: i / (n || 8) * TAU + rnd(-.3, .3), v: rnd(.6, 1.1), s: rnd(.6, 1.2) }));
    return R.anim(.7, (c, p, F) => {
      const k = Math.max(size || .5, minCm(F, 14));
      ps.forEach(q => {
        const d = k * q.v * easeOut(p), sx = x + Math.cos(q.a) * d, sy = y + Math.sin(q.a) * d, r = k * .14 * q.s * (1 - p);
        c.globalAlpha = 1 - p; c.fillStyle = col; c.beginPath();
        for (let j = 0; j < 8; j++) { const rr = j % 2 ? r * .35 : r; c.lineTo(sx + Math.cos(j * Math.PI / 4) * rr, sy + Math.sin(j * Math.PI / 4) * rr); }
        c.fill();
      });
      c.globalAlpha = 1;
    });
  }
  // posizione lungo una spezzata (pts) alla frazione p
  function along(pts, p) {
    let tot = 0; const seg = [];
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
    if (!tot) return pts[pts.length - 1];
    let d = p * tot;
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) { const q = seg[i] ? Math.min(1, d / seg[i]) : 1; return [lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)]; }
      d -= seg[i];
    }
    return pts[pts.length - 1];
  }
  const pathLen = pts => pts.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
  const detail = () => P.get('detail') !== false;

  // truppe in viaggio: items = [{u, pts}] (u: la truppa com'è dopo la mossa; pts: il percorso)
  // premio Fanteria: le orme degli scarponi dietro ai Soldati (e agli eserciti con Soldati) che marciano; svaniscono dopo un po'
  function marchPrints(R, G, items, dur) {
    const its = items.filter(it => DM.marchOf && DM.marchOf(G, it.u.o) && DM.armyOf(G, it.u).some(v => v.t === 'S') && pathLen(it.pts) > .2);
    if (!its.length) return;
    FX.trail(dur + 1.6, (c, p, F) => {
      const t = p * (dur + 1.6), q = ease(Math.min(1, t / dur)), fade = t > dur ? 1 - (t - dur) / 1.6 : 1;
      its.forEach(it => {
        const r = DM.unitRadius(it.u, F.Z), L = pathLen(it.pts), step = r * .8, n = Math.floor(L * q / step);
        for (let i = 1; i <= n; i++) {
          const a = (i * step) / L, [x, y] = along(it.pts, a), [x2, y2] = along(it.pts, Math.min(1, a + .01)), ang = Math.atan2(y2 - y, x2 - x), side = i % 2 ? 1 : -1;
          if (L * q - i * step < r * .9) continue;   // non sotto il pallino
          c.save(); c.translate(x + Math.cos(ang + Math.PI / 2) * side * r * .3, y + Math.sin(ang + Math.PI / 2) * side * r * .3); c.rotate(ang + Math.PI / 2);
          c.globalAlpha = .85 * fade * (.45 + .55 * i / Math.max(1, n));
          c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(0, -r * .07, r * .17, r * .26, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, r * .28, r * .15, r * .13, 0, 0, TAU); c.fill();
          c.fillStyle = '#2b1d14'; c.beginPath(); c.ellipse(0, -r * .07, r * .13, r * .22, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, r * .28, r * .11, r * .09, 0, 0, TAU); c.fill();
          c.restore();
        }
      });
      c.globalAlpha = 1;
    });
  }
  function travel(R, G, items) {
    if (!items.length) return Promise.resolve();
    const len = Math.max(...items.map(i => pathLen(i.pts)));
    const dur = clamp(.35 + len * .07, .45, 1.2);
    R.hideU(items.flatMap(i => i.ids));
    const kinds = items.map(i => T[i.u.t].kind);
    R.sfx('move', { kind: kinds[0], t: items[0].u.t, dur });
    return R.anim(dur, (c, p, F) => {
      const q = ease(p);
      items.forEach(it => {
        const [x, y] = along(it.pts, q), k = T[it.u.t].kind, r = DM.unitRadius(it.u, F.Z);
        let lift = 0;
        if (k === 'air') { lift = Math.sin(p * Math.PI) * r * 1.2; puff(c, x, y + r * .2, r * .8, '#000', .18); }
        else if (k === 'land') lift = Math.abs(Math.sin(p * Math.PI * Math.max(2, Math.round(len * 1.5)))) * r * .25;
        else lift = Math.sin(p * Math.PI * 6) * r * .08;
        if (k === 'land' && p < .95) puff(c, x - (it.pts[it.pts.length - 1][0] - it.pts[0][0]) * .02, y + r * .5, r * .45 * (1 - p), '#c9b98f', .45);
        if (k === 'sea') { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = r * .15; c.beginPath(); c.arc(x, y, r * (1.15 + .15 * Math.sin(p * 20)), 0, TAU); c.stroke(); }
        DM.drawUnit(c, G, Object.assign(Object.create(it.u), { x, y: y - lift }), F.Z, detail(), {});
      });
    });
  }
  // nuova truppa: spunta con un anello
  function spawn(R, G, u) {
    R.hideU([u.id]);
    return R.anim(.45, (c, p, F) => {
      const r = DM.unitRadius(u, F.Z), s = p < .7 ? easeOut(p / .7) * 1.15 : lerp(1.15, 1, (p - .7) / .3);
      c.strokeStyle = DM.PLAYER_COLORS[u.o]; c.globalAlpha = 1 - p; c.lineWidth = r * .25;
      c.beginPath(); c.arc(u.x, u.y, r * (1 + p * 1.6), 0, TAU); c.stroke(); c.globalAlpha = 1;
      c.translate(u.x, u.y); c.scale(s, s); c.translate(-u.x, -u.y);
      DM.drawUnit(c, G, u, F.Z, detail(), {});
    });
  }
  // truppa eliminata: sbuffo di fumo
  function poof(R, x, y) {
    const ps = parts(7, i => ({ a: i / 7 * TAU, v: rnd(.4, 1) }));
    return R.anim(.65, (c, p, F) => {
      const k = Math.max(.5, minCm(F, 12));
      ps.forEach(q => puff(c, x + Math.cos(q.a) * k * q.v * easeOut(p), y + Math.sin(q.a) * k * q.v * easeOut(p) - p * k * .4, k * .35 * (1 - p * .4), '#9aa0a6', .75 * (1 - p)));
    });
  }
  // cantiere: polvere, impalcatura, l'edificio sale e prende forma, luccichio finale (circa 1 secondo)
  function construct(R, G, s, dur) {
    dur = dur || 1;
    R.hideS([s.id]);
    const dust = parts(10, i => ({ a: i / 10 * TAU + rnd(-.2, .2), v: rnd(.8, 1.3) }));
    const sparks = parts(4, i => ({ t: .2 + i * .17, a: rnd(0, TAU) }));
    R.sfx('build', { dur });
    return R.anim(dur, (c, p, F) => {
      const z = DM.siteSize(s, F.Z) * 1.15, x = s.x, y = s.y;
      // polvere attorno
      dust.forEach(q => { const pp = clamp(p / .5, 0, 1); puff(c, x + Math.cos(q.a) * z * (1 + q.v * pp), y + Math.sin(q.a) * z * (.7 + q.v * pp * .6), z * .35 * (1 - pp * .5), '#d8c9a3', .7 * (1 - pp)); });
      // l'edificio sale da terra (si scopre dal basso verso l'alto e si allunga)
      const g = clamp((p - .15) / .65, 0, 1);
      if (g > 0) {
        c.save();
        c.beginPath(); c.rect(x - z * 1.6, y + z * 1.2 - g * z * 2.8, z * 3.2, g * z * 2.8 + z * .2); c.clip();
        const sy = p > .8 ? lerp(1.12, 1, (p - .8) / .2) : lerp(.5, 1.12, g);
        c.translate(x, y + z); c.scale(p > .8 ? sy : 1, sy); c.translate(-x, -y - z);
        DM.drawSite(c, G, s, F.Z, detail());
        c.restore();
      }
      // impalcatura di legno
      const fa = p < .8 ? clamp(p / .15, 0, 1) : 1 - (p - .8) / .2;
      c.globalAlpha = fa; c.strokeStyle = '#8a5a2b'; c.lineWidth = Math.max(.05, minCm(F, 1.6)); c.lineCap = 'round';
      const h = z * 1.25;
      c.beginPath();
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { c.moveTo(x + a * h, y + b * h); c.lineTo(x + a * h, y + b * h - h * .5); });
      c.rect(x - h, y - h, 2 * h, 2 * h);
      c.moveTo(x - h, y); c.lineTo(x + h, y);
      c.moveTo(x - h, y - h); c.lineTo(x, y); c.lineTo(x - h, y + h); c.moveTo(x + h, y - h); c.lineTo(x, y); c.lineTo(x + h, y + h);
      c.stroke();
      c.fillStyle = '#5e3b17'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { c.beginPath(); c.arc(x + a * h, y + b * h, c.lineWidth * 1.3, 0, TAU); c.fill(); });
      c.globalAlpha = 1;
      // scintille delle martellate
      sparks.forEach(q => { const d = (p - q.t) / .12; if (d > 0 && d < 1) for (let j = 0; j < 5; j++) { const a = q.a + j * 1.2; puff(c, x + Math.cos(q.a) * h * .8 + Math.cos(a) * z * .5 * d, y + Math.sin(q.a) * h * .8 + Math.sin(a) * z * .5 * d, z * .07, '#ffe08a', 1 - d); } });
      // lampo finale
      if (p > .82) { const q = (p - .82) / .18; c.strokeStyle = '#fff'; c.globalAlpha = 1 - q; c.lineWidth = z * .15; c.beginPath(); c.arc(x, y, z * (1 + q * 1.2), 0, TAU); c.stroke(); c.globalAlpha = 1; }
    });
  }
  // edificio distrutto: trema, si abbassa e sparisce nella polvere
  function crumble(R, G, s) {
    const deb = parts(12, () => ({ a: rnd(0, TAU), v: rnd(.5, 1.4), r: rnd(.5, 1) }));
    R.sfx('crumble');
    return R.anim(.9, (c, p, F) => {
      const z = DM.siteSize(s, F.Z), j = (1 - p) * z * .12;
      if (p < .6) { c.save(); c.globalAlpha = 1 - p / .6; c.translate(rnd(-j, j), p * z * .6); DM.drawSite(c, G, s, F.Z, detail()); c.restore(); }
      deb.forEach(q => puff(c, s.x + Math.cos(q.a) * z * 1.6 * q.v * easeOut(p), s.y + Math.sin(q.a) * z * q.v * easeOut(p), z * .12 * q.r, '#5b4a3a', 1 - p));
      for (let i = 0; i < 5; i++) puff(c, s.x + (i - 2) * z * .45, s.y + z * .3 - p * z * .8, z * (.45 + p * .5), '#a39e93', .55 * (1 - p));
    });
  }
  // un pezzo di muro (porta, torre) che crolla: trema, si abbassa e sparisce nella polvere; i sassi (o le assi) volano dai due lati
  function wallFall(R, w, delay) {   // (il suono lo sceglie chi la chiama: wallCrash o gateBreak)
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const wood = !!w.gate, big = !!w.tower;
    const deb = parts(big ? 22 : 14, () => ({ t: rnd(.05, .95), s: rnd(-1, 1), v: rnd(.4, 1.2), r: rnd(.5, 1), a: rnd(0, TAU) }));
    const dust = parts(big ? 9 : 6, i => ({ t: (i + .5) / (big ? 9 : 6), s: rnd(-.3, .3), r: rnd(.8, 1.2) }));
    return R.anim(big ? 1.5 : 1.2, (c, p, F) => {
      const K = Math.max(.5, minCm(F, 26));
      if (p < .45) {   // il muro trema e affonda
        const q = p / .45, j = (1 - q) * .06;
        c.save(); c.globalAlpha = 1 - q; c.translate(rnd(-j, j), q * .25);
        c.lineCap = 'butt'; c.strokeStyle = '#3d3329'; c.lineWidth = big ? .46 : .32; c.beginPath(); c.moveTo(w.x1, w.y1); c.lineTo(w.x2, w.y2); c.stroke();
        c.strokeStyle = wood ? '#9b6a35' : '#9a8a78'; c.lineWidth = big ? .32 : .2; c.stroke();
        if (big) { c.fillStyle = '#7d6e5e'; c.fillRect(w.x - .3, w.y - .3, .6, .6); }
        c.restore();
      }
      deb.forEach(d => {   // i pezzi volano fuori e ricadono
        const e = easeOut(Math.min(1, p * 1.6)), x = w.x1 + dx * d.t + nx * d.s * K * 1.3 * d.v * e, y = w.y1 + dy * d.t + ny * d.s * K * 1.3 * d.v * e - Math.sin(Math.min(1, p * 1.6) * Math.PI) * K * .35 * d.v;
        c.globalAlpha = p < .8 ? 1 : (1 - p) / .2;
        if (wood) { c.strokeStyle = '#5a3a1a'; c.lineWidth = .06; c.beginPath(); c.moveTo(x - Math.cos(d.a + p * 6) * .15, y - Math.sin(d.a + p * 6) * .15); c.lineTo(x + Math.cos(d.a + p * 6) * .15, y + Math.sin(d.a + p * 6) * .15); c.stroke(); }
        else { c.fillStyle = '#8d7f70'; c.beginPath(); c.arc(x, y, .07 * d.r * (big ? 1.4 : 1), 0, TAU); c.fill(); }
        c.globalAlpha = 1;
      });
      dust.forEach(d => {   // la nuvola di polvere che si allarga e svanisce
        const x = w.x1 + dx * d.t + nx * d.s, y = w.y1 + dy * d.t + ny * d.s - p * K * .4;
        puff(c, x, y, K * (.25 + p * .7) * d.r * (big ? 1.3 : 1), wood ? '#8a7a66' : '#b3a998', .75 * (1 - p));
      });
    }, delay);
  }
  // esplosione: lampo, palla di fuoco, onda d'urto, schegge, fumo. big = Superbomba
  function explosion(R, x, y, big, rocks) {
    const deb = parts((big ? 26 : 14) * (rocks ? 2 : 1), () => ({ a: rnd(0, TAU), v: rnd(.5, 1.2), r: rnd(.5, 1) * (rocks ? 1.8 : 1) }));
    const smoke = parts(big ? 12 : 7, () => ({ a: rnd(0, TAU), v: rnd(.2, .9), r: rnd(.6, 1.1) }));
    const dur = big ? 2.3 : 1;
    return R.anim(dur, (c, p, F) => {
      const K = big ? Math.max(1.6, minCm(F, 80)) : Math.max(.9, minCm(F, 44));
      // lampo su tutto lo schermo (solo la Superbomba)
      if (big && p < .18) { F.screen(); c.fillStyle = '#fff'; c.globalAlpha = .75 * (1 - p / .18); c.fillRect(0, 0, F.w, F.h); c.globalAlpha = 1; F.world(); }
      // onda d'urto
      [0, big ? .12 : 99].forEach(d => { const q = (p - d) / (big ? .5 : .45); if (q > 0 && q < 1) { c.strokeStyle = big ? '#fff6c8' : '#ffe2a8'; c.globalAlpha = .9 * (1 - q); c.lineWidth = K * .1 * (1 - q); c.beginPath(); c.arc(x, y, K * (.3 + q * (big ? 2.2 : 1.5)), 0, TAU); c.stroke(); c.globalAlpha = 1; } });
      // palla di fuoco
      const f = clamp(p / (big ? .3 : .22), 0, 1), fr = K * (.3 + .7 * easeOut(f)) * (p < .45 ? 1 : 1 - (p - .45) * .9);
      const al = p < .4 ? 1 : Math.max(0, 1 - (p - .4) / .4);
      if (al > 0) {
        const g = c.createRadialGradient(x, y, 0, x, y, Math.max(.01, fr));
        g.addColorStop(0, 'rgba(255,255,235,' + al + ')'); g.addColorStop(.3, 'rgba(255,214,80,' + al + ')');
        g.addColorStop(.65, 'rgba(255,120,30,' + .95 * al + ')'); g.addColorStop(.9, 'rgba(190,50,20,' + .6 * al + ')'); g.addColorStop(1, 'rgba(120,30,10,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, Math.max(.01, fr), 0, TAU); c.fill();
      }
      // schegge
      deb.forEach((q, i) => { const d = K * 1.3 * q.v * easeOut(clamp(p * 1.6, 0, 1)), fall = rocks ? p * p * K * .8 : 0; puff(c, x + Math.cos(q.a) * d, y + Math.sin(q.a) * d + fall, K * .05 * q.r, rocks && i % 2 ? '#8a7a66' : p < .3 ? '#ffb347' : '#3a2f2a', 1 - p); });
      // fumo che sale
      smoke.forEach(q => { const s = clamp((p - .15) / .85, 0, 1); if (s > 0) puff(c, x + Math.cos(q.a) * K * q.v * .8, y + Math.sin(q.a) * K * q.v * .5 - s * K * .7, K * .3 * q.r * (1 + s), '#6f6a64', .55 * (1 - s)); });
      // Superbomba: fungo
      if (big && p > .15) {
        const m = clamp((p - .15) / .6, 0, 1), fade = p > .7 ? 1 - (p - .7) / .3 : 1, top = y - K * 1.9 * easeOut(m);
        c.globalAlpha = .85 * fade;
        const sg = c.createLinearGradient(0, y, 0, top);
        sg.addColorStop(0, '#5d4b3f'); sg.addColorStop(1, '#b9774a');
        c.fillStyle = sg; c.beginPath(); c.moveTo(x - K * .22, y); c.quadraticCurveTo(x - K * .12, (y + top) / 2, x - K * .16, top); c.lineTo(x + K * .16, top); c.quadraticCurveTo(x + K * .12, (y + top) / 2, x + K * .22, y); c.fill();
        const cr = K * (.4 + .5 * easeOut(m));
        const cg = c.createRadialGradient(x, top, 0, x, top, cr);
        cg.addColorStop(0, '#ffd27a'); cg.addColorStop(.5, '#d0703a'); cg.addColorStop(1, '#5d4b3f');
        c.fillStyle = cg; c.beginPath(); c.ellipse(x, top, cr * 1.25, cr * .7, 0, 0, TAU); c.fill();
        c.globalAlpha = 1;
        // alone delle radiazioni
        c.strokeStyle = '#9be82a'; c.globalAlpha = .7 * fade; c.lineWidth = K * .06; c.setLineDash([K * .15, K * .1]);
        c.beginPath(); c.arc(x, y, (DM.BOMB.superbomba.radR || .5) + Math.sin(p * 30) * .02, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      }
    });
  }
  // bomba in volo: arco, ombra a terra che si avvicina. Bomba: palla nera con la miccia. Superbomba: razzo con la fiamma.
  function bombFlight(R, x0, y0, x1, y1, big, dyn) {
    const L = Math.hypot(x1 - x0, y1 - y0), dur = big ? clamp(.9 + L * .03, 1.1, 1.8) : clamp(.55 + L * .035, .65, 1.25);
    const trail = [];
    R.sfx(dyn ? 'fuseFly' : big ? 'superFly' : 'bombFly', { dur });
    return R.anim(dur, (c, p, F) => {
      const K = big ? Math.max(.55, minCm(F, 20)) : Math.max(.38, minCm(F, 14));
      const q = big ? p * p * (3 - 2 * p) : p;
      const gx = lerp(x0, x1, q), gy = lerp(y0, y1, q), hgt = Math.sin(q * Math.PI) * (Math.max(1.5, L * .35) + K * 2), sc = 1 + Math.sin(q * Math.PI) * .6;
      const bx = gx, by = gy - hgt;
      trail.push([bx, by]); if (trail.length > (big ? 22 : 12)) trail.shift();
      // ombra
      puff(c, gx, gy, K * .6 * (.5 + q * .5), '#000', .25);
      // scia
      trail.forEach((t, i) => puff(c, t[0], t[1] + K * .2, K * (big ? .32 : .18) * (i / trail.length), big ? '#f4f1ea' : '#a7a29a', .5 * i / trail.length));
      c.save(); c.translate(bx, by); c.scale(sc, sc);
      if (dyn) {   // stile da miniera: mazzo di candelotti di dinamite con la miccia accesa
        c.rotate(p * 7);
        const n = big ? 5 : 3, k = K * (big ? .9 : .75);
        for (let i = 0; i < n; i++) { const dx = (i - (n - 1) / 2) * k * .24; c.fillStyle = '#d6332a'; c.fillRect(dx - k * .11, -k * .42, k * .22, k * .84); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(dx - k * .09, -k * .4, k * .05, k * .8); }
        c.fillStyle = '#3a2a1a'; c.fillRect(-k * .12 * n - k * .06, -k * .08, k * .24 * n + k * .1, k * .14);
        c.strokeStyle = '#c8a26a'; c.lineWidth = k * .05; c.beginPath(); c.moveTo(0, -k * .42); c.quadraticCurveTo(k * .2, -k * .65, k * .1, -k * .78); c.stroke();
        const fl = .7 + Math.random() * .6;
        puff(c, k * .1, -k * .8, k * .12 * fl, '#ffd54a', 1); puff(c, k * .1, -k * .8, k * .06 * fl, '#fff', 1);
      } else if (!big) {
        c.rotate(p * 8);
        c.fillStyle = '#20232a'; c.beginPath(); c.arc(0, 0, K * .42, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-K * .13, -K * .13, K * .12, 0, TAU); c.fill();
        c.fillStyle = '#555'; c.fillRect(-K * .1, -K * .58, K * .2, K * .18);
        c.strokeStyle = '#c8a26a'; c.lineWidth = K * .07; c.beginPath(); c.moveTo(0, -K * .58); c.quadraticCurveTo(K * .15, -K * .8, K * .05, -K * .9); c.stroke();
        const fl = .7 + Math.random() * .6;
        puff(c, K * .05, -K * .92, K * .13 * fl, '#ffd54a', 1); puff(c, K * .05, -K * .92, K * .07 * fl, '#fff', 1);
      } else {
        // orientato lungo il volo
        const dq = .01, nq = Math.min(1, q + dq), ang = Math.atan2((lerp(y0, y1, nq) - Math.sin(nq * Math.PI) * (Math.max(1.5, L * .35) + K * 2)) - by, lerp(x0, x1, nq) - bx);
        c.rotate(ang);
        const fl = .8 + Math.random() * .5;
        c.fillStyle = '#ff9a2e'; c.beginPath(); c.moveTo(-K * .55, -K * .14); c.lineTo(-K * (.55 + .5 * fl), 0); c.lineTo(-K * .55, K * .14); c.fill();
        c.fillStyle = '#fff3b0'; c.beginPath(); c.moveTo(-K * .55, -K * .07); c.lineTo(-K * (.55 + .25 * fl), 0); c.lineTo(-K * .55, K * .07); c.fill();
        c.fillStyle = '#5a6570'; c.beginPath(); c.moveTo(-K * .5, -K * .18); c.lineTo(-K * .7, -K * .34); c.lineTo(-K * .3, -K * .18); c.moveTo(-K * .5, K * .18); c.lineTo(-K * .7, K * .34); c.lineTo(-K * .3, K * .18); c.fill();
        c.fillStyle = '#e8ecef'; c.beginPath(); c.ellipse(0, 0, K * .6, K * .19, 0, 0, TAU); c.fill();
        c.fillStyle = '#d62f2f'; c.beginPath(); c.moveTo(K * .38, -K * .16); c.quadraticCurveTo(K * .75, 0, K * .38, K * .16); c.fill();
        // simbolo delle radiazioni
        c.fillStyle = '#ffd400'; c.beginPath(); c.arc(-K * .05, 0, K * .13, 0, TAU); c.fill();
        c.fillStyle = '#222';
        for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-K * .05, 0); c.arc(-K * .05, 0, K * .11, i * 2.094 - .45, i * 2.094 + .45); c.fill(); }
        c.fillStyle = '#ffd400'; c.beginPath(); c.arc(-K * .05, 0, K * .03, 0, TAU); c.fill();
      }
      c.restore();
    });
  }
  // bacca in volo e schizzi del suo colore
  function berryFlight(R, x0, y0, x1, y1, col) {
    const L = Math.hypot(x1 - x0, y1 - y0), dur = clamp(.4 + L * .05, .45, .9);
    R.sfx('berryThrow', { dur });
    return R.anim(dur, (c, p, F) => {
      const K = Math.max(.25, minCm(F, 8)), x = lerp(x0, x1, p), y = lerp(y0, y1, p) - Math.sin(p * Math.PI) * Math.max(1, L * .3);
      puff(c, lerp(x0, x1, p), lerp(y0, y1, p), K * .5, '#000', .2);
      c.save(); c.translate(x, y); c.rotate(p * 10);
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, K * .55, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(-K * .18, -K * .18, K * .15, 0, TAU); c.fill();
      c.fillStyle = '#2e7d32'; c.beginPath(); c.ellipse(K * .2, -K * .55, K * .25, K * .1, -.6, 0, TAU); c.fill();
      c.restore();
    });
  }
  function splat(R, x, y, col) {
    const drops = parts(12, () => ({ a: rnd(0, TAU), v: rnd(.5, 1.3), r: rnd(.4, 1) }));
    return R.anim(.8, (c, p, F) => {
      const K = Math.max(.6, minCm(F, 20));
      drops.forEach(q => puff(c, x + Math.cos(q.a) * K * q.v * easeOut(p), y + Math.sin(q.a) * K * q.v * easeOut(p) + p * p * K * .3, K * .1 * q.r * (1 - p * .5), col, 1 - p));
      puff(c, x, y, K * .45 * (1 - p * .3), col, .6 * (1 - p));
    });
  }
  // ---- stile dei maghi (premio Arcimago): scintille viola, incantesimi al posto delle bombe ----
  function star4(c, x, y, r, col, a) {
    c.globalAlpha = Math.max(0, a); c.fillStyle = col;
    c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * .25, y); c.lineTo(x, y + r); c.lineTo(x - r * .25, y); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y + r * .25); c.lineTo(x + r, y); c.lineTo(x, y - r * .25); c.closePath(); c.fill();
    c.globalAlpha = 1;
  }
  function magicShots(R, from, x1, y1) {
    let longest = 0;
    from.forEach(s => { longest = Math.max(longest, Math.hypot(x1 - s.x, y1 - s.y)); });
    const dur = clamp(.3 + longest * .05, .3, .6);
    from.forEach((s, i) => R.sfx('magicShot', { i }));
    return R.anim(dur + from.length * .07, (c, p, F) => {
      const K = Math.max(.15, minCm(F, 4)), tot = dur + from.length * .07;
      from.forEach((s, i) => {
        const q = clamp((p * tot - i * .07) / dur, 0, 1);
        if (q <= 0 || q >= 1) return;
        for (let k = 0; k < 7; k++) {
          const t = q - k * .05; if (t < 0) continue;
          const x = lerp(s.x, x1, t), y = lerp(s.y, y1, t) + Math.sin(t * 18 + i) * K * .5;
          star4(c, x, y, K * (1.5 - k * .17), k ? '#c58cff' : '#fff', 1 - k * .12);
        }
        const hx = lerp(s.x, x1, q), hy = lerp(s.y, y1, q), g = c.createRadialGradient(hx, hy, 0, hx, hy, K * 2.4);
        g.addColorStop(0, 'rgba(230,190,255,.9)'); g.addColorStop(1, 'rgba(170,90,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(hx, hy, K * 2.4, 0, TAU); c.fill();
        if (q < .2) star4(c, s.x, s.y, K * 2.5 * (1 - q * 5), '#e9d4ff', .9);
      });
    });
  }
  function spellFlight(R, x0, y0, x1, y1, big) {
    const L = Math.hypot(x1 - x0, y1 - y0), dur = big ? clamp(.9 + L * .03, 1.1, 1.8) : clamp(.55 + L * .035, .65, 1.25);
    const trail = [];
    R.sfx('magicFly', { dur, big });
    return R.anim(dur, (c, p, F) => {
      const K = (big ? Math.max(.55, minCm(F, 20)) : Math.max(.38, minCm(F, 14))) * 1.3 * (1 + Math.sin(p * Math.PI) * .6);
      const q = big ? p * p * (3 - 2 * p) : p;
      const gx = lerp(x0, x1, q), gy = lerp(y0, y1, q), by = gy - Math.sin(q * Math.PI) * (Math.max(1.5, L * .35) + K * 2);
      trail.push([gx, by]); if (trail.length > 14) trail.shift();
      puff(c, gx, gy, K * .6 * (.5 + q * .5), '#2a0a4a', .22);
      trail.forEach((t, i) => star4(c, t[0] + Math.sin(i * 2.1) * K * .3, t[1] + Math.cos(i * 1.7) * K * .3, K * .3 * (i / trail.length), i % 2 ? '#fff' : '#d9a6ff', i / trail.length));
      const r = K * (big ? .75 : .55), g = c.createRadialGradient(gx, by, 0, gx, by, r);
      g.addColorStop(0, '#fff'); g.addColorStop(.35, big ? '#ffd1f2' : '#e2c2ff'); g.addColorStop(.75, big ? '#d43fa6' : '#8b3fe0'); g.addColorStop(1, 'rgba(90,20,160,0)');
      c.fillStyle = g; c.beginPath(); c.arc(gx, by, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = r * .06;
      c.beginPath(); c.ellipse(gx, by, r * 1.25, r * .45, p * 8, 0, TAU); c.stroke();
      for (let i = 0; i < 6; i++) { const a = p * 12 + i * TAU / 6; star4(c, gx + Math.cos(a) * r * 1.25, by + Math.sin(a) * r * .45, r * .16, '#fff', .9); }
    });
  }
  function spellBurst(R, x, y, big) {
    const dur = big ? 2.3 : 1.2, ps = parts(big ? 20 : 11, () => ({ a: rnd(0, TAU), v: rnd(.4, 1.3) }));
    return R.anim(dur, (c, p, F) => {
      const K = (big ? Math.max(1.6, minCm(F, 80)) : Math.max(.9, minCm(F, 44))) * 1.45, fade = p > .6 ? 1 - (p - .6) / .4 : 1;
      if (big && p < .15) { F.screen(); c.fillStyle = '#f6d9ff'; c.globalAlpha = .6 * (1 - p / .15); c.fillRect(0, 0, F.w, F.h); c.globalAlpha = 1; F.world(); }
      const R0 = K * (big ? 1.6 : 1.1) * Math.min(1, p * 3);
      // cerchio magico a terra con le rune disegnate
      c.save(); c.translate(x, y); c.scale(1, .5); c.globalAlpha = fade;
      c.strokeStyle = big ? '#ff7ad9' : '#b77bff'; c.lineWidth = K * .07;
      c.beginPath(); c.arc(0, 0, R0, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, R0 * .75, 0, TAU); c.stroke();
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = p * 2 + i * TAU / 6; c.lineTo(Math.cos(a) * R0 * .75, Math.sin(a) * R0 * .75); } c.closePath(); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = K * .05;
      for (let i = 0; i < 8; i++) {
        const a = -p * 2 + i * TAU / 8, rx = Math.cos(a) * R0 * .87, ry = Math.sin(a) * R0 * .87, k = K * .13;
        c.beginPath();
        if (i % 3 === 0) { c.moveTo(rx, ry - k); c.lineTo(rx, ry + k); c.moveTo(rx, ry - k * .3); c.lineTo(rx + k * .7, ry - k); }
        else if (i % 3 === 1) { c.moveTo(rx - k * .6, ry + k); c.lineTo(rx, ry - k); c.lineTo(rx + k * .6, ry + k); }
        else { c.moveTo(rx - k * .6, ry - k); c.lineTo(rx + k * .6, ry + k); c.moveTo(rx + k * .6, ry - k); c.lineTo(rx - k * .6, ry + k); }
        c.stroke();
      }
      c.restore(); c.globalAlpha = 1;
      // colonna di luce
      const h = K * (big ? 3.5 : 2.2) * Math.min(1, p * 3) * fade, w = K * (big ? .5 : .32);
      const g = c.createLinearGradient(x, y, x, y - h); g.addColorStop(0, big ? 'rgba(255,160,230,.85)' : 'rgba(210,170,255,.85)'); g.addColorStop(1, 'rgba(170,90,255,0)');
      c.fillStyle = g; c.fillRect(x - w, y - h, 2 * w, h);
      // scintille che volano via
      ps.forEach((q, i) => { const d = K * 1.3 * q.v * easeOut(clamp(p * 1.4, 0, 1)); star4(c, x + Math.cos(q.a) * d, y + Math.sin(q.a) * d * .6 - p * K * .8, K * .16, i % 2 ? '#fff' : '#d9a6ff', 1 - p); });
      // Superbomba: l'area radioattiva resta (fa parte delle regole)
      if (big && p > .3) { c.strokeStyle = '#9be82a'; c.globalAlpha = .7 * fade; c.lineWidth = K * .05; c.setLineDash([K * .15, K * .1]); c.beginPath(); c.arc(x, y, DM.BOMB.superbomba.radR || .5, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    });
  }
  // ---- stile dei mercanti (premio Gran mercante): monete lanciate, forziere al posto delle bombe, monete della rendita ----
  function coin(c, x, y, r, a) {
    c.globalAlpha = Math.max(0, a);
    c.fillStyle = '#b8860b'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(x, y, r * .82, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .22, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  function coinShots(R, from, x1, y1) {
    let longest = 0;
    from.forEach(s => { longest = Math.max(longest, Math.hypot(x1 - s.x, y1 - s.y)); });
    const dur = clamp(.3 + longest * .06, .35, .7);
    from.forEach((s, i) => R.sfx('coinShot', { i }));
    return R.anim(dur + from.length * .07, (c, p, F) => {
      const K = Math.max(.15, minCm(F, 4)), tot = dur + from.length * .07;
      from.forEach((s, i) => {
        const q = clamp((p * tot - i * .07) / dur, 0, 1);
        if (q <= 0 || q >= 1) return;
        const L = Math.hypot(x1 - s.x, y1 - s.y);
        for (let k = 0; k < 3; k++) {   // una moneta e due "ombre" dietro
          const t = Math.max(0, q - k * .06), x = lerp(s.x, x1, t), y = lerp(s.y, y1, t) - Math.sin(t * Math.PI) * Math.max(.6, L * .3);
          coin(c, x, y, K * (1.3 - k * .25), 1 - k * .35);
        }
      });
    });
  }
  function chestFlight(R, x0, y0, x1, y1, big) {
    const L = Math.hypot(x1 - x0, y1 - y0), dur = big ? clamp(.9 + L * .03, 1.1, 1.8) : clamp(.55 + L * .035, .65, 1.25);
    R.sfx('chestFly', { dur });
    return R.anim(dur, (c, p, F) => {
      const K = ((big ? Math.max(.55, minCm(F, 20)) : Math.max(.38, minCm(F, 14))) * (big ? 1.3 : 1)) * 1.3 * (1 + Math.sin(p * Math.PI) * .6);
      const gx = lerp(x0, x1, p), gy = lerp(y0, y1, p), by = gy - Math.sin(p * Math.PI) * (Math.max(1.5, L * .35) + K * 2);
      puff(c, gx, gy, K * .6 * (.5 + p * .5), '#000', .22);
      c.save(); c.translate(gx, by); c.rotate(Math.sin(p * 12) * .25);
      c.fillStyle = '#8b5a2b'; c.fillRect(-K * .55, -K * .2, K * 1.1, K * .6);                                   // cassa
      c.beginPath(); c.moveTo(-K * .55, -K * .2); c.quadraticCurveTo(0, -K * .65, K * .55, -K * .2); c.closePath(); c.fill();   // coperchio tondo
      c.fillStyle = '#d4a017'; c.fillRect(-K * .55, -K * .24, K * 1.1, K * .08); c.fillRect(-K * .35, -K * .5, K * .1, K * .9); c.fillRect(K * .25, -K * .5, K * .1, K * .9);   // bordi d'oro
      c.fillStyle = '#f2c230'; c.fillRect(-K * .09, -K * .18, K * .18, K * .2);                                    // serratura
      c.restore();
    });
  }
  function chestBurst(R, x, y, big) {
    const cs = parts(big ? 40 : 22, () => ({ a: rnd(-Math.PI, 0), v: rnd(.5, 1.4), r: rnd(.7, 1.1) }));
    const dur = big ? 2.2 : 1.3;
    return R.anim(dur, (c, p, F) => {
      const K = (big ? Math.max(1.6, minCm(F, 80)) : Math.max(.9, minCm(F, 44))) * 1.45;
      if (big && p < .15) { F.screen(); c.fillStyle = '#fff3c4'; c.globalAlpha = .6 * (1 - p / .15); c.fillRect(0, 0, F.w, F.h); c.globalAlpha = 1; F.world(); }
      // lampo dorato
      const f = clamp(p / .2, 0, 1), fr = K * (.3 + .7 * easeOut(f)) * (p < .4 ? 1 : 1 - (p - .4)), al = p < .35 ? 1 : Math.max(0, 1 - (p - .35) / .35);
      if (al > 0 && fr > 0) { const g = c.createRadialGradient(x, y, 0, x, y, fr); g.addColorStop(0, 'rgba(255,255,230,' + al + ')'); g.addColorStop(.5, 'rgba(255,210,80,' + .9 * al + ')'); g.addColorStop(1, 'rgba(200,140,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, fr, 0, TAU); c.fill(); }
      // il forziere aperto
      if (p < .7) {
        c.globalAlpha = 1 - p / .7; const k = K * .45;
        c.fillStyle = '#8b5a2b'; c.fillRect(x - k, y - k * .2, 2 * k, k * .9);
        c.save(); c.translate(x - k, y - k * .2); c.rotate(-1.1 * easeOut(clamp(p * 4, 0, 1))); c.fillRect(0, -k * .5, 2 * k, k * .5); c.restore();
        c.fillStyle = '#f2c230'; c.fillRect(x - k * .9, y - k * .3, k * 1.8, k * .2); c.globalAlpha = 1;
      }
      // pioggia di monete: salgono e ricadono
      cs.forEach(q => { const t = clamp(p * 1.3, 0, 1), d = K * 1.4 * q.v * t, px = x + Math.cos(q.a) * d, py = y + Math.sin(q.a) * d * 1.2 + t * t * K * 1.6; coin(c, px, py, K * .07 * q.r, 1 - p); });
      if (big && p > .3) { c.strokeStyle = '#9be82a'; c.globalAlpha = .7 * (1 - p); c.lineWidth = K * .05; c.setLineDash([K * .15, K * .1]); c.beginPath(); c.arc(x, y, DM.BOMB.superbomba.radR || .5, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    });
  }
  // ---- stile della tribù (premio Capotribù): frecce, pietra infuocata al posto delle bombe ----
  function arrowShots(R, from, x1, y1) {
    let longest = 0;
    from.forEach(s => { longest = Math.max(longest, Math.hypot(x1 - s.x, y1 - s.y)); });
    const dur = clamp(.3 + longest * .06, .35, .7);
    from.forEach((s, i) => R.sfx('arrowShot', { i }));
    return R.anim(dur + from.length * .07, (c, p, F) => {
      const K = Math.max(.1, minCm(F, 3)), tot = dur + from.length * .07;
      from.forEach((s, i) => {
        const q = clamp((p * tot - i * .07) / dur, 0, 1);
        if (q <= 0 || q >= 1) return;
        const L = Math.hypot(x1 - s.x, y1 - s.y), h = Math.max(.6, L * .25), y0 = s.y, x0 = s.x;
        const x = lerp(x0, x1, q), y = lerp(y0, y1, q) - Math.sin(q * Math.PI) * h;
        const q2 = Math.min(1, q + .02), a = Math.atan2(lerp(y0, y1, q2) - Math.sin(q2 * Math.PI) * h - y, lerp(x0, x1, q2) - x);
        c.save(); c.translate(x, y); c.rotate(a);
        c.strokeStyle = '#7a5230'; c.lineWidth = K * .35; c.beginPath(); c.moveTo(-K * 4, 0); c.lineTo(K * 2, 0); c.stroke();
        c.fillStyle = '#555'; c.beginPath(); c.moveTo(K * 3, 0); c.lineTo(K * 1.6, -K * .9); c.lineTo(K * 1.6, K * .9); c.closePath(); c.fill();
        c.fillStyle = '#e74c3c'; c.beginPath(); c.moveTo(-K * 4, 0); c.lineTo(-K * 3, -K); c.lineTo(-K * 2.4, 0); c.lineTo(-K * 3, K); c.closePath(); c.fill();
        c.restore();
      });
    });
  }
  function rockFlight(R, x0, y0, x1, y1, big) {
    const L = Math.hypot(x1 - x0, y1 - y0), dur = big ? clamp(.9 + L * .03, 1.1, 1.8) : clamp(.55 + L * .035, .65, 1.25);
    const trail = [];
    R.sfx('rockFly', { dur, big });
    return R.anim(dur, (c, p, F) => {
      const K = ((big ? Math.max(.55, minCm(F, 20)) : Math.max(.38, minCm(F, 14))) * (big ? 1.4 : 1)) * 1.3 * (1 + Math.sin(p * Math.PI) * .6);
      const gx = lerp(x0, x1, p), gy = lerp(y0, y1, p), by = gy - Math.sin(p * Math.PI) * (Math.max(1.5, L * .35) + K * 2);
      trail.push([gx, by]); if (trail.length > 16) trail.shift();
      puff(c, gx, gy, K * .6 * (.5 + p * .5), '#000', .22);
      // scia di fuoco e fumo
      trail.forEach((t, i) => { const k = i / trail.length; puff(c, t[0], t[1] - K * .1 * (1 - k), K * .45 * k, k > .6 ? '#ffb347' : '#6f6a64', .5 * k); });
      const fl = .8 + Math.random() * .4;
      puff(c, gx, by, K * .75 * fl, 'rgba(255,120,30,.55)', 1);
      // la pietra: bitorzoluta e scura, con le crepe incandescenti
      c.save(); c.translate(gx, by); c.rotate(p * 6);
      c.fillStyle = '#4a3f38'; c.beginPath();
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = K * .45 * (.82 + (i % 3) * .1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill();
      c.strokeStyle = '#ffb347'; c.lineWidth = K * .06; c.beginPath(); c.moveTo(-K * .2, -K * .1); c.lineTo(0, K * .05); c.lineTo(K * .15, -K * .15); c.moveTo(0, K * .05); c.lineTo(K * .05, K * .25); c.stroke();
      c.restore();
    });
  }
  // ---- Bombe e Superbombe diverse per ogni stile ----
  // volo ad arco con un disegno qualsiasi (draw(c, x, y, K, p) nel punto in volo)
  function arcFlight(R, x0, y0, x1, y1, big, snd, draw) {
    const L = Math.hypot(x1 - x0, y1 - y0), dur = big ? clamp(.9 + L * .03, 1.1, 1.8) : clamp(.55 + L * .035, .65, 1.25);
    R.sfx(snd[0], Object.assign({ dur, big }, snd[1] || {}));
    return R.anim(dur, (c, p, F) => {
      const K = (big ? Math.max(.55, minCm(F, 20)) : Math.max(.38, minCm(F, 14))) * 1.3 * (1 + Math.sin(p * Math.PI) * .6);
      const gx = lerp(x0, x1, p), gy = lerp(y0, y1, p), by = gy - Math.sin(p * Math.PI) * (Math.max(1.5, L * .35) + K * 2);
      puff(c, gx, gy, K * .6 * (.5 + p * .5), '#000', .22);
      draw(c, gx, by, K, p);
    });
  }
  const fireTongue = (c, x, y, s) => { [['#ff5a1a', 1], ['#ffb347', .7], ['#fff3b0', .4]].forEach(([col, k]) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - s * .5 * k, y); c.quadraticCurveTo(x - s * .45 * k, y - s * .7 * k, x, y - s * 1.3 * k); c.quadraticCurveTo(x + s * .45 * k, y - s * .7 * k, x + s * .5 * k, y); c.closePath(); c.fill(); }); };
  const scorch = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, .5); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.restore(); c.fill(); c.globalAlpha = 1; };
  const rockShape = (c, x, y, k, rot) => {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = '#4a3f38'; c.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = k * (.82 + (i % 3) * .1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
    c.strokeStyle = '#ffb347'; c.lineWidth = k * .08; c.beginPath(); c.moveTo(-k * .4, -k * .2); c.lineTo(0, k * .1); c.lineTo(k * .3, -k * .3); c.moveTo(0, k * .1); c.lineTo(k * .1, k * .5); c.stroke();
    c.restore();
  };
  // Vichingo, Bomba: barile di pece infuocato
  const barrelFlight = (R, x0, y0, x1, y1) => arcFlight(R, x0, y0, x1, y1, false, ['rockFly'], (c, x, y, K, p) => {
    const k = K * .9;
    c.save(); c.translate(x, y); c.rotate(p * 7);
    c.fillStyle = '#7a4a22'; c.beginPath(); c.ellipse(0, 0, k * .5, k * .65, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3d2b1f'; c.lineWidth = k * .08; [-.35, .35].forEach(d => { c.beginPath(); c.moveTo(-k * .48, d * k); c.lineTo(k * .48, d * k); c.stroke(); });
    c.restore(); fireTongue(c, x, y - k * .4, k * (.8 + Math.random() * .3));
  });
  function pitchFire(R, x, y) {
    R.sfx('fire');
    const fl = parts(8, i => [rnd(-1, 1), rnd(-.3, .45), rnd(.7, 1.1)]);
    return R.anim(1.6, (c, p, F) => {
      const K = (Math.max(.9, minCm(F, 44))) * 1.45, fade = p > .6 ? 1 - (p - .6) / .4 : 1;
      if (p < .2) puff(c, x, y, K * (.4 + p * 3), '#ffb347', .8 * (1 - p * 5));
      scorch(c, x, y, K * 1.8 * Math.min(1, p * 4), 'rgba(30,20,10,.8)', fade);
      fl.forEach(([dx, dy, s], i) => fireTongue(c, x + dx * K * Math.min(1, p * 3), y + dy * K, K * .5 * s * fade * (.85 + .15 * Math.sin(p * 30 + i))));
    });
  }
  // Vichingo, Superbomba: fulmine dal cielo
  function boltStrike(R, x, y, big) {
    R.sfx('thunder');
    return R.anim(1.2, (c, p, F) => {
      const K = (Math.max(1.6, minCm(F, 80))) * 1.3 * (big ? 1.35 : 1);   // big: il Fulmine di Giove (Antichità)
      F.screen(); c.fillStyle = 'rgba(15,20,40,' + (.45 * Math.min(1, p * 3)) + ')'; c.fillRect(0, 0, F.w, F.h); F.world();
      [[-1.5, -6.2, 1.6], [0, -6.6, 2], [1.6, -6.1, 1.5], [-.6, -5.4, 1.4], [.8, -5.5, 1.5]].forEach(([dx, dy, r]) => puff(c, x + dx * K * .5, y + dy * K * .5, r * K * .5, '#3b4258', Math.min(1, p * 3)));
      if (p > .55) {
        const pts = [[0, -5.2], [-.6, -3.6], [.3, -3.4], [-.5, -1.6], [.4, -1.5], [0, 0]].map(([a, b]) => [x + a * K * .5, y + b * K * .5]);
        if (p < .62) { F.screen(); c.fillStyle = 'rgba(230,240,255,.8)'; c.fillRect(0, 0, F.w, F.h); F.world(); }
        c.lineJoin = 'round';
        [['rgba(180,220,255,.5)', K * .45], ['#fff', K * .15]].forEach(([col, w]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke(); });
        puff(c, x, y, K * .6, 'rgba(210,235,255,.85)', 1);
      }
    });
  }
  function boltScar(R, x, y) {
    return R.anim(2, (c, p, F) => {
      const K = (Math.max(1.6, minCm(F, 80))) * 1.45, fade = p > .5 ? 1 - (p - .5) / .5 : 1;
      scorch(c, x, y, K * 1.4, 'rgba(25,20,20,.85)', fade);
      c.strokeStyle = '#ffcf6b'; c.lineWidth = K * .06; c.globalAlpha = fade;
      for (let i = 0; i < 7; i++) { const a = i * .9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * K * 1.2 * Math.min(1, p * 4), y + Math.sin(a) * K * .6 * Math.min(1, p * 4)); c.stroke(); }
      c.globalAlpha = 1;
      for (let i = 0; i < 6; i++) star4(c, x + Math.cos(i * 1.7) * K * (.4 + p), y + Math.sin(i * 1.7) * K * .4 - p * K * .4, K * .12, '#dff4ff', fade * (i % 2 ? 1 : .6));
      if (!DM.BOMB.superbomba.noRad) { c.strokeStyle = '#9be82a'; c.globalAlpha = .7 * fade; c.lineWidth = K * .05; c.setLineDash([K * .15, K * .1]); c.beginPath(); c.arc(x, y, DM.BOMB.superbomba.radR || .5, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }   // il Fulmine di Giove: niente radioattività
    });
  }
  // Maghi, Superbomba: pioggia di stelle cadenti sul cerchio magico
  function starRain(R, x, y) {
    R.sfx('magicFly', { dur: 1.4, big: true });
    const st = parts(9, i => ({ dx: (i - 4) * .3 + rnd(-.1, .1), dy: rnd(-.25, .25), t: i * .07 + rnd(0, .05) }));
    return R.anim(1.4, (c, p, F) => {
      const K = (Math.max(1.6, minCm(F, 80))) * 1.45;
      c.save(); c.translate(x, y); c.scale(1, .5); c.strokeStyle = '#ff7ad9'; c.lineWidth = K * .06; c.globalAlpha = Math.min(1, p * 3);
      c.beginPath(); c.arc(0, 0, K * 1.4, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, K * 1.05, 0, TAU); c.stroke(); c.restore(); c.globalAlpha = 1;
      st.forEach(s => {
        const q = clamp((p - s.t) / .45, 0, 1); if (q <= 0) return;
        const tx = x + s.dx * K, ty = y + s.dy * K, h = (1 - q) * K * 4;
        if (q < 1) { c.strokeStyle = 'rgba(210,160,255,.6)'; c.lineWidth = K * .08; c.beginPath(); c.moveTo(tx - K * .5 - h * .3, ty - h - K); c.lineTo(tx - h * .3, ty - h); c.stroke(); star4(c, tx - h * .3, ty - h, K * .2, '#fff', 1); }
        else { puff(c, tx, ty, K * .3, 'rgba(200,120,255,.45)', 1); star4(c, tx, ty - K * .15, K * .25, '#fff', 1); }
      });
    });
  }
  // Miniera, Superbomba: barile TNT, poi cratere
  const tntFlight = (R, x0, y0, x1, y1) => arcFlight(R, x0, y0, x1, y1, true, ['fuseFly'], (c, x, y, K, p) => {
    const k = K * 1.2;
    c.save(); c.translate(x, y); c.rotate(p * 6);
    c.fillStyle = '#b8322a'; c.beginPath(); c.ellipse(0, 0, k * .62, k * .75, 0, 0, TAU); c.fill();
    c.fillStyle = '#3d2b1f'; [-.45, .45].forEach(d => { c.beginPath(); c.ellipse(0, d * k, k * .58, k * .07, 0, 0, TAU); c.fill(); });
    c.fillStyle = '#fff'; c.font = 'bold ' + (k * .42) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TNT', 0, 0);
    c.strokeStyle = '#c8a26a'; c.lineWidth = k * .06; c.beginPath(); c.moveTo(0, -k * .75); c.quadraticCurveTo(k * .3, -k * 1.05, k * .15, -k * 1.2); c.stroke();
    const fl = .7 + Math.random() * .6; puff(c, k * .15, -k * 1.22, k * .13 * fl, '#ffd54a', 1); puff(c, k * .15, -k * 1.22, k * .06 * fl, '#fff', 1);
    c.restore();
  });
  function crater(R, x, y) {
    const rk = parts(14, i => ({ a: i * .45 + rnd(0, .2), d: rnd(1.1, 1.6), r: rnd(.08, .16) }));
    return R.anim(2.6, (c, p, F) => {
      const K = (Math.max(1.6, minCm(F, 80))) * 1.45, fade = p > .6 ? 1 - (p - .6) / .4 : 1;
      c.globalAlpha = fade; c.save(); c.translate(x, y); c.scale(1, .45);
      c.fillStyle = '#6b5a48'; c.beginPath(); c.arc(0, 0, K * 1.2 * Math.min(1, p * 4), 0, TAU); c.fill();
      c.fillStyle = '#3e3227'; c.beginPath(); c.arc(0, K * .1, K * .85 * Math.min(1, p * 4), 0, TAU); c.fill(); c.restore(); c.globalAlpha = 1;
      rk.forEach((q, i) => { const t = Math.min(1, p * 2.5), px = x + Math.cos(q.a) * K * q.d * t, py = y + Math.sin(q.a) * K * q.d * .45 * t - Math.sin(t * Math.PI) * K * .6; puff(c, px, py, K * q.r, i % 2 ? '#8a7a66' : '#5e5146', fade); });
      c.strokeStyle = '#9be82a'; c.globalAlpha = .7 * fade; c.lineWidth = K * .05; c.setLineDash([K * .15, K * .1]); c.beginPath(); c.arc(x, y, DM.BOMB.superbomba.radR || .5, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    });
  }
  // Mercanti, Superbomba: lingotto d'oro gigante, poi fontana di monete
  const ingotShape = (c, x, y, k) => {
    c.fillStyle = '#b8860b'; c.beginPath(); c.moveTo(x - k * 1.3, y + k * .4); c.lineTo(x + k * 1.3, y + k * .4); c.lineTo(x + k * .9, y - k * .4); c.lineTo(x - k * .9, y - k * .4); c.closePath(); c.fill();
    c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(x - k * .9, y - k * .4); c.lineTo(x + k * .9, y - k * .4); c.lineTo(x + k * .7, y - k * .7); c.lineTo(x - k * .7, y - k * .7); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - k * .6, y - k * .62, k * .5, k * .1);
    c.fillStyle = '#7a5a10'; c.font = 'bold ' + (k * .45) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('999', x, y + k * .02);
  };
  const ingotFlight = (R, x0, y0, x1, y1) => arcFlight(R, x0, y0, x1, y1, true, ['chestFly'], (c, x, y, K, p) => { c.save(); c.translate(x, y); c.rotate(Math.sin(p * 10) * .2); ingotShape(c, 0, 0, K * .8); c.restore(); });
  function coinFountain(R, x, y) {
    const cs = parts(30, () => ({ a: -Math.PI / 2 + rnd(-1.1, 1.1), v: rnd(.6, 1.5), r: rnd(.7, 1.1) }));
    return R.anim(2.3, (c, p, F) => {
      const K = (Math.max(1.6, minCm(F, 80))) * 1.45, fade = p > .6 ? 1 - (p - .6) / .4 : 1;
      if (p < .15) { F.screen(); c.fillStyle = '#fff3c4'; c.globalAlpha = .5 * (1 - p / .15); c.fillRect(0, 0, F.w, F.h); c.globalAlpha = 1; F.world(); }
      scorch(c, x, y + K * .15, K * 1.2, 'rgba(60,40,10,.6)', fade);
      c.globalAlpha = fade; ingotShape(c, x, y + K * .1 - (1 - Math.min(1, p * 6)) * K * .3, K * .6); c.globalAlpha = 1;
      cs.forEach(q => { const t = clamp(p * 1.2, 0, 1), d = K * 1.6 * q.v * t; coin(c, x + Math.cos(q.a) * d, y - K * .2 + Math.sin(q.a) * d * 1.3 + t * t * K * 2.2, K * .08 * q.r, fade); });
      c.strokeStyle = '#9be82a'; c.globalAlpha = .7 * fade; c.lineWidth = K * .05; c.setLineDash([K * .15, K * .1]); c.beginPath(); c.arc(x, y, DM.BOMB.superbomba.radR || .5, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    });
  }
  // Tribù, Superbomba: masso enorme che si spacca in una pioggia di fuoco
  const bigRockFlight = (R, x0, y0, x1, y1) => arcFlight(R, x0, y0, x1, y1, true, ['rockFly'], (c, x, y, K, p) => { puff(c, x, y, K * 1.2, 'rgba(255,120,30,.5)', 1); rockShape(c, x, y, K * .8, p * 5); fireTongue(c, x, y - K * .6, K * .7); });
  function fireRain(R, x, y) {
    R.sfx('fire', { big: true });
    const fr = parts(6, i => ({ a: i * 1.05 + rnd(-.2, .2), d: rnd(1, 1.5) }));
    return R.anim(2.2, (c, p, F) => {
      const K = (Math.max(1.6, minCm(F, 80))) * 1.45, fade = p > .6 ? 1 - (p - .6) / .4 : 1;
      if (p < .2) puff(c, x, y, K * (.4 + p * 3), '#ffb347', .8 * (1 - p * 5));
      fr.forEach((q, i) => {
        const t = Math.min(1, p * 2.2), px = x + Math.cos(q.a) * K * q.d * t, py = y + Math.sin(q.a) * K * q.d * .5 * t - Math.sin(t * Math.PI) * K * .9;
        if (t >= 1) { scorch(c, px, py, K * .5, 'rgba(30,20,10,.7)', fade); fireTongue(c, px, py, K * .35 * fade); }
        else { puff(c, px, py, K * .3, 'rgba(255,120,30,.5)', 1); rockShape(c, px, py, K * .2, p * 8 + i); }
      });
      c.strokeStyle = '#9be82a'; c.globalAlpha = .7 * fade; c.lineWidth = K * .05; c.setLineDash([K * .15, K * .1]); c.beginPath(); c.arc(x, y, DM.BOMB.superbomba.radR || .5, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    });
  }
  // stile vichingo: asce lanciate che girano in volo
  function axeShots(R, from, x1, y1) {
    let longest = 0;
    from.forEach(s => { longest = Math.max(longest, Math.hypot(x1 - s.x, y1 - s.y)); });
    const dur = clamp(.3 + longest * .06, .35, .7);
    from.forEach((s, i) => R.sfx('axeShot', { i }));
    return R.anim(dur + from.length * .07, (c, p, F) => {
      const K = Math.max(.1, minCm(F, 4)), tot = dur + from.length * .07;
      from.forEach((s, i) => {
        const q = clamp((p * tot - i * .07) / dur, 0, 1);
        if (q <= 0 || q >= 1) return;
        const L = Math.hypot(x1 - s.x, y1 - s.y), x = lerp(s.x, x1, q), y = lerp(s.y, y1, q) - Math.sin(q * Math.PI) * Math.max(.5, L * .25);
        c.save(); c.translate(x, y); c.rotate(q * 14);
        c.strokeStyle = '#7a5230'; c.lineWidth = K * .3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-K * 1.5, 0); c.lineTo(K, 0); c.stroke();
        c.fillStyle = '#9aa5b1'; c.beginPath(); c.moveTo(K * .6, -K * .15); c.quadraticCurveTo(K * 1.6, -K, K * 1.5, 0); c.quadraticCurveTo(K * 1.6, K * .9, K * .6, K * .15); c.closePath(); c.fill();
        c.restore();
      });
    });
  }
  // colpi: dal tiratore al bersaglio, diversi per tipo di truppa
  function shots(R, from, x1, y1) {
    let longest = 0;
    from.forEach(s => { longest = Math.max(longest, Math.hypot(x1 - s.x, y1 - s.y)); });
    const dur = clamp(.22 + longest * .05, .25, .55);
    from.forEach((s, i) => R.sfx('shot', { t: s.t, i }));
    return R.anim(dur + from.length * .07, (c, p, F) => {
      const K = Math.max(.15, minCm(F, 4)), tot = dur + from.length * .07;
      from.forEach((s, i) => {
        const q = clamp((p * tot - i * .07) / dur, 0, 1);
        if (q <= 0 || q >= 1) return;
        const x = lerp(s.x, x1, q), y = lerp(s.y, y1, q) - (s.t === 'N' ? Math.sin(q * Math.PI) * 1.2 : 0);
        if (q < .2) puff(c, s.x, s.y, K * 2.2 * (1 - q * 5), '#ffe08a', .9);   // vampata
        if (s.t === 'S' || s.t === 'E') {
          const bx = x - (x1 - s.x) * .06, by = y - (y1 - s.y) * .06;
          c.strokeStyle = '#ffe9a0'; c.lineWidth = K * .8; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(x, y); c.stroke();
        } else { puff(c, x, y, K * (s.t === 'T' ? 1.1 : 1.3), '#2b2b2b', 1); puff(c, x, y, K * .5, '#ff9a2e', .8); }
      });
    });
  }
  // ---- Antichità: ogni truppa colpisce a modo suo ----
  // Catapulta: un masso di pietra che vola alto e si spacca in polvere e sassi
  function stoneFlight(R, x0, y0, x1, y1, delay) {
    const L = Math.hypot(x1 - x0, y1 - y0), fly = clamp(.6 + L * .04, .7, 1.1), dur = fly + .45;
    R.sfx('catapult', null, delay); R.sfx('thud', null, delay + fly);
    const bits = parts(10, () => ({ a: rnd(Math.PI, TAU), v: rnd(.5, 1.1), r: rnd(.5, 1) }));
    return R.anim(dur, (c, p, F) => {
      const t = p * dur, K = Math.max(.32, minCm(F, 16));
      if (t < fly) {
        const q = t / fly, gx = lerp(x0, x1, q), gy = lerp(y0, y1, q), by = gy - Math.sin(q * Math.PI) * Math.max(1.2, L * .35);
        puff(c, gx, gy, K * .4, '#000', .2);
        c.save(); c.translate(gx, by); c.rotate(q * 6); c.fillStyle = '#8d8a80'; c.strokeStyle = '#4e4b45'; c.lineWidth = K * .06; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = K * .4 * (.85 + (i % 3) * .08); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        c.closePath(); c.fill(); c.stroke(); c.restore();
      } else {
        const q = (t - fly) / (dur - fly);
        puff(c, x1, y1, K * (.4 + q * 1.4), '#c9b99a', .7 * (1 - q));
        bits.forEach(b => { const d = K * 1.6 * b.v * easeOut(q); puff(c, x1 + Math.cos(b.a) * d, y1 + Math.sin(b.a) * d * .6 + q * q * K, K * .09 * b.r, '#6f6a62', 1 - q); });
      }
    }, delay);
  }
  // corpo a corpo (Spadaccini, Legionari, Cavalieri, Elefanti): un taglio bianco a X con le scintille sul bersaglio; i Cavalieri alzano la polvere
  function meleeHits(R, from, x1, y1) {
    from.filter(s => s.t !== 'L').slice(0, 4).forEach((s, i) => R.sfx('sword', { i }));
    from.filter(s => s.t === 'L').slice(0, 3).forEach((s, i) => R.sfx('shield', { i }));   // i Legionari: colpi di scudo
    if (from.some(s => s.t === 'K')) R.sfx('hooves');
    if (from.some(s => s.t === 'T')) { R.sfx('elephant'); R.shake(7, .4); }
    const n = Math.min(from.length, 6), cuts = parts(n, i => ({ dx: rnd(-.25, .25), dy: rnd(-.2, .2), a: rnd(-.4, .4), d: i * .07 }));
    const sparks = parts(10, () => ({ a: rnd(0, TAU), v: rnd(.4, 1) }));
    const riders = from.filter(s => s.t === 'K' || s.t === 'T').slice(0, 5);
    return R.anim(.55 + n * .07, (c, p, F) => {
      const K = Math.max(.4, minCm(F, 22)), tot = .55 + n * .07;
      riders.forEach(s => { const q = clamp(p * 1.5, 0, 1); for (let k = 0; k < 3; k++) puff(c, lerp(s.x, x1, q * .5) - k * .1, lerp(s.y, y1, q * .5) + .1, K * (.25 + k * .1), '#c9b99a', .5 * (1 - p)); });
      cuts.forEach(cu => {
        const q = clamp((p * tot - cu.d) / .4, 0, 1);
        if (q <= 0 || q >= 1) return;
        const cx = x1 + cu.dx, cy = y1 + cu.dy, L = K * .9, grow = easeOut(clamp(q * 2.5, 0, 1));
        c.save(); c.translate(cx, cy); c.rotate(cu.a); c.globalAlpha = 1 - q; c.lineCap = 'round';
        [['rgba(255,255,255,.45)', K * .22], ['#fff', K * .08]].forEach(([col, w]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath();
          c.moveTo(-L, -L); c.lineTo(lerp(-L, L, grow), lerp(-L, L, grow)); c.moveTo(L, -L); c.lineTo(lerp(L, -L, grow), lerp(-L, L, grow)); c.stroke(); });
        c.restore(); c.globalAlpha = 1;
      });
      sparks.forEach(sp => { const q = clamp(p * 1.4, 0, 1), d = K * 1.2 * sp.v * easeOut(q); puff(c, x1 + Math.cos(sp.a) * d, y1 + Math.sin(sp.a) * d, K * .07, '#ffe08a', 1 - q); });
    });
  }
  function antShots(R, from, x1, y1) {
    const far = from.filter(s => s.t === 'F' || s.t === 'N'), cat = from.filter(s => s.t === 'P'), melee = from.filter(s => !far.includes(s) && !cat.includes(s));
    const jobs = [];
    if (far.length) jobs.push(arrowShots(R, far, x1, y1));
    cat.slice(0, 6).forEach((s, i) => jobs.push(stoneFlight(R, s.x, s.y, x1, y1, i * .15)));
    if (melee.length) jobs.push(meleeHits(R, melee, x1, y1));
    return Promise.all(jobs);
  }
  // Medioevo: dardi delle balestre e dei Drakkar, massi dei Trabucchi, palle di fuoco dei Maghi, il fuoco del Drago, spade
  function medShots(R, from, x1, y1) {
    const far = from.filter(s => s.t === 'F' || s.t === 'N'), cat = from.filter(s => s.t === 'P'), fire = from.filter(s => s.t === 'M' || s.t === 'E');
    const melee = from.filter(s => !far.includes(s) && !cat.includes(s) && !fire.includes(s));
    const jobs = [];
    if (far.length) jobs.push(arrowShots(R, far, x1, y1));
    cat.slice(0, 6).forEach((s, i) => jobs.push(stoneFlight(R, s.x, s.y, x1, y1, i * .15)));
    if (fire.length) jobs.push(fireballShots(R, fire, x1, y1));
    if (melee.length) jobs.push(meleeHits(R, melee, x1, y1));
    return Promise.all(jobs);
  }
  // Polvere da sparo: moschetti e Fregate sparano come sempre; granate e palle di cannone volano ad arco; gli Ussari a sciabolate
  function polShots(R, from, x1, y1) {
    const melee = from.filter(s => s.t === 'K'), fire = from.filter(s => s.t !== 'K').map(s => s.t === 'R' || s.t === 'P' ? Object.assign({}, s, { t: 'N' }) : s);
    const jobs = [];
    if (fire.length) jobs.push(shots(R, fire, x1, y1));
    if (melee.length) jobs.push(meleeHits(R, melee, x1, y1));
    return Promise.all(jobs);
  }
  // l'arrembaggio: i rampini volano dalla Fregata alla nave nemica, poi sulla nave sventola la bandiera nuova
  function boardFx(R, from, to, col) {
    R.sfx('board'); R.sfx('sword', { i: 0 }, .45); R.sfx('sword', { i: 1 }, .6);
    return R.anim(1.2, (c, p, F) => {
      const K = Math.max(.15, minCm(F, 4));
      from.forEach(s => {
        const q = clamp(p / .4, 0, 1), x = lerp(s.x, to.x, q), y = lerp(s.y, to.y, q) - Math.sin(q * Math.PI) * K * 4;
        c.strokeStyle = '#6b4a2a'; c.lineWidth = K * .25; c.beginPath(); c.moveTo(s.x, s.y); c.quadraticCurveTo((s.x + x) / 2, (s.y + y) / 2 - K * 2, x, y); c.stroke();
        c.fillStyle = '#555'; c.beginPath(); c.arc(x, y, K * .5, 0, TAU); c.fill();
      });
      if (p > .4) {
        const t = clamp((p - .4) / .6, 0, 1), h = K * 6;
        c.save(); c.globalAlpha = Math.min(1, (1 - t) * 3);
        c.strokeStyle = '#3b2a1a'; c.lineWidth = K * .3; c.beginPath(); c.moveTo(to.x, to.y); c.lineTo(to.x, to.y - h); c.stroke();
        const w = Math.sin(p * 20) * K * .4;
        c.fillStyle = col; c.beginPath(); c.moveTo(to.x, to.y - h); c.lineTo(to.x + K * 3, to.y - h + K * .8 + w); c.lineTo(to.x, to.y - h + K * 1.8); c.closePath(); c.fill();
        c.font = `bold ${K * 3}px sans-serif`; c.textAlign = 'center'; c.fillText('⚓', to.x, to.y - h - K * 1.5 - t * K * 2);
        c.restore();
      }
    });
  }
  // palle di fuoco (Mago) e fiammata (Drago, più grossa): una sfera arancione con la scia di scintille
  function fireballShots(R, from, x1, y1) {
    let longest = 0;
    from.forEach(s => { longest = Math.max(longest, Math.hypot(x1 - s.x, y1 - s.y)); });
    const dur = clamp(.35 + longest * .06, .35, .7), tot = dur + from.length * .08;
    R.sfx('fire', { big: from.some(s => s.t === 'E') });
    return R.anim(tot + .3, (c, p, F) => {
      const K = Math.max(.15, minCm(F, 4));
      from.forEach((s, i) => {
        const q = clamp((p * (tot + .3) - i * .08) / dur, 0, 1.4), big = s.t === 'E' ? 1.8 : 1;
        if (q <= 0) return;
        if (q >= 1) { const b = (q - 1) / .4; puff(c, x1, y1, K * 3 * big * (.5 + b), '#ff9a3c', .7 * (1 - b)); puff(c, x1, y1, K * 1.6 * big * (.5 + b), '#ffe08a', .8 * (1 - b)); return; }
        for (let k = 1; k < 7; k++) { const t = q - k * .045; if (t < 0) continue; puff(c, lerp(s.x, x1, t), lerp(s.y, y1, t), K * big * (1.1 - k * .13), k % 2 ? '#ff6a1f' : '#ffb347', .7 - k * .09); }
        const hx = lerp(s.x, x1, q), hy = lerp(s.y, y1, q), r = K * 1.6 * big, g = c.createRadialGradient(hx, hy, 0, hx, hy, r);
        g.addColorStop(0, '#fff6c8'); g.addColorStop(.4, '#ffb347'); g.addColorStop(.8, '#ff5a1f'); g.addColorStop(1, 'rgba(255,60,0,0)');
        c.fillStyle = g; c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill();
      });
    });
  }
  // la Cura del Mago: un anello dorato attorno a chi cura, scintille verdi che salgono dalle truppe curate e il "+vita"
  function healFx(R, from, pts) {
    R.sfx('heal');
    const sp = pts.slice(0, 12).map(q => ({ q, s: parts(6, () => ({ dx: rnd(-.25, .25), d: rnd(0, .35), v: rnd(.6, 1.2) })) }));
    return R.anim(1.3, (c, p, F) => {
      const K = Math.max(.15, minCm(F, 4));
      from.forEach(h => {
        c.save(); c.translate(h.x, h.y); c.scale(1, .55); c.globalAlpha = Math.sin(p * Math.PI);
        c.strokeStyle = '#ffd966'; c.lineWidth = K * .4; c.beginPath(); c.arc(0, 0, K * 3 + p * K * 3, 0, TAU); c.stroke();
        c.restore(); c.globalAlpha = 1;
        star4(c, h.x, h.y - K * 2.5, K * 1.6 * Math.sin(p * Math.PI), '#fff7c2', .9);
      });
      sp.forEach(({ q, s }, i) => {
        s.forEach(z => { const t = clamp((p - z.d) / .7, 0, 1); if (t <= 0 || t >= 1) return; star4(c, q.x + z.dx, q.y - t * K * 6 * z.v, K * .9 * (1 - t * .5), t < .5 ? '#9dffb0' : '#e6ffe9', 1 - t); });
        const t = clamp((p - .1 - (i % 4) * .12) / .7, 0, 1);   // i numeri escono uno dopo l'altro (le truppe sono vicine: così non si sovrappongono)
        if (t > 0 && t < 1) {
          c.save(); c.globalAlpha = 1 - t; c.font = `bold ${K * 3.2}px sans-serif`; c.textAlign = 'center'; c.lineWidth = K * .6; c.strokeStyle = '#1d5b2a'; c.fillStyle = '#b8ffc4';
          const ty = q.y - K * 3 - t * K * 4, txt = '+' + DM.fmtN(q.add); c.strokeText(txt, q.x, ty); c.fillText(txt, q.x, ty); c.restore();
        }
      });
    });
  }
  // Frecce infuocate: una pioggia di frecce che si accendono in volo e cadono su tutta l'area
  function fireArrowRain(R, x0, y0, x1, y1) {
    const area = (DM.BOMB.bomba && DM.BOMB.bomba.area) || .5, n = 16, L = Math.hypot(x1 - x0, y1 - y0), fly = clamp(.6 + L * .04, .7, 1.2);
    for (let i = 0; i < 6; i++) R.sfx('arrowShot', { i });
    R.sfx('fire', null, fly * .6);
    const ar = parts(n, i => { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * area; return { tx: x1 + Math.cos(a) * r, ty: y1 + Math.sin(a) * r, d: i * .04, ox: rnd(-.3, .3), oy: rnd(-.3, .3) }; });
    const tot = fly + n * .04;
    return R.anim(tot, (c, p, F) => {
      const K = Math.max(.1, minCm(F, 3));
      ar.forEach(q0 => {
        const q = clamp((p * tot - q0.d) / fly, 0, 1);
        if (q <= 0 || q >= 1) return;
        const sx = x0 + q0.ox, sy = y0 + q0.oy, h = Math.max(1, Math.hypot(q0.tx - sx, q0.ty - sy) * .35);
        const x = lerp(sx, q0.tx, q), y = lerp(sy, q0.ty, q) - Math.sin(q * Math.PI) * h;
        const q2 = Math.min(1, q + .02), a = Math.atan2(lerp(sy, q0.ty, q2) - Math.sin(q2 * Math.PI) * h - y, lerp(sx, q0.tx, q2) - x);
        c.save(); c.translate(x, y); c.rotate(a);
        c.strokeStyle = '#7a5230'; c.lineWidth = K * .35; c.beginPath(); c.moveTo(-K * 4, 0); c.lineTo(K * 2, 0); c.stroke();
        if (q > .25) { puff(c, K * 2.6, 0, K * 1.4, 'rgba(255,120,30,.6)', 1); puff(c, K * 2.6, 0, K * .8, '#ffe08a', 1); }
        c.restore();
      });
    });
  }
  function impact(R, x, y) {
    const ps = parts(8, () => ({ a: rnd(0, TAU), v: rnd(.4, 1) }));
    R.sfx('impact');
    return R.anim(.45, (c, p, F) => {
      const K = Math.max(.45, minCm(F, 14));
      puff(c, x, y, K * .45 * (1 - p), '#ffcf6b', 1 - p);
      ps.forEach(q => puff(c, x + Math.cos(q.a) * K * q.v * p, y + Math.sin(q.a) * K * q.v * p, K * .07, '#fff2c2', 1 - p));
    });
  }
  // eruzione: la lava si allarga dal cratere, fontana di lava, colonna di cenere
  function eruption(R, G, volc, cells) {
    const w = DM.W * DM.MR, sz = 1 / DM.MR;
    const list = cells.map(i => { const x = (i % w + .5) * sz, y = (Math.floor(i / w) + .5) * sz; let d = Infinity; volc.forEach(v => { d = Math.min(d, Math.hypot(x - v[0], y - v[1])); }); return [x, y, d]; });
    const maxD = Math.max(.5, ...list.map(q => q[2]));
    const blobs = parts(40, () => ({ v: volc[Math.floor(Math.random() * volc.length)], a: rnd(-1.2, 1.2), sp: rnd(.6, 1.2), t: rnd(0, .55), r: rnd(.5, 1) }));
    R.sfx('erupt'); R.buzz('erupt'); R.shake(14, 2.2);
    return R.anim(2.2, (c, p, F) => {
      const K = Math.max(.6, minCm(F, 14)), r = maxD * easeOut(clamp((p - .25) / .7, 0, 1));
      // lava che avanza
      c.fillStyle = '#e8541c';
      list.forEach(([x, y, d]) => { if (d <= r) { c.globalAlpha = clamp((r - d) / .6, .3, 1); c.fillRect(x - sz / 2, y - sz / 2, sz * 1.05, sz * 1.05); } });
      c.globalAlpha = 1;
      // bagliore del cratere
      volc.forEach(v => { const g = c.createRadialGradient(v[0], v[1], 0, v[0], v[1], K * 2); g.addColorStop(0, 'rgba(255,220,120,' + (.9 * (1 - p * .5)) + ')'); g.addColorStop(1, 'rgba(255,80,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(v[0], v[1], K * 2, 0, TAU); c.fill(); });
      // colonna di cenere
      volc.forEach(v => { for (let i = 0; i < 6; i++) { const s = clamp(p * 1.3 - i * .1, 0, 1); if (s > 0) puff(c, v[0] + Math.sin(i * 2 + p * 3) * K * .4, v[1] - s * K * 3.2, K * (.5 + s * .9), '#4a4440', .6 * (1 - s)); } });
      // fontana di lava
      blobs.forEach(b => {
        const q = (p - b.t) / .45; if (q <= 0 || q >= 1) return;
        const x = b.v[0] + Math.sin(b.a) * K * 2.2 * q * b.sp, y = b.v[1] - (Math.cos(b.a) * K * 3.5 * b.sp * q - K * 3.8 * q * q);
        puff(c, x, y, K * .14 * b.r, q < .5 ? '#ffd166' : '#e8541c', 1 - q * .5);
      });
    });
  }
  // territorio preso: le celle nuove si accendono del colore del giocatore e poi si calmano
  function territory(R, cells, col) {
    if (!cells.length) return Promise.resolve();
    const s = 1 / DM.TR, pts = cells.map(i => DM.cellCenter(i));
    return R.anim(.9, (c, p) => {
      c.fillStyle = col; c.globalAlpha = (p < .25 ? p / .25 : 1 - (p - .25) / .75) * .4;   // si accende in fretta e si spegne piano
      pts.forEach(([x, y]) => c.fillRect(x - s / 2, y - s / 2, s, s));
      c.globalAlpha = 1;
    });
  }
  // cartello "Turno di …"
  function banner(name, col, round) {
    if (!FX.on) return;
    const b = $('banner');
    if (!b) return;
    b.innerHTML = `<span style="--c:${col}">Turno di ${name}</span><small>Giro ${round}</small>`;
    b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
  }

  // ---------- il dado ----------
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  function face(n) { return '<i class="pips">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<b${PIPS[n].includes(k) ? ' class="on"' : ''}></b>`).join('') + '</i>'; }
  function hideDice() { const d = $('dice'); if (d) { d.hidden = true; d.className = ''; } }
  // il dado rotola e si ferma su n
  FX.rollDice = function (R, n) {
    const d = $('dice');
    R.sfx('diceRoll', { dur: 1 });
    if (!FX.on || !d || R.skipping) { R.sfx('diceStop', { n }, .05); return Promise.resolve(); }
    d.hidden = false; d.className = 'rolling'; d.innerHTML = face(1 + Math.floor(Math.random() * 6));
    let last = 0, gap = 50;
    return R.anim(1.05, (c, p) => {
      const t = p * 1050;
      if (t - last > gap && p < .93) { last = t; gap *= 1.15; d.innerHTML = face(1 + Math.floor(Math.random() * 6)); }
    }).then(() => {
      if (R.dead || R.skipping) { hideDice(); return; }
      d.className = 'landed'; d.innerHTML = face(n);
      R.sfx('diceStop', { n });
      return R.wait(.75).then(() => { d.className = 'out'; return R.wait(.25); }).then(hideDice);
    });
  };

  // ---------- la "foto" della partita e il confronto ----------
  const lineKey = l => [l.x1, l.y1, l.x2, l.y2].join(',');   // ponte o strada: si riconosce da dove sta
  FX.snap = function (G, kind) {
    return {
      units: new Map(G.units.map(u => [u.id, { ref: u, x: u.x, y: u.y, hp: u.hp, carried: u.carried, g: u.g, o: u.o, s: u.s }])),
      sites: new Map(G.sites.map(s => [s.id, { ref: s, k: s.k, hp: s.hp, o: s.o, mon: s.inv.mon, mat: Object.assign({}, s.inv.mat) }])),
      walls: new Map((G.walls || []).map(w => [w.id, w])), wallHp: new Map((G.walls || []).map(w => [w.id, w.hp])),   // per numero: online e dopo «Annulla» la partita arriva come copia nuova
      siege: G.bat && G.bat.siege ? { dep: !!G.bat.dep, hold: G.bat.siege.hold || 0, booms: (G.boomFx || []).length, over: G.phase === 'over' } : null,
      bridges: new Set(G.bridges.map(lineKey)), roads: new Set(G.roads.map(lineKey)), rad: G.rad.length,   // ponti e strade per posizione: online la partita arriva come copia nuova
      terr: G.terr.slice(), p: G.p, round: G.round, erupt: G.map.erupt.length,
      cells: kind === 'turn' ? G.map.cells.slice() : null,
      noCap: G.players.map(q => !!q.noCap),
      sig: JSON.stringify([G.units, G.sites, G.roads, G.bridges, G.rad, G.moved, G.shots, G.berried, G.p, G.round, G.players, G.phase, G.np, (G.walls || []).length])
    };
  };
  const berryCount = mat => Object.keys(mat).filter(k => k.startsWith('bacca_')).reduce((t, k) => t + (mat[k] || 0), 0);

  // Cosa è cambiato: elenco di "fatti" da animare
  function changes(G, a) {
    const out = { moved: [], born: [], dead: [], hurt: [], healed: [], built: [], gone: [], walls: [], wallHits: [], upgraded: [], newCap: [], lostCap: [], money: [], berries: [], ores: [], bridges: [], roads: [], terr: [], boarded: 0, cargo: 0 };
    const now = new Map(G.units.map(u => [u.id, u]));
    a.units.forEach((b, id) => {
      const u = now.get(id);
      if (!u) { if (!b.carried) out.dead.push(b); return; }
      if (!!u.carried !== !!b.carried) out.boarded++;
      if (!u.carried && !b.carried && Math.hypot(u.x - b.x, u.y - b.y) > .02) out.moved.push({ u, from: [b.x, b.y] });
      if (b.carried && !u.carried) out.born.push(u);
      if (u.hp < b.hp) out.hurt.push({ u, d: b.hp - u.hp });
      if (u.hp > b.hp) out.healed.push({ u, d: u.hp - b.hp });
    });
    G.units.forEach(u => { if (!a.units.has(u.id) && !u.carried) out.born.push(u); });
    // 🧪 Battaglia: le truppe nemiche che chi guarda non vede non si animano (non si devono scoprire, nemmeno nel turno di un bot)
    if (G.bat && DM.hiddenFrom) {
      const me = DM.viewer ? DM.viewer(G) : G.p, hid = u => DM.hiddenFrom(G, u, me);
      out.moved = out.moved.filter(m => !hid(m.u)); out.born = out.born.filter(u => !hid(u));
      out.hurt = out.hurt.filter(h => !hid(h.u)); out.healed = out.healed.filter(h => !hid(h.u));
    }
    const sNow = new Map(G.sites.map(s => [s.id, s]));
    a.sites.forEach((b, id) => {
      const s = sNow.get(id);
      if (!s) { out.gone.push(b.ref); if (b.k === 'cap') out.lostCap.push(b.o); return; }
      if (s.k !== b.k) (s.k === 'cap' ? out.newCap : out.upgraded).push(s);
      if (s.hp < b.hp) out.hurt.push({ s, d: b.hp - s.hp });
      if (s.inv.mon !== b.mon) out.money.push({ s, d: s.inv.mon - b.mon });
      if (s.k === 'col' && berryCount(s.inv.mat) > berryCount(b.mat)) out.berries.push(s);
      if (s.k === 'min' && (s.inv.mat[s.mt] || 0) > (b.mat[s.mt] || 0)) out.ores.push(s);
      if (JSON.stringify(s.inv.mat) !== JSON.stringify(b.mat)) out.cargo++;
    });
    G.sites.forEach(s => { if (!a.sites.has(s.id)) out.built.push(s); });
    G.bridges.forEach(b => { if (!a.bridges.has(lineKey(b))) out.bridges.push(b); });
    if (a.walls) { const W = new Set((G.walls || []).map(w => w.id)); a.walls.forEach((w, id) => { if (!W.has(id)) out.walls.push(w); }); }   // pezzi di muro crollati
    out.wallHits = a.wallHp ? (G.walls || []).filter(w => a.wallHp.has(w.id) && w.hp < a.wallHp.get(w.id)) : [];   // pezzi colpiti (ancora in piedi)
    G.roads.forEach(r => { if (!a.roads.has(lineKey(r))) out.roads.push(r); });
    const terrBy = {};
    for (let i = 0; i < G.terr.length; i++) if (G.terr[i] !== a.terr[i] && G.terr[i] >= 0) (terrBy[G.terr[i]] = terrBy[G.terr[i]] || []).push(i);
    out.terr = Object.keys(terrBy).map(o => ({ o: +o, cells: terrBy[o] }));
    G.players.forEach((q, o) => { if (q.noCap && !a.noCap[o]) out.lostCap.push(o); });
    return out;
  }
  FX.changes = changes;

  // percorso di una truppa: il viaggio sulla strada (se c'era) o la linea dritta
  function pathOf(G, u, from) {
    const lp = G.lastPath;
    if (lp && lp.ids.includes(u.id) && lp.pts.length > 1) return [from].concat(lp.pts.slice(1, -1).map(q => [q[0] + lp.off[u.id][0], q[1] + lp.off[u.id][1]])).concat([[u.x, u.y]]);
    return [from, [u.x, u.y]];
  }

  // ---------- da azione a spettacolo ----------
  // kind: 'tap' (solo selezione), 'act' (azione generica), 'shoot', 'bomb', 'berry', 'mine', 'turn', 'undo'
  // x: dettagli dell'azione (chi spara, da dove parte la bomba, il dado…)
  FX.react = function (G, kind, a, x, commit, msg) {
    x = x || {};
    const changed = JSON.stringify([G.units, G.sites, G.roads, G.bridges, G.rad, G.moved, G.shots, G.berried, G.p, G.round, G.players, G.phase, G.np, (G.walls || []).length]) !== a.sig;
    const ch = changes(G, a);
    FX.log.push(kind); if (FX.log.length > 30) FX.log.shift();
    if (!changed && kind !== 'tap' && kind !== 'turn') { if (msg) DM.Sfx.play('error'); FX.finish(); commit(); return Promise.resolve(); }
    if (!changed) { FX.finish(); commit(); return Promise.resolve(); }
    return FX.play(async R => {
      const pc = DM.PLAYER_COLORS;
      const pol = !!(DM.isPolvere && DM.isPolvere());   // Polvere da sparo: moschetti, cannoni, Razzi e Polveriera (come il gioco normale)
      const ant = !!(DM.isOld && DM.isOld()) && !pol;   // Antichità e Medioevo: frecce, massi, spade; Frecce infuocate (Pioggia di fuoco) e Fulmine di Giove
      const med = !!(DM.isMedioevo && DM.isMedioevo());   // Medioevo: palle di fuoco, il Drago, la Pioggia di meteore
      const sty = DM.troopStyle ? DM.troopStyle(G, G.p) : '', magic = sty === 'maghi', dyn = sty === 'miniera', merc = sty === 'mercanti', tribe = sty === 'tribu';   // stile di chi sta giocando
      // ---- fase "prima": la mappa mostra ancora com'era ----
      if (kind === 'shoot' && x.from && x.from.length) {
        await (pol ? polShots : med ? medShots : ant ? antShots : magic ? magicShots : merc ? coinShots : tribe ? arrowShots : sty === 'vichingo' ? axeShots : shots)(R, x.from, x.tx, x.ty);
      } else if (kind === 'bomb') {
        const big = x.k === 'superbomba';
        // il volo: diverso per stile (e per Bomba / Superbomba)
        // (il fulmine e la pioggia di stelle cadono dal cielo: sono loro il "volo")
        const fly = pol ? (big ? tntFlight : bombFlight) : med && big ? (R2, a, b, tx, ty) => starRain(R2, tx, ty) : ant ? (big ? (R2, a, b, tx, ty) => boltStrike(R2, tx, ty, true) : fireArrowRain) : sty === 'vichingo' ? (big ? (R2, a, b, tx, ty) => boltStrike(R2, tx, ty) : barrelFlight)
          : big && magic ? (R2, a, b, tx, ty) => starRain(R2, tx, ty) : big && dyn ? tntFlight : big && merc ? ingotFlight : big && tribe ? bigRockFlight
          : magic ? spellFlight : merc ? chestFlight : tribe ? rockFlight : bombFlight;
        await fly(R, x.sx, x.sy, x.tx, x.ty, big, dyn);
      } else if (kind === 'board' && x.to) {
        await boardFx(R, x.from || [], x.to, pc[G.p]);
      } else if (kind === 'heal' && x.pts && x.pts.length) {
        await healFx(R, x.from || [], x.pts);
      } else if (kind === 'berry') {
        await berryFlight(R, x.sx, x.sy, x.tx, x.ty, x.col);
      } else if (kind === 'mine' && x.die) {
        await FX.rollDice(R, x.die);
      } else if (kind === 'turn' && a.cells && G.map.erupt.length > a.erupt) {
        const cellsNew = [], Z = DM.BIOMES.indexOf('Z'), V = DM.BIOMES.indexOf('V');
        for (let i = 0; i < G.map.cells.length; i++) if (G.map.cells[i] !== a.cells[i] && (G.map.cells[i] === Z || G.map.cells[i] === V)) cellsNew.push(i);
        const volc = G.map.erupt.slice(a.erupt).map(z => G.map.volc[z.v]).filter(Boolean);
        if (volc.length) {
          if (FX.on && DM.focusMap) DM.focusMap(volc[0][0], volc[0][1]);   // si guarda il vulcano mentre erutta
          await eruption(R, G, volc, cellsNew);
          if (FX.on && DM.focusMap) DM.focusMap();                       // poi la Capitale di chi gioca
        }
      } else if (ch.bridges.length || ch.roads.length) {
        // ponte o strada che si allunga
        const segs = ch.bridges.map(b => [b.x1, b.y1, b.x2, b.y2, b.lv === 2 ? '#444' : '#8a6b3b', .3]).concat(ch.roads.map(r => [r.x1, r.y1, r.x2, r.y2, '#5b4a3a', .24]));
        R.sfx(ch.bridges.length ? 'build' : 'road', { dur: .6 });
        await R.anim(.6, (c, p) => {
          segs.forEach(([x1, y1, x2, y2, col, w]) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(lerp(x1, x2, easeOut(p)), lerp(y1, y2, easeOut(p))); c.stroke(); });
        });
      }

      // ---- la mappa si aggiorna ----
      const moving = ch.moved.filter(m => !ch.born.includes(m.u));
      // le truppe che viaggiano e quelle nuove si nascondono prima di ridisegnare (le disegna l'animazione)
      const groups = new Map();
      moving.forEach(m => { const key = m.u.g ? 'g' + m.u.g : 'u' + m.u.id; if (!groups.has(key)) groups.set(key, { u: m.u, pts: pathOf(G, m.u, m.from), ids: [] }); groups.get(key).ids.push(m.u.id); });
      const items = [...groups.values()];
      R.hideU(items.flatMap(i => i.ids));
      R.hideU(ch.born.map(u => u.id));
      if (ch.built.length || ch.upgraded.length) R.hideS(ch.built.concat(ch.upgraded).filter(s => !s.par).map(s => s.id));
      R.commit();

      // ---- fase "dopo": non blocca ----
      const jobs = [];
      if (kind === 'turn') {
        banner(G.names[G.p], pc[G.p], G.round);
        R.sfx('turn');
      }
      if (kind === 'bomb') {
        const big = x.k === 'superbomba';
        const vik = sty === 'vichingo' || ant;
        if (ant) { /* i suoni sono già nel volo: frecce e fuoco, tuono */ } else if (magic) R.sfx('magicBoom', { big }); else if (merc) R.sfx('chestBoom', { big }); else if (!vik || !big) R.sfx(big ? 'superBoom' : 'bombBoom');
        if (dyn || tribe) R.sfx('rocks', { big });
        R.buzz(big ? 'super' : 'bomb'); R.shake(big ? 18 : ant ? 4 : 9, big ? 1.1 : .5);
        // lo scoppio: diverso per stile (la Superbomba ha il suo)
        const boom = (med || pol) && big ? crater : vik ? (big ? boltScar : pitchFire) : big && magic ? spellBurst : big && dyn ? crater : big && merc ? coinFountain : big && tribe ? fireRain
          : magic ? spellBurst : merc ? chestBurst : explosion;
        jobs.push(boom(R, x.tx, x.ty, big, dyn || tribe));
      }
      if (kind === 'berry') { R.sfx('berrySplat'); jobs.push(splat(R, x.tx, x.ty, x.col)); }
      if (kind === 'shoot' && x.from && x.from.length) { if (!ant) jobs.push(impact(R, x.tx, x.ty)); R.buzz('hit'); }
      if (items.length) { const len = Math.max(...items.map(i => pathLen(i.pts))); marchPrints(R, G, items, clamp(.35 + len * .07, .45, 1.2)); jobs.push(travel(R, G, items)); }
      ch.born.forEach(u => { jobs.push(spawn(R, G, u)); });
      if (ch.born.length && !items.length) R.sfx(ch.boarded ? 'board' : 'deploy');
      else if (ch.boarded) R.sfx('board');
      ch.built.forEach(s => {
        if (s.par) { const p0 = DM.siteById(G, s.par); R.sfx('build', { dur: .8 }); if (p0) jobs.push(sparkle(R, p0.x, p0.y, '#fff3b0', 10, .9)); }
        else jobs.push(construct(R, G, s, s.k === 'min' ? .8 : 1));
      });
      ch.upgraded.forEach(s => { R.sfx('upgrade'); jobs.push(construct(R, G, s, .9)); });
      ch.newCap.forEach(s => { R.sfx('capNew'); jobs.push(sparkle(R, s.x, s.y, '#ffd54a', 14, 1.2)); });
      ch.gone.forEach(s => jobs.push(crumble(R, G, s)));
      // 🧪 Assedio: il petardo che fa saltare la porta (lo scoppio, poi la porta crolla)
      const S1 = G.bat && G.bat.siege, S0 = a.siege, booms = S0 && G.boomFx ? G.boomFx.slice(S0.booms) : [];
      if (booms.length) { R.sfx('bombBoom'); R.buzz('bomb'); R.shake(9, .5); booms.forEach(b => jobs.push(explosion(R, b.x, b.y, false))); }
      if (ch.walls.length) {
        R.shake(ch.walls.some(w => w.tower) ? 8 : 5, .5);
        ch.walls.forEach((w, i) => jobs.push(wallFall(R, w, i * .12 + (booms.length ? .15 : 0))));
        if (ch.walls.some(w => !w.gate)) R.sfx('wallCrash', { big: ch.walls.some(w => w.tower) }, booms.length ? .15 : 0);
        if (ch.walls.some(w => w.gate)) R.sfx('gateBreak', null, booms.length ? .1 : 0);
      } else if (ch.wallHits.length) R.sfx(ch.wallHits.some(w => !w.gate) ? 'stoneHit' : 'woodHit', null, .05);
      if (S1 && S0) {
        if (S0.dep && !G.bat.dep) R.sfx('horn', null, .6);   // finito lo schieramento: comincia l'assedio
        if (G.phase === 'over' && !S0.over && G.winner === S1.att) R.sfx('bells', { big: true }, .4);   // la città è caduta
        else if ((S1.hold || 0) > S0.hold) R.sfx('bells', null, .3);   // il nemico è in piazza: le campane a martello
      }
      if (ch.lostCap.length) { R.sfx('capLost', null, .3); R.buzz('capLost'); }
      if (ch.dead.length) { R.sfx('death', null, .1); ch.dead.forEach(b => jobs.push(poof(R, b.x, b.y))); }
      ch.hurt.forEach(h => { const q = h.u || h.s; jobs.push(R.anim(1.1, (c, p, F) => text(c, F, q.x, q.y, '−' + DM.fmtN(h.d), '#ff6b5b', p), .1)); });
      ch.healed.forEach(h => { jobs.push(R.anim(1.1, (c, p, F) => text(c, F, h.u.x, h.u.y, '+' + DM.fmtN(h.d), '#7be08a', p))); jobs.push(sparkle(R, h.u.x, h.u.y, '#b6ffb0', 8, .6)); });
      if (x.potion) { R.sfx('potion'); (x.at ? [x.at] : []).forEach(q => jobs.push(sparkle(R, q[0], q[1], '#d9a6ff', 10, .7))); }
      // soldi (vendite e acquisti): monete, e il numero sull'edificio
      const sold = ch.money.filter(m => m.d !== 0 && kind !== 'turn' && kind !== 'bomb' && kind !== 'shoot');
      if (sold.length) {
        R.sfx('coins', { n: sold.some(m => m.d > 0) ? 4 : 2 });
        sold.forEach(m => jobs.push(R.anim(1.1, (c, p, F) => text(c, F, m.s.x, m.s.y, (m.d > 0 ? '+' : '−') + DM.fmtN(Math.abs(m.d)), m.d > 0 ? '#ffd54a' : '#ffffff', p))));
      } else if (ch.cargo && !ch.built.length && !x.potion && kind === 'act' && !ch.born.length) R.sfx('cargo');
      // a inizio giro: rendite, miniere, bacche cresciute (di tutti)
      if (kind === 'turn') {
        const inc = ch.money.filter(m => m.d > 0);
        if (inc.length) { R.sfx('coins', { n: 4 }, .5); inc.forEach(m => jobs.push(R.anim(1.2, (c, p, F) => text(c, F, m.s.x, m.s.y, '+' + DM.fmtN(m.d), '#ffd54a', p), .5))); }
        // stile dei mercanti: dalle Città e dalla Capitale di chi gioca saltano fuori le monete
        if (merc) {
          const mine = inc.filter(m => m.s.o === G.p && (m.s.k === 'cap' || m.s.k === 'citta'));
          if (mine.length) R.sfx('coins', { n: 6 }, .6);
          mine.forEach(m => { const cs = parts(6, () => ({ a: rnd(-2.6, -.5), v: rnd(.6, 1.2) })); jobs.push(R.anim(1.1, (c, p, F) => { const K = Math.max(.25, minCm(F, 10)); cs.forEach(q => coin(c, m.s.x + Math.cos(q.a) * K * 2 * q.v * p, m.s.y + Math.sin(q.a) * K * 3 * q.v * p + p * p * K * 3, K * .35, 1 - p)); }, .5)); });
        }
        if (ch.ores.length) { R.sfx('mine', null, .7); ch.ores.forEach(s => jobs.push(sparkle(R, s.x, s.y, '#e6edf3', 8, .7))); }
        if (ch.berries.length) { R.sfx('berryGrow', null, .9); ch.berries.forEach(s => jobs.push(sparkle(R, s.x, s.y, '#ff7aa8', 10, .8))); }
      }
      // territorio preso
      if (ch.terr.length && kind !== 'turn') {
        R.sfx('conquer', null, items.length ? .4 : 0);
        ch.terr.forEach(t => jobs.push(territory(R, t.cells, pc[t.o])));
      } else if (ch.terr.length) ch.terr.forEach(t => jobs.push(territory(R, t.cells, pc[t.o])));
      if (kind === 'army') R.sfx('army');
      if (kind === 'undo') R.sfx('move', { kind: 'land', t: 'S', dur: .4 });
      await Promise.all(jobs);
    }, commit);
  };

  // Animazioni spente dalle Impostazioni: si ferma tutto subito
  // (e anche il cartello del turno, se è ancora sullo schermo)
  FX.stopAll = function () { FX.finish(); const b = $('banner'); if (b) b.classList.remove('go'); };
  P.on(s => { if (!s.anim) FX.stopAll(); });
})(globalThis.DM = globalThis.DM || {});
