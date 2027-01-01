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

test('repair guidance and polish remove a forced laugh without touching code', () => {
  const messageText = 'kok ga nyambung sih';
  assert.equal(classify(messageText).tone, 'repair');
  assert.equal(polish('Wkwk, iya deh aku salah nangkep.', classify(messageText)), 'Iya deh aku salah nangkep.');
  assert.equal(polish('Wkwk, `code`', classify(messageText)), 'Wkwk, `code`');
});
