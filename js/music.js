// Damamondo – la sigla: musica originale suonata dal browser (Web Audio), senza file e senza diritti di altri.
// Re minore, 92 battiti al minuto. Un giro completo dura 64 battute (circa 2 minuti e 47 secondi) e poi ricomincia:
//   sezione 1 (battute 1–16):  archi e arpeggio, basso          → apertura tranquilla
//   sezione 2 (17–32):         + melodia (flauto) e tamburi leggeri
//   sezione 3 (33–48):         + melodia raddoppiata dal corno, tamburi pieni → il momento "avventura"
//   sezione 4 (49–64):         pausa: archi, campanelle e frammenti di melodia, niente tamburi
// La stessa partitura si può "registrare" in un file per i video (DM.Music.render).
(function (DM) {
  'use strict';
  const BPM = 92, BEAT = 60 / BPM, BAR = 4 * BEAT, LOOP = 64;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // Accordi (note MIDI): Re minore, Si bemolle, Fa, Do, Sol minore, La
  const CH = { Dm: [50, 53, 57], Bb: [46, 50, 53], F: [53, 57, 60], C: [48, 52, 55], Gm: [43, 50, 55], A: [45, 49, 52] };
  const PROG = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Bb', 'F', 'C', 'Dm', 'Bb', 'C', 'Dm', 'A'];
  // Melodia di 16 battute: [nota MIDI o null (pausa), durata in battiti]
  const MEL = [
    [[69, 1], [74, 1], [76, 1], [77, 1]], [[77, 2], [74, 1], [70, 1]], [[72, 1.5], [69, .5], [72, 1], [77, 1]], [[76, 3], [72, 1]],
    [[74, 1], [77, 1], [81, 2]], [[79, 1], [77, 1], [74, 2]], [[70, 1], [74, 1], [79, 1], [77, 1]], [[76, 2], [73, 2]],
    [[74, 1], [77, 1], [82, 2]], [[81, 1.5], [79, .5], [77, 2]], [[79, 2], [76, 1], [72, 1]], [[74, 3], [null, 1]],
    [[77, 1], [79, 1], [81, 1], [82, 1]], [[81, 1], [79, 1], [76, 2]], [[77, 1], [76, 1], [74, 2]], [[73, 2], [76, 2]]
  ];

  // ---------- strumenti (ogni funzione suona una nota sul contesto audio c, verso l'uscita out) ----------
  function env(c, g, t, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }
  function pad(c, out, notes, t, dur) {        // archi morbidi: due seghe leggermente stonate e filtrate
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = .3;
    const g = c.createGain(); env(c, g, t, .3, .032, Math.max(0, dur - .3), 1.1);
    f.connect(g); g.connect(out);
    notes.forEach(m => [-6, 6].forEach(cents => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = cents;
      o.connect(f); o.start(t); o.stop(t + dur + 1.4);
    }));
  }
  function pluck(c, out, m, t, vol) {          // arpeggio pizzicato
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m);
    const g = c.createGain(); env(c, g, t, .005, vol, 0, .45);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + .5);
  }
  function bell(c, out, m, t) {                // campanella
    [1, 2.76].forEach((r, i) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz(m) * r;
      const g = c.createGain(); env(c, g, t, .005, i ? .012 : .05, 0, i ? .6 : 1.8);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 2);
    });
  }
  function bass(c, out, m, t, dur) {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m);
    const g = c.createGain(); env(c, g, t, .02, .16, Math.max(0, dur - .3), .3);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .4);
  }
  function flute(c, out, m, t, dur, vol) {     // melodia: sinusoide con vibrato
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz(m);
    const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.2; vg.gain.value = hz(m) * .006;
    v.connect(vg); vg.connect(o.frequency);
    const g = c.createGain(); env(c, g, t, .06, vol, Math.max(0, dur - .2), .25);
    o.connect(g); g.connect(out); o.start(t); v.start(t); o.stop(t + dur + .4); v.stop(t + dur + .4);
  }
  function horn(c, out, m, t, dur) {           // corno: sega filtrata, un'ottava sotto la melodia
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m - 12);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    const g = c.createGain(); env(c, g, t, .09, .05, Math.max(0, dur - .25), .3);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .5);
  }
  let noiseBuf = null;
  function noise(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0); let s = 12345;
    for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
    return noiseBuf;
  }
  function drum(c, out, t, f0, f1, vol, len) { // tamburo: sinusoide che scende di tono
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .6);
    const g = c.createGain(); env(c, g, t, .003, vol, 0, len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05);
  }
  function shaker(c, out, t, vol) {
    const s = c.createBufferSource(); s.buffer = noise(c);
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
    const g = c.createGain(); env(c, g, t, .002, vol, 0, .06);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + .1);
  }
  // colpo grande (per i video: esplosione, eruzione)
  function boom(c, out, t, vol) {
    drum(c, out, t, 110, 28, vol * .9, 1.6);
    const s = c.createBufferSource(); s.buffer = noise(c);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2500, t); f.frequency.exponentialRampToValueAtTime(200, t + 1.2);
    const g = c.createGain(); env(c, g, t, .005, vol * .5, 0, 1.4);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 1);
    const s2 = c.createBufferSource(); s2.buffer = noise(c); s2.loop = true;
    const f2 = c.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 5000;
    const g2 = c.createGain(); env(c, g2, t, .01, vol * .08, 0, 2.4);
    s2.connect(f2); f2.connect(g2); g2.connect(out); s2.start(t); s2.stop(t + 2.6);
  }

  // riverbero: risposta all'impulso fatta di rumore che si spegne (2,5 s)
  function reverb(c) {
    const len = Math.floor(c.sampleRate * 2.5), b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = 777 + ch; for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x3fffffff - 1) * Math.pow(1 - i / len, 3); } }
    const cv = c.createConvolver(); cv.buffer = b; return cv;
  }
  // catena di uscita: suono diretto + riverbero → master
  function chain(c, master) {
    const dry = c.createGain(), wet = c.createGain(), rv = reverb(c), send = c.createGain();
    dry.gain.value = .8; wet.gain.value = .35; send.gain.value = 1;
    send.connect(dry); send.connect(rv); rv.connect(wet); dry.connect(master); wet.connect(master);
    return send;
  }

  // ---------- la partitura: suona la battuta "bar" (0–63) a partire dal tempo t ----------
  // sec: 0 apertura, 1 melodia, 2 avventura, 3 pausa. quiet: in partita (più leggera, senza tamburi pieni)
  function playBar(c, out, bar, t, sec, quiet) {
    const i = bar % 16, chord = CH[PROG[i]], root = chord[0];
    const tones = chord.concat(chord[0] + 12);
    // archi
    pad(c, out, chord.map(m => m + 12), t, BAR - .1);
    // arpeggio a ottavi
    const pat = [0, 1, 2, 3, 2, 1, 2, 3];
    if (sec !== 3) pat.forEach((k, j) => pluck(c, out, tones[k] + 12, t + j * BEAT / 2, sec === 0 ? .045 : .055));
    else [0, 2].forEach(j => bell(c, out, tones[j * 1 + 1] + 24, t + j * 2 * BEAT));
    // basso
    if (sec === 0 || sec === 3) bass(c, out, root - 12, t, BAR - .1);
    else { bass(c, out, root - 12, t, 1.6 * BEAT); bass(c, out, root - 12, t + 2 * BEAT, 1.4 * BEAT); bass(c, out, chord[2] - 12, t + 3.5 * BEAT, .45 * BEAT); }
    // melodia
    if (sec === 1 || sec === 2) {
      let b = 0;
      MEL[i].forEach(([m, d]) => {
        if (m !== null) { flute(c, out, m, t + b * BEAT, d * BEAT * .95, sec === 2 ? .11 : .095); if (sec === 2) horn(c, out, m, t + b * BEAT, d * BEAT * .9); }
        b += d;
      });
    } else if (sec === 3 && i % 2 === 0) flute(c, out, MEL[i][0][0], t, 2 * BEAT, .06);
    // tamburi
    if (sec === 1 && !quiet) { drum(c, out, t, 90, 50, .22, .5); drum(c, out, t + 2 * BEAT, 90, 50, .16, .5); }
    if (sec === 2) {
      drum(c, out, t, 95, 45, quiet ? .2 : .32, .6); drum(c, out, t + 1.5 * BEAT, 140, 80, quiet ? .08 : .14, .35);
      drum(c, out, t + 2 * BEAT, 95, 45, quiet ? .16 : .26, .6);
      if (!quiet) for (let j = 0; j < 8; j++) shaker(c, out, t + j * BEAT / 2, j % 2 ? .025 : .04);
      if (i % 4 === 3 && !quiet) [3, 3.33, 3.66].forEach((x, k) => drum(c, out, t + x * BEAT, 170 - k * 20, 90, .14, .25));
    }
  }

  // ---------- la sigla epica (premio della mappa originale) ----------
  // Un brano diverso dalla sigla: re minore, 104 battiti, marcia da battaglia. Melodia e accordi propri,
  // ottoni che squillano a terzine, un coro ("ah"), ostinato di archi a sedicesimi e tamburi da guerra.
  //   sezione 1 (battute 1–16):  richiami di corni e tamburi che crescono      → l'attesa
  //   sezione 2 (17–32):         il tema agli ottoni gravi, coro sotto          → la marcia
  //   sezione 3 (33–48):         il tema in alto, coro e ottoni pieni, piatti   → la battaglia
  //   sezione 4 (49–64):         coro solo e un corno lontano, poi il rullo     → la quiete prima di ricominciare
  const EBPM = 104, EBEAT = 60 / EBPM, EBAR = 4 * EBEAT;
  const EPROG = ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'C', 'A'];
  const EMEL = [
    [[62, 1.5], [69, .5], [69, 2]], [[67, .5], [69, .5], [70, 1], [69, 2]], [[70, 1.5], [74, .5], [74, 2]], [[72, .5], [70, .5], [69, 1], [65, 2]],
    [[69, 1.5], [72, .5], [72, 2]], [[74, .5], [72, .5], [70, 1], [69, 2]], [[67, 1.5], [72, .5], [76, 2]], [[73, 3], [null, 1]],
    [[74, 1.5], [81, .5], [81, 2]], [[79, .5], [77, .5], [79, 1], [74, 2]], [[79, 1.5], [74, .5], [70, 2]], [[73, 1], [76, 1], [81, 2]],
    [[81, 1.5], [77, .5], [74, 2]], [[77, .5], [79, .5], [77, 1], [74, 2]], [[76, 1], [79, 1], [76, 1], [72, 1]], [[73, 2], [69, 1], [73, 1]]
  ];
  function stab(c, out, m, t, vol) {            // archi gravi staccati (ostinato)
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    const g = c.createGain(); env(c, g, t, .008, vol, .03, .1);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + .2);
  }
  function brass(c, out, m, t, dur, vol) {      // ottoni: due seghe aperte, il filtro si apre all'attacco
    const f = c.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2200, t + .08); f.frequency.linearRampToValueAtTime(1200, t + Math.max(.1, dur));
    const g = c.createGain(); env(c, g, t, .04, vol, Math.max(0, dur - .15), .3);
    f.connect(g); g.connect(out);
    [-7, 7].forEach(d => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + .45); });
  }
  function choir(c, out, notes, t, dur, vol) {  // coro "ah": seghe filtrate su due formanti, con vibrato lento
    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 750; f1.Q.value = 4;
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 5;
    const g = c.createGain(); env(c, g, t, .5, vol, Math.max(0, dur - .5), .9);
    f1.connect(g); f2.connect(g); g.connect(out);
    notes.forEach((m, k) => [-9, 0, 9].forEach(d => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d + (k % 2 ? 3 : -3);
      const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 4.6 + k * .3; vg.gain.value = hz(m) * .004; v.connect(vg); vg.connect(o.frequency);
      o.connect(f1); o.connect(f2); o.start(t); v.start(t); o.stop(t + dur + 1); v.stop(t + dur + 1);
    }));
  }
  function cymbal(c, out, t, len, vol) {        // piatto che si gonfia (rullo) fino al tempo t + len
    const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3500;
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len); g.gain.exponentialRampToValueAtTime(.0001, t + len + 1.8);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len + 1.9);
  }
  function crash(c, out, t, vol) {              // piatto colpito
    const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000;
    const g = c.createGain(); env(c, g, t, .003, vol, 0, 1.6);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 1.7);
  }
  function snare(c, out, t, vol) {              // rullante da marcia
    const s = c.createBufferSource(); s.buffer = noise(c);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = .7;
    const g = c.createGain(); env(c, g, t, .002, vol, 0, .12);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + .15);
    drum(c, out, t, 220, 160, vol * .5, .08);
  }
  function playEpic(c, out, bar, t, sec, quiet) {
    const i = bar % 16, chord = CH[EPROG[i]], root = chord[0], B = EBEAT, k = quiet ? .55 : 1;
    // archi e basso
    pad(c, out, chord.map(m => m + 12), t, EBAR - .05);
    bass(c, out, root - 12, t, 1.8 * B); bass(c, out, root - 12, t + 2 * B, 1.3 * B); bass(c, out, root - 5, t + 3.5 * B, .45 * B);
    // ostinato a sedicesimi: la-la-la-LA, sempre sulla tonica e sulla quinta (non nella quiete)
    if (sec !== 3) for (let j = 0; j < 16; j++) stab(c, out, [root, root, root + 7, root][j % 4] + (j >= 8 && sec === 2 ? 12 : 0), t + j * B / 4, (j % 4 === 3 ? .05 : .03) * k);
    // coro: da metà della marcia in poi, e da solo nella quiete
    if (sec >= 1) choir(c, out, chord.map(m => m + (sec === 2 ? 12 : 0)), t, EBAR - .05, (sec === 3 ? .05 : sec === 2 ? .045 : .03) * k);
    // il tema
    if (sec === 1 || sec === 2) {
      let b = 0;
      EMEL[i].forEach(([m, d]) => {
        if (m !== null) {
          brass(c, out, m - 12, t + b * B, d * B * .9, .05);
          if (sec === 2) { brass(c, out, m, t + b * B, d * B * .9, .04); brass(c, out, m + 12, t + b * B, d * B * .85, .012); }
        }
        b += d;
      });
    }
    // squilli di ottoni a terzine (attesa e battaglia), e un corno lontano nella quiete
    if (sec === 0 || (sec === 2 && i % 4 === 3)) {
      const top = chord[0] + 12;
      [0, 1, 2].forEach(n => brass(c, out, top, t + 3 * B + n * B / 3, B / 3 * .7, .045 * k));
      if (sec === 0) brass(c, out, top + 7, t, 2.5 * B, .03 * k);
    }
    if (sec === 3 && i % 4 === 0) brass(c, out, EMEL[i][0][0] - 12, t + B, 2.5 * B, .035);
    // tamburi da guerra: grancassa pesante, rullante da marcia, tom a terzine
    if (sec === 0) { drum(c, out, t, 60, 34, (.18 + i * .015) * k, 1); if (i >= 8) [2, 2.5, 3, 3.5].forEach(x => snare(c, out, t + x * B, (.03 + i * .004) * k)); }
    if (sec === 1 || sec === 2) {
      drum(c, out, t, 58, 32, .42 * k, 1.1); drum(c, out, t + 1.5 * B, 58, 32, .25 * k, .8); drum(c, out, t + 2 * B, 58, 32, .38 * k, 1.1);
      [1, 3].forEach(x => snare(c, out, t + x * B, .09 * k));
      if (sec === 2) { [.5, 2.5, 3.5].forEach(x => snare(c, out, t + x * B, .04 * k)); if (i % 4 === 0) crash(c, out, t, .07 * k); }
      if (i % 4 === 3) [3, 3 + 1 / 3, 3 + 2 / 3].forEach((x, n) => drum(c, out, t + x * B, 130 - n * 20, 70, (.2 + n * .05) * k, .4));
    }
    if (sec === 3 && i >= 14) { for (let j = 0; j < (i === 15 ? 16 : 8); j++) snare(c, out, t + (i === 15 ? 0 : 2 * B) + j * B / 4, (.02 + j * .006) * k); if (i === 15) cymbal(c, out, t, EBAR, .07 * k); }
    if (sec === 0 && i === 15) cymbal(c, out, t, EBAR, .06 * k);
  }

  // ---------- le sigle dei trofei segreti ----------
  const CH2 = Object.assign({}, CH, { D: [50, 54, 57], Dm9: [50, 53, 57, 64], Bb7: [46, 50, 53, 57], F7: [53, 57, 60, 64], Cs: [48, 50, 55, 60], Gm9: [43, 50, 53, 57], As: [45, 50, 52, 57] });
  const playMel = (mel, t, B, fn) => { let b = 0; mel.forEach(([m, d]) => { if (m !== null) fn(m, t + b * B, d * B); b += d; }); };
  function kick(c, out, t, vol) { drum(c, out, t, 150, 42, vol, .35); }
  function hat(c, out, t, vol, len) {
    const s = c.createBufferSource(); s.buffer = noise(c);
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 8000;
    const g = c.createGain(); env(c, g, t, .001, vol, 0, len || .04);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + (len || .04) + .05);
  }

  // "Lampo" (vinci in meno di 15 giri): veloce e ritmata, 150 battiti, suoni da videogioco e fulmini.
  //   sezione 1: basso che pulsa, charleston e cassa, un fulmine → la partenza
  //   sezione 2: il tema (onda quadra)          sezione 3: il tema in alto, raddoppiato, batteria piena
  //   sezione 4: arpeggio velocissimo e un rullo     sezione 5: un secondo tema     sezione 6: il primo tema in alto, gran finale
  // (96 battute, circa 2 minuti e 34 secondi)
  const LBPM = 150, LBEAT = 60 / LBPM, LBAR = 4 * LBEAT;
  const LPROG = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A', 'Gm', 'Gm', 'Bb', 'C', 'Dm', 'Bb', 'C', 'A'];
  const LMEL = [
    [[74, .5], [74, .5], [77, .5], [74, .5], [81, 1], [79, .5], [77, .5]], [[76, .5], [77, .5], [76, .5], [74, .5], [72, 1], [69, 1]],
    [[70, .5], [74, .5], [77, .5], [74, .5], [82, 1], [81, .5], [79, .5]], [[79, 1], [76, 1], [72, 1], [null, 1]],
    [[74, .5], [74, .5], [77, .5], [74, .5], [81, 1], [79, .5], [77, .5]], [[76, .5], [77, .5], [79, .5], [81, .5], [82, 1], [81, 1]],
    [[79, .5], [77, .5], [74, .5], [77, .5], [79, 1], [77, .5], [74, .5]], [[73, 1.5], [76, .5], [81, 2]],
    [[79, .5], [79, .5], [82, .5], [79, .5], [86, 1], [84, .5], [82, .5]], [[81, .5], [79, .5], [77, .5], [79, .5], [74, 2]],
    [[77, .5], [77, .5], [81, .5], [77, .5], [84, 1], [82, .5], [81, .5]], [[79, 1], [84, 1], [79, 1], [76, 1]],
    [[81, .5], [77, .5], [74, .5], [77, .5], [81, .5], [86, .5], [84, .5], [81, .5]], [[82, 1], [81, .5], [79, .5], [77, 1], [74, 1]],
    [[76, .5], [77, .5], [79, .5], [76, .5], [72, 1], [76, 1]], [[73, 1], [76, 1], [81, 1.5], [null, .5]]
  ];
  // seconda parte (sezione 5): un tema nuovo, più saltellante, sugli accordi in un altro ordine
  const LPROG2 = ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A', 'Gm', 'A', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'A'];
  const LMEL2 = [
    [[74, .75], [77, .75], [82, .5], [81, 1], [77, 1]], [[79, .75], [76, .75], [72, .5], [76, 2]],
    [[77, .5], [76, .5], [74, .5], [76, .5], [77, 1], [81, 1]], [[74, 3], [null, 1]],
    [[82, .75], [81, .75], [79, .5], [77, 1], [74, 1]], [[76, .75], [79, .75], [84, .5], [84, 2]],
    [[85, 1], [81, 1], [76, 1], [73, 1]], [[76, .5], [79, .5], [81, .5], [85, .5], [88, 2]],
    [[86, 1.5], [82, .5], [79, 2]], [[85, 1.5], [81, .5], [76, 2]],
    [[77, .5], [81, .5], [86, 1], [84, .5], [81, .5], [77, 1]], [[82, 2], [79, 2]],
    [[79, .5], [82, .5], [86, .5], [82, .5], [91, 1], [89, 1]], [[88, 1], [85, 1], [81, 1], [76, 1]],
    [[74, .5], [77, .5], [81, .5], [86, .5], [89, 1], [86, 1]], [[85, 2], [88, 1], [null, 1]]
  ];
  function chip(c, out, m, t, dur, vol, type) {   // onda quadra da videogioco, un filo di vibrato
    const o = c.createOscillator(); o.type = type || 'square'; o.frequency.value = hz(m);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200;
    const g = c.createGain(); env(c, g, t, .005, vol, Math.max(0, dur - .06), .06);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .15);
  }
  function zap(c, out, t, vol) {                  // il fulmine: scarica che scende e tuono
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(2400, t); o.frequency.exponentialRampToValueAtTime(60, t + .35);
    const g = c.createGain(); env(c, g, t, .002, vol * .25, 0, .35);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + .4);
    const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8;
    f.frequency.setValueAtTime(7000, t); f.frequency.exponentialRampToValueAtTime(250, t + .5);
    const g2 = c.createGain(); env(c, g2, t, .002, vol * .5, 0, .9);
    s.connect(f); f.connect(g2); g2.connect(out); s.start(t); s.stop(t + 1);
    drum(c, out, t + .05, 80, 30, vol * .7, 1.2);
  }
  function playLampo(c, out, bar, t, sec0, quiet) {
    const two = sec0 === 4, sec = two ? 2 : sec0 === 5 ? 2 : sec0;
    const i = bar % 16, chord = CH2[(two ? LPROG2 : LPROG)[i]], root = chord[0], B = LBEAT, k = quiet ? .6 : 1;
    // basso che pulsa a ottavi (tonica e ottava)
    for (let j = 0; j < 8; j++) chip(c, out, root - 12 + (j % 2 ? 12 : 0), t + j * B / 2, B / 2 * .8, .07, 'sawtooth');
    pad(c, out, chord.map(m => m + 12), t, LBAR - .05);
    // batteria
    for (let j = 0; j < 4; j++) kick(c, out, t + j * B, (sec === 0 && i < 4 ? .2 : .32) * k);
    for (let j = 0; j < (sec === 2 ? 16 : 8); j++) hat(c, out, t + j * B / (sec === 2 ? 4 : 2), (j % 2 ? .02 : .035) * k);
    if (sec >= 1 && sec < 3) [1, 3].forEach(x => snare(c, out, t + x * B, .1 * k));
    if (sec === 0 && i >= 12) [1, 3].forEach(x => snare(c, out, t + x * B, .06 * k));
    // il tema
    if (two) playMel(LMEL2[i], t, B, (m, s, d) => { chip(c, out, m, s, d * .9, .07); chip(c, out, m - 12, s, d * .9, .05, 'triangle'); });
    else if (sec === 1 || sec === 2) playMel(LMEL[i], t, B, (m, s, d) => {
      chip(c, out, m + (sec === 2 ? 12 : 0), s, d * .9, .075);
      if (sec === 2) chip(c, out, m, s, d * .9, .06, 'triangle');
    });
    // arpeggio velocissimo (sedicesimi) nella sezione 4, e nella 1 a metà
    if (sec === 3 || (sec === 0 && i >= 8)) { const tn = chord.concat(chord[0] + 12, chord[1] + 12); for (let j = 0; j < 16; j++) chip(c, out, tn[[0, 1, 2, 3, 4, 3, 2, 1][j % 8]] + 24, t + j * B / 4, B / 4 * .7, .025); }
    if (sec === 3 && i === 15) for (let j = 0; j < 16; j++) snare(c, out, t + j * B / 4, (.03 + j * .007) * k);
    // fulmini: all'inizio di ogni sezione
    if (i === 0 || (sec0 === 5 && i === 15)) zap(c, out, t + (i ? 2 * B : 0), .5 * k);
    if (sec === 2 && i % 4 === 0 && i) crash(c, out, t, .06 * k);
  }

  // "Leggenda" (vinci sulla mappa originale contro 5 bot Difficili): lenta e solenne, come una storia antica.
  //   sezione 1: arpa e flauto, campane     → c'era una volta
  //   sezione 2: il tema al corno, coro piano e timpani
  //   sezione 3: tutto il coro in alto, ottoni, timpani che rullano, piatti → la leggenda
  //   sezione 4: coro e arpa da soli; l'ultimo accordo diventa maggiore (la luce)
  const GBPM = 72, GBEAT = 60 / GBPM, GBAR = 4 * GBEAT;
  const GPROG = ['Dm', 'F', 'C', 'Dm', 'Bb', 'F', 'C', 'A', 'Dm', 'Bb', 'F', 'C', 'Gm', 'A', 'Dm', 'D'];
  const GMEL = [
    [[62, 1], [65, 1], [69, 2]], [[72, 1.5], [70, .5], [69, 2]], [[67, 1], [69, 1], [72, 1], [76, 1]], [[74, 4]],
    [[74, 1], [77, 1], [74, 1], [70, 1]], [[72, 2], [69, 2]], [[67, 1.5], [69, .5], [72, 2]], [[69, 3], [null, 1]],
    [[74, 1], [77, 1], [81, 2]], [[82, 1.5], [81, .5], [77, 2]], [[79, 1], [77, 1], [76, 1], [72, 1]], [[76, 4]],
    [[74, 1], [79, 1], [82, 2]], [[81, 1.5], [79, .5], [76, 2]], [[77, 1], [76, 1], [74, 1], [73, 1]], [[74, 4]]
  ];
  function playLeggenda(c, out, bar, t, sec, quiet) {
    const i = bar % 16, chord = CH2[GPROG[i]], root = chord[0], B = GBEAT, k = quiet ? .6 : 1;
    pad(c, out, chord.map(m => m + 12), t, GBAR - .05);
    bass(c, out, root - 12, t, GBAR - .1);
    // arpa: terzine che salgono e scendono su due ottave
    const tn = [0, 1, 2, 3, 4, 5].map(j => chord[j % 3] + 12 * (1 + Math.floor(j / 3)));
    const order = [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3];
    if (sec !== 2 || i % 2 === 0) order.forEach((n, j) => pluck(c, out, tn[n], t + j * B / 3, .05 * (sec === 2 ? .8 : 1)));
    // il tema: flauto (1), corno (2), ottoni e coro in alto (3), frammenti (4)
    if (sec === 0) { if (i % 4 === 0) bell(c, out, chord[0] + 24, t); if (i >= 8) playMel(GMEL[i], t, B, (m, s, d) => flute(c, out, m, s, d * .95, .07)); }
    if (sec === 1) { playMel(GMEL[i], t, B, (m, s, d) => horn(c, out, m + 12, s, d * .95)); choir(c, out, chord, t, GBAR - .05, .028 * k); }
    if (sec === 2) {
      playMel(GMEL[i], t, B, (m, s, d) => { brass(c, out, m, s, d * .92, .045); brass(c, out, m - 12, s, d * .92, .04); flute(c, out, m + 12, s, d * .95, .05); });
      choir(c, out, chord.map(m => m + 12), t, GBAR - .05, .045 * k);
      if (i % 4 === 0) crash(c, out, t, .06 * k);
    }
    if (sec === 3) { choir(c, out, chord.map(m => m + (i === 15 ? 12 : 0)), t, GBAR - .05, .045 * k); if (i % 4 === 2) flute(c, out, GMEL[i][0][0], t + B, 2 * B, .05); if (i === 15) bell(c, out, 74 + 12, t); }
    // timpani: un colpo per battuta dalla sezione 2, rulli alla fine di ogni frase
    if (sec === 1 || sec === 2) { drum(c, out, t, 100, 50, .3 * k, 1.4); if (sec === 2) drum(c, out, t + 2 * B, 75, 40, .22 * k, 1.2); }
    if ((sec === 1 || sec === 2) && i % 4 === 3) for (let j = 0; j < 12; j++) drum(c, out, t + 2 * B + j * B / 6, 100, 60, (.06 + j * .015) * k, .25);
    if (sec === 0 && i === 15) cymbal(c, out, t, GBAR, .05 * k);
  }

  // "Spaziale" (tutti i trofei difficilissimi): sintetizzatori che galleggiano, arpeggio con l'eco,
  // una melodia che scivola come un theremin e i bip di una radio lontana.
  //   sezione 1: conto alla rovescia e partenza, poi tappeto e arpeggio   sezione 2: + la melodia e il basso profondo
  //   sezione 3: + batteria elettronica, melodia in alto, scintille           sezione 4: si galleggia: tappeto e bip
  const SBPM = 96, SBEAT = 60 / SBPM, SBAR = 4 * SBEAT;
  const SPROG = ['Dm9', 'Dm9', 'Bb7', 'Bb7', 'F7', 'F7', 'Cs', 'As', 'Dm9', 'Dm9', 'Gm9', 'Gm9', 'Bb7', 'Cs', 'As', 'A'];
  const SMEL = [
    [[69, 2], [72, 1], [74, 1]], [[76, 3], [74, 1]], [[74, 2], [77, 2]], [[76, 2], [72, 2]],
    [[72, 1], [74, 1], [76, 2]], [[79, 3], [76, 1]], [[74, 2], [72, 2]], [[73, 4]],
    [[81, 2], [79, 1], [77, 1]], [[76, 2], [74, 2]], [[74, 1], [77, 1], [82, 2]], [[81, 3], [79, 1]],
    [[77, 2], [74, 2]], [[76, 2], [79, 2]], [[76, 2], [73, 2]], [[69, 4]]
  ];
  const echoes = new WeakMap();
  function echo(c, out) {                         // eco: ritardo di tre sedicesimi che si ripete
    let e = echoes.get(out); if (e) return e;
    e = c.createGain(); const d = c.createDelay(2), fb = c.createGain(), f = c.createBiquadFilter();
    d.delayTime.value = SBEAT * .75; fb.gain.value = .45; f.type = 'lowpass'; f.frequency.value = 2500;
    e.connect(out); e.connect(d); d.connect(f); f.connect(fb); fb.connect(d); f.connect(out);
    echoes.set(out, e); return e;
  }
  function spacePad(c, out, notes, t, dur, vol) { // tappeto: il filtro si apre e si chiude piano
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1800, t + dur / 2); f.frequency.linearRampToValueAtTime(500, t + dur);
    const g = c.createGain(); env(c, g, t, .8, vol, Math.max(0, dur - .8), 1.2);
    f.connect(g); g.connect(out);
    notes.forEach(m => [-10, 0, 10].forEach(d => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + 1.3); }));
  }
  function theremin(c, out, m, prev, t, dur, vol) { // melodia che scivola dalla nota prima, vibrato largo
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(hz(prev || m), t); o.frequency.exponentialRampToValueAtTime(hz(m), t + Math.min(.18, dur / 2));
    const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.5; vg.gain.value = hz(m) * .012;
    v.connect(vg); vg.connect(o.frequency);
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = hz(m) * 2; o2.detune.value = 4;
    const g = c.createGain(); env(c, g, t, .12, vol, Math.max(0, dur - .3), .5);
    const g2 = c.createGain(); g2.gain.value = .25; o2.connect(g2); g2.connect(g);
    o.connect(g); g.connect(out); [o, v, o2].forEach(x => { x.start(t); x.stop(t + dur + .7); });
  }
  function bleep(c, out, f, t, vol) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = c.createGain(); env(c, g, t, .003, vol, .04, .05); o.connect(g); g.connect(out); o.start(t); o.stop(t + .12); }
  function liftoff(c, out, t, vol) {              // conto alla rovescia (3, 2, 1) e il razzo che parte
    [0, 1, 2].forEach(n => bleep(c, out, n < 2 ? 880 : 1760, t + n * SBEAT, vol * .5));
    const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(200, t + 3 * SBEAT); f.frequency.exponentialRampToValueAtTime(5000, t + 3 * SBEAT + 2.5);
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t + 3 * SBEAT); g.gain.exponentialRampToValueAtTime(vol * .4, t + 3 * SBEAT + .3); g.gain.exponentialRampToValueAtTime(.0001, t + 3 * SBEAT + 3.5);
    s.connect(f); f.connect(g); g.connect(out); s.start(t + 3 * SBEAT); s.stop(t + 3 * SBEAT + 3.6);
    drum(c, out, t + 3 * SBEAT, 60, 25, vol * .8, 2.5);
  }
  function playSpaziale(c, out, bar, t, sec, quiet) {
    const i = bar % 16, chord = CH2[SPROG[i]], root = chord[0], B = SBEAT, k = quiet ? .6 : 1, e = echo(c, out);
    spacePad(c, out, chord.map(m => m + 12), t, SBAR, .022);
    if (sec === 0 && i === 0) liftoff(c, out, t, .5 * k);
    // arpeggio a sedicesimi, con l'eco (non nelle prime due battute: c'è la partenza)
    const tn = chord.concat(chord.map(m => m + 12));
    if (!(sec === 0 && i < 2) && sec !== 3) for (let j = 0; j < 16; j += (sec === 0 && i < 8 ? 2 : 1)) pluck(c, e, tn[[0, 2, 4, 1, 3, 5, 7, 6][j % 8] % tn.length] + 24, t + j * B / 4, .04);
    // basso profondo
    if (sec === 1 || sec === 2) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz(root - 12); const g = c.createGain(); env(c, g, t, .05, .22, SBAR - .4, .3); o.connect(g); g.connect(out); o.start(t); o.stop(t + SBAR + .1); }
    if (sec === 1 || sec === 2) { let prev = i ? null : null, b = 0; const last = SMEL[(i + 15) % 16]; prev = last[last.length - 1][0];
      SMEL[i].forEach(([m, d]) => { if (m !== null) { theremin(c, sec === 2 ? e : out, m + (sec === 2 ? 12 : 0), prev && prev + (sec === 2 ? 12 : 0), t + b * B, d * B * .95, .055); prev = m; } b += d; }); }
    // batteria elettronica morbida
    if (sec === 2) { [0, 2].forEach(x => kick(c, out, t + x * B, .28 * k)); [1, 3].forEach(x => hat(c, out, t + x * B, .05 * k, .18)); for (let j = 0; j < 8; j++) hat(c, out, t + j * B / 2 + B / 4, .015 * k); }
    // scintille e i bip di una radio lontana
    if (sec === 2 && i % 2) [0, 1, 2, 3].forEach(n => bleep(c, e, hz(tn[n] + 36), t + 3 * B + n * B / 8, .025));
    if (sec === 3 || sec === 0) [[.5, 1], [1.25, 1.5], [2.75, .75]].forEach(([x, r], n) => { if ((i + n) % 3 === 0) bleep(c, e, 1200 * r + (i % 4) * 110, t + x * B, .025); });
    if (sec === 3) { if (i % 4 === 0) theremin(c, e, SMEL[i][0][0], null, t + B, 2.5 * B, .05); if (i === 15) cymbal(c, out, t, SBAR, .04 * k); }
  }
  // sigla: [suona una battuta, durata della battuta, battute in un giro]
  const THEMES = { classica: [playBar, BAR, LOOP], epica: [playEpic, EBAR, LOOP], lampo: [playLampo, LBAR, 96], leggenda: [playLeggenda, GBAR, LOOP], spaziale: [playSpaziale, SBAR, LOOP] };
  // quale sigla suona: la classica, o un'altra se è stata sbloccata e scelta nelle Impostazioni
  // (l'epica con la mappa originale; Lampo, Leggenda e Spaziale con i trofei segreti)
  const themeOk = t => t === 'classica' || (t === 'epica' ? !!(DM.Secrets && DM.Secrets.hasOrig()) : !!(THEMES[t] && DM.Trophies && DM.Trophies.rewardOk(t)));
  const current = () => themeOk(P.get('theme')) ? P.get('theme') : 'classica';

  // ---------- riproduzione nel sito ----------
  // Un solo contesto audio per musica ed effetti sonori (js/sfx.js); le impostazioni stanno in DM.Prefs.
  const P = DM.Prefs;
  let ctx = null, master = null, out = null, timer = 0, nextBar = 0, nextTime = 0, scene = 'menu';
  const level = () => P.get('music') ? P.get('volume') * (scene === 'game' ? .45 : 1) * .9 : 0;

  function context() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.0001; master.connect(ctx.destination);
    out = chain(ctx, master);
    nextBar = 0; nextTime = ctx.currentTime + .15;
    timer = setInterval(tick, 200);
    return ctx;
  }
  function tick() {
    if (!ctx || ctx.state !== 'running' || !P.get('music')) return;
    if (nextTime < ctx.currentTime - .05) nextTime = ctx.currentTime + .1;   // dopo una pausa non recupera le battute perse
    while (nextTime < ctx.currentTime + 1.2) {
      const th = THEMES[current()];
      th[0](ctx, out, nextBar % th[2], nextTime, Math.floor((nextBar % th[2]) / 16), scene === 'game');
      nextBar = (nextBar + 1) % th[2]; nextTime += th[1];
    }
  }
  const wanted = () => P.get('music') || P.get('sfx');
  function apply() {
    if (!ctx) return;   // partirà al prossimo tocco
    if (wanted() && ctx.state !== 'running' && !document.hidden) { ctx.resume(); nextTime = Math.max(nextTime, ctx.currentTime + .1); }
    master.gain.setTargetAtTime(Math.max(.0001, level()), ctx.currentTime, P.get('music') ? .3 : .15);
    if (P.get('music')) tick();
    if (!wanted()) setTimeout(() => { if (ctx && !wanted()) ctx.suspend(); }, 600);
  }

  DM.Music = {
    get settings() { return { music: P.get('music'), volume: P.get('volume') }; },
    get playing() { return !!ctx && ctx.state === 'running' && P.get('music'); },
    setEnabled(on) { P.set({ music: !!on }); if (on) context(); apply(); },
    setVolume(v) { P.set({ volume: Math.max(0, Math.min(1, +v)) }); apply(); },
    setScene(s) { scene = s; apply(); },
    // cambia sigla: si riparte dall'inizio (con una piccola pausa)
    setTheme(t) {
      P.set({ theme: THEMES[t] ? t : 'classica' });
      if (ctx) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(.0001, ctx.currentTime); nextBar = 0; nextTime = ctx.currentTime + 1.6; apply(); }
    },
    // contesto audio pronto (dopo il primo tocco), per gli effetti sonori
    get ctx() { return ctx && ctx.state === 'running' ? ctx : null; },
    lib: { env, noise, drum, reverb, hz },
    themes: Object.keys(THEMES), themeOk, get theme() { return current(); },
    apply,
    init() {
      // i browser fanno partire l'audio solo dopo un tocco della persona
      const first = () => { if (wanted()) { context(); apply(); } };
      document.addEventListener('pointerdown', first, true);
      document.addEventListener('keydown', first, true);
      // app in secondo piano: audio in pausa
      document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend(); else if (wanted()) { ctx.resume(); nextTime = Math.max(nextTime, ctx.currentTime + .1); }
      });
    },
    // "Registra" la sigla in un file (per i video): durata in secondi, colpi forti ai secondi indicati, sfumata finale.
    // order: sezione di ogni battuta (per il video si parte più in fretta con la melodia).
    async render(seconds, hits, order, epicTheme) {
      const rate = 48000, c = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
      const m = c.createGain(); m.gain.value = .9; m.connect(c.destination);
      const o = chain(c, m);
      const th = THEMES[epicTheme === true ? 'epica' : epicTheme || 'classica'];
      for (let b = 0, t = 0; t < seconds; b++, t += th[1]) { const r = order ? order(b) : Math.floor((b % th[2]) / 16); th[0](c, o, Array.isArray(r) ? r[1] : b, t, Array.isArray(r) ? r[0] : r, false); }
      (hits || []).forEach(t => boom(c, o, t, .9));
      m.gain.setValueAtTime(.9, Math.max(0, seconds - 3)); m.gain.linearRampToValueAtTime(0.0001, seconds - .05);
      return c.startRendering();
    },
    BAR, LOOP
  };
})(globalThis.DM = globalThis.DM || {});
