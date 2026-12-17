'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { classify, buildGuidance, polish } = require('../src/adaptive-persona');

test('serious latest message wins over old casual slang', () => {
  const state = classify('gw takut kena tipu, ini serius wkwk', [{ role: 'user', text: 'sombong lu wkwk' }]);
  assert.equal(state.tone, 'serious');
  assert.match(buildGuidance(state), /Jangan bercanda/);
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
