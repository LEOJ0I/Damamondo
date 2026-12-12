// La 📬 Posta: lettere da leggere, chi arriva adesso e chi giocava già, l'avviso a comparsa una volta sola, il Laboratorio.
const test = require('node:test'), assert = require('node:assert/strict');
const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; },
  key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; } };
const DM = globalThis.DM = globalThis.DM || {};
let labOn = false;
DM.Prefs = { get: k => (k === 'lab' ? labOn : undefined) };
require('../js/mail.js');
const REAL = DM.MAIL.slice(), BASE = REAL.filter(m => m.id === 'privacy' || m.id === 'benvenuto');
const reset = (extra, keys) => { for (const k in mem) delete mem[k]; Object.assign(mem, keys || {}); DM.MAIL.length = 0; DM.MAIL.push(...BASE, ...(extra || [])); labOn = false; };
const NEWS = [
  { id: 'a', date: '2026-11-01', icon: '⏳', title: 'A', body: '', big: true },
  { id: 'b', date: '2026-11-20', icon: '🌐', title: 'B', body: '', big: true },
  { id: 'c', date: '2026-11-25', icon: '💬', title: 'C', body: '' },
  { id: 'l', date: '2026-12-01', icon: '🧪', title: 'L', body: '', big: true, lab: true }];

test('Posta: Privacy sempre in cima, con l’email; Benvenuto e Privacy da leggere', () => {
  reset();
  assert.equal(DM.Mail.list()[0].id, 'privacy');
  assert.match(DM.Mail.list()[0].body, /damamondo\.2@gmail\.com/);
  assert.match(DM.Mail.list()[0].body, /idee e concept/);
  assert.equal(DM.Mail.unread(), 2);
  DM.Mail.markRead('privacy');
  assert.equal(DM.Mail.unread(), 1);
  assert.deepEqual(JSON.parse(mem[DM.Mail.KEY]).read, ['privacy']);   // resta nel telefono
  DM.MAIL.forEach(m => assert.doesNotMatch(m.title + m.body, /teletrasport/i));
});

test('Posta: chi arriva adesso non trova le novità vecchie, chi giocava già sì (con un avviso solo, la più nuova)', () => {
  reset(NEWS);
  assert.deepEqual(DM.Mail.list().map(m => m.id), ['privacy', 'benvenuto', 'c', 'b', 'a']);   // il Laboratorio è spento
  assert.equal(DM.Mail.unread(), 2);
  assert.equal(DM.Mail.nextPop(), null);
  reset(NEWS, { 'damamondo-impostazioni': '{}' });   // giocava già
  assert.equal(DM.Mail.unread(), 5);
  assert.equal(DM.Mail.nextPop().id, 'b');
  assert.equal(DM.Mail.nextPop(), null);   // una volta sola, e non anche la A
  assert.equal(DM.Mail.unread(), 5);   // "Leggi dopo": restano da leggere
});

test('Posta: le lettere del Laboratorio si vedono solo col Laboratorio acceso', () => {
  reset(NEWS, { 'damamondo-partite': '[]' });
  assert.ok(!DM.Mail.list().some(m => m.id === 'l'));
  labOn = true;
  assert.deepEqual(DM.Mail.list().map(m => m.id), ['privacy', 'benvenuto', 'l', 'c', 'b', 'a']);
  assert.equal(DM.Mail.unread(), 6);
  assert.equal(DM.Mail.nextPop().id, 'l');
});

test('Posta: le lettere vere: chi arriva adesso ne ha 2, chi giocava già tutte, con l’avviso della novità grande più nuova', () => {
  const fs = require('fs'), path = require('path');
  const restore = () => { DM.MAIL.length = 0; DM.MAIL.push(...REAL); };
  for (const k in mem) delete mem[k]; restore(); labOn = false;
  assert.equal(DM.Mail.unread(), 2);
  assert.equal(DM.Mail.nextPop(), null);
  for (const k in mem) delete mem[k]; mem['damamondo-partite'] = '[]';
  assert.deepEqual(DM.Mail.list().map(m => m.id), ['privacy', 'storia2', 'benvenuto', 'epoche2', 'comandi', 'regole', 'tempo', 'online', 'zombie']);
  assert.equal(DM.Mail.unread(), 9);
  assert.equal(DM.Mail.nextPop().id, 'storia2');
  for (const k in mem) delete mem[k]; mem['damamondo-partite'] = '[]'; labOn = true;
  assert.equal(DM.Mail.unread(), 9);   // per ora nessuna lettera del Laboratorio
  assert.equal(DM.Mail.nextPop().id, 'storia2');
  REAL.forEach(m => {
    if (m.img) assert.ok(fs.existsSync(path.join(__dirname, '..', m.img)), m.img);
    assert.doesNotMatch(m.title + m.body, /teletrasport/i);
    assert.match(m.date, /^\d{4}-\d{2}-\d{2}$/);
  });
  assert.equal(new Set(REAL.map(m => m.id)).size, REAL.length, 'id tutti diversi');
  labOn = false;
});
