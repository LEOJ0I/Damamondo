// La chat online: il filtro dei messaggi scritti (parolacce, link, numeri di telefono).
const test = require('node:test'), assert = require('node:assert/strict');
const { DM } = require('./helpers');
require('../js/chat.js');

test('chat: il filtro toglie parolacce (anche camuffate), link, email e numeri di telefono', () => {
  const c = DM.chatClean;
  assert.equal(c('Ciao, bella mossa!'), 'Ciao, bella mossa!');
  assert.equal(c('sei uno STRONZO'), 'sei uno ★★★');
  assert.equal(c('c4zz0 che mossa'), '★★★ che mossa');
  assert.equal(c('caaaazzo'), '★★★');
  assert.equal(c('che merda'), 'che ★★★');
  assert.equal(c('c a z z o'), '★★★');
  assert.equal(c('vai su www.esempio.com'), 'vai su ★★★');
  assert.equal(c('https://x.it/a'), '★★★');
  assert.equal(c('scrivimi a nome@mail.it'), 'scrivimi a ★★★');
  assert.equal(c('chiamami 333 123 4567'), 'chiamami ★★★');
  // parole normali che contengono pezzi simili restano
  assert.equal(c('la scopa e il possesso del calcolo'), 'la scopa e il possesso del calcolo');
  assert.equal(c('ho 25 truppe e 1.000 soldi'), 'ho 25 truppe e 1.000 soldi');

  assert.doesNotMatch(c('<script>x</script>'), /[<>]/);
  assert.equal(c('   '), '');
  assert.equal(c('a'.repeat(300)).length, 120);
});

test('chat: gli insulti leggeri passano (si gioca tra amici)', () => {
  assert.equal(DM.chatClean('sei un cretino, idiota!'), 'sei un cretino, idiota!');
});

test('chat: «Nascondi le parolacce» si decide per sé (Impostazioni personali); link e telefoni sempre nascosti', () => {
  // chi manda il messaggio tiene le parolacce, ma non i link e i numeri di telefono
  assert.equal(DM.chatClean('che merda, www.esempio.com', true), 'che merda, ★★★');
  assert.equal(DM.chatClean('chiamami 333 123 4567 stronzo', true), 'chiamami ★★★ stronzo');
  const P = DM.Prefs, m = { s: 0, q: 0, x: 'che merda' };
  try {
    let swear;
    DM.Prefs = { get: k => k === 'swear' ? swear : undefined };
    swear = undefined; assert.equal(DM.chatShow(m), 'che ★★★', 'all’inizio è acceso');
    swear = true; assert.equal(DM.chatShow(m), 'che ★★★');
    swear = false; assert.equal(DM.chatShow(m), 'che merda', 'chi lo spegne le vede');
    assert.equal(DM.chatShow({ s: 0, q: 0, x: 'vai su www.esempio.com' }), 'vai su ★★★', 'anche così niente link');
    assert.equal(DM.chatShow({ s: -1, q: 1, x: 'Mario è entrato' }), 'Mario è entrato');
  } finally { DM.Prefs = P; }
});
