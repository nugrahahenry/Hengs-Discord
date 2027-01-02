'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { classify, buildGuidance, polish } = require('../src/adaptive-persona');

test('serious latest message wins over old casual slang', () => {
  const state = classify('gw takut kena tipu, ini serius wkwk', [{ role: 'user', text: 'sombong lu wkwk' }]);
  assert.equal(state.tone, 'serious');
  assert.match(buildGuidance(state), /Jangan bercanda/);
});
test('an explicit joke is distinct from laughter, a denial, a quote or a serious follow-up', () => {
  assert.equal(classify('wkwk, tadi cuma becanda kok').tone, 'banter');
  assert.equal(classify('gue canda doang').tone, 'banter');
  assert.equal(classify('tadi gw cuma becanda', [{ role: 'user', content: 'gw lagi panik' }]).tone, 'serious');
  for (const text of ['gue ga bercanda', 'bukan bercanda', 'serius, jangan bercanda', 'haha aku panik']) {
    assert.equal(classify(text).sober, true, text);
  }
  for (const text of ['wkwk', 'dia bilang “gw bercanda”', 'itu definisi bercanda apa?', 'dia cuma bercanda']) {
    assert.notEqual(classify(text).tone, 'banter', text);
  }
});

test('short follow-up inherits only a clear recent tone', () => {
  assert.equal(classify('terus gimana?', [{ role: 'user', text: 'gw lagi santai cuy' }]).style, 'casual');
  assert.equal(classify('terus gimana?', [{ role: 'user', text: 'saya khawatir soal penipuan' }]).tone, 'serious');
});

test('ironic praise needs a setback, a playful exaggeration needs a harmless target', () => {
  for (const [line, expected] of [
    ['Wah mantap banget, kita kalah lagi', 'irony'],
    ['lancar banget nih ping gue 900 ms', 'irony'],
    ['cepet banget, cuma nunggu dua jam', 'irony'],
    ['lose streak lima kali, bagus banget ya', 'irony'],
    ['aim gue lagi cuti kayaknya', 'absurd'],
    ['wifi gua lagi ngambek', 'absurd'],
  ]) {
    const cue = classify(line);
    assert.equal(cue.tone, 'banter', line);
    assert.equal(cue.subtext, expected, line);
    assert.match(buildGuidance(cue), /situasi/);
    assert.doesNotMatch(buildGuidance(cue), /900|cuti|wifi/);
  }
  const repair = classify('Pinter banget lu Hengs, gw nanya A lu jawab B');
  assert.equal(repair.tone, 'repair');
  assert.match(buildGuidance(repair), /betulkan/);
  assert.doesNotMatch(buildGuidance(repair), /celetukan/);
});

test('brief ironic follow-ups use only the immediately preceding unquoted speaker turn', () => {
  const say = content => ({ role: 'user', content });
  const lost = say('kita kalah lagi di ranked');
  const cue = h => classify('mantap banget ya', h);
  assert.equal(cue([lost, { role: 'assistant', content: 'ok' }]).subtext, 'irony');
  for (const h of [[], [{ ...lost, role: 'assistant' }], [lost, say('menang kali ini')],
    [say('dia bilang “kita kalah lagi”')], [say('panik banget kita kalah lagi')], [say('kalau kalah lagi gimana?')]]) {
    assert.notEqual(cue(h).tone, 'banter');
  }
  assert.notEqual(classify('mantap', [lost]).tone, 'banter');
  assert.notEqual(classify('btw, mantap banget ya', [lost]).tone, 'banter');
});

test('praise, success after a loss, quoted jokes and real requests do not invite a comeback', () => {
  for (const line of ['bagus banget, akhirnya menang setelah kalah berkali-kali', 'mantap banget ga lag lagi',
    'wah mantap banget ping cuma 12 ms', 'dia bilang “aim gue lagi cuti”', 'maksudnya aim gue lagi cuti apa?',
    'cepet banget, cuma nunggu dua detik',
    'contoh sindiran: bagus banget kita kalah lagi', 'kalau kita kalah lagi bilang mantap banget ya',
    'mantap banget kita kalah lagi, kasih saran dong', 'jangan bercanda, mantap kalah lagi',
    'gue panik, wifi gue ngambek', 'aim dia lagi cuti', 'wifi gue ngambek, cara benerinnya gimana',
    'mantap banget kita kalah lagi, gw kecewa banget', 'gak nyindir, bagus banget meski kalah lagi']) {
    const cue = classify(line);
    assert.notEqual(cue.tone, 'banter', line);
    assert.equal(cue.subtext, undefined, line);
  }
  assert.notEqual(classify('pinter banget, gue nanya arti ini lu jawab lengkap').tone, 'repair');
});

test('repair guidance and polish remove a forced laugh without touching code', () => {
  const messageText = 'kok ga nyambung sih';
  assert.equal(classify(messageText).tone, 'repair');
  assert.equal(polish('Wkwk, iya deh aku salah nangkep.', classify(messageText)), 'Iya deh aku salah nangkep.');
  assert.equal(polish('Wkwk, `code`', classify(messageText)), 'Wkwk, `code`');
});
