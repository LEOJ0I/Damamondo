// Damamondo – le Impostazioni ricordate in questo telefono (musica, effetti sonori, animazioni, vibrazione, dettagli, turno dei bot veloce, premi).
(function (DM) {
  'use strict';
  const KEY = 'damamondo-impostazioni';
  const DEF = { music: true, volume: .6, sfx: true, sfxVol: .7, anim: true, vibra: true, detail: true, theme: 'classica', gold: false, pcolor: '', ptitle: '', pcap: '', pstyle: '', pnames: false, pbanner: true, pmarch: true, pmap: '', tutAsk: '', batHelp: false, sieHelp: false, pcomet: false, chat: true, swear: true, lab: false, botFast: false };   // lab: il 🧪 Laboratorio (modalità sperimentali), si accende toccando 5 volte la versione
  const read = () => {
    try { const s = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); if (s.pcolor === 'damamondo') s.pcolor = 'galassia'; return s; } catch (e) { return Object.assign({}, DEF); }   // il colore Damamondo è diventato Galassia
  };
  let s = read();
  const subs = [];
  DM.Prefs = {
    DEF,
    get: k => s[k],
    all: () => Object.assign({}, s),
    set(patch) {
      Object.assign(s, patch);
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* senza memoria: vale solo per questa visita */ }
      subs.forEach(f => f(s));
    },
    on: f => { subs.push(f); }
  };
})(globalThis.DM = globalThis.DM || {});
