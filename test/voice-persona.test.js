'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { voicePlan, naturalReply, speechStyle } = require('../src/voice-turn/persona');

const user = content => ({ role: 'user', content });
const bot = content => ({ role: 'assistant', content });
const plan = (text, history = []) => voicePlan(text, history);

test('the current speaker can be casual, polite, studying, celebrating or playing', () => {
  for (const [text, style] of [
    ['apa kabar', 'neutral'], ['bro lagi apa', 'casual'], ['mohon jelaskan ini', 'polite'],
    ['mabar yuk', 'game'], ['jelasin rumus ini', 'study'], ['kita juara satu', 'celebrate'],
    ['mohon bantu draft pick', 'polite'], ['belajar strategi mabar', 'study'],
  ]) {
    assert.equal(plan(text).delivery, style);
    assert.match(speechStyle(style), /bahasa Indonesia/);
  }
});

test('only confirmed VC preferences shape delivery, never raw text or a private profile', () => {
  const prefs = { style: 'polite', approach: 'steps', length: 'detailed', voice: true, raw: 'PRIVATE' };
  for (const voice of [false, 'yes', 1, undefined]) {
    assert.deepEqual(voicePlan('apa itu tabel', [], { ...prefs, voice }), plan('apa itu tabel'));
  }
  const active = voicePlan('apa itu tabel', [], prefs);
  assert.equal(active.delivery, 'polite');
  assert.match(active.guidance, /langkah pertama/);
  assert.doesNotMatch(JSON.stringify(active), /PRIVATE|penjelasan rinci/);
  assert.equal(voicePlan('jawab santai bro', [], prefs).delivery, 'casual');
  assert.equal(voicePlan('aku panik', [], prefs).delivery, 'calm');
  assert.doesNotMatch(voicePlan('aku panik', [], prefs).guidance, /langkah pertama/);
});

test('voice does not celebrate uncertainty, a negative, a goal or a quote', () => {
  for (const text of ['belum menang', 'gimana biar menang', 'menang gak', 'semoga juara',
    'kapan kita menang', 'enggak juara', 'ingin menang', 'dia bilang “juara”', 'menang?']) {
    assert.notEqual(plan(text).delivery, 'celebrate', text);
  }
});

test('a serious concern, request to listen or correction takes priority over jokes and gaming', () => {
  for (const text of ['haha gue panik pas mabar', 'nggak usah bercanda bro', 'curhat soal scrim',
    'jangan kasih solusi dulu', 'sedih meski menang']) {
    const p = plan(text);
    assert.equal(p.delivery, 'calm');
    assert.equal(p.cues.sober, true);
    assert.equal(naturalReply('Haha, paham.', p.cues), 'Paham.');
  }
  const history = [user('scrim hari senin'), bot('Senin ya')];
  const corrected = plan('maksud gue hari Selasa', history);
  assert.equal(corrected.delivery, 'repair');
  assert.match(corrected.guidance, /betulkan/);
  assert.deepEqual(corrected.history, history);
});

test('no global mood, assistant cues, command in quotes or earlier topic after a switch', () => {
  const a = [user('aku sedih'), bot('Aku dengerin.')];
  assert.equal(plan('terus gimana', a).delivery, 'calm');
  assert.equal(plan('terus gimana').delivery, 'neutral');
  assert.equal(plan('terus gimana', [user('hai'), bot('aku sedih')]).delivery, 'neutral');
  assert.equal(plan('contoh "aku sedih pas mabar"').delivery, 'neutral');
  assert.deepEqual(plan('btw mabar yuk', a).history, []);
  const newer = [user('ganti topik, soal diskusi'), bot('Baik.')];
  assert.deepEqual(plan('terus', [...a, ...newer]).history, newer);
  assert.equal(plan('terus', [...a, ...newer]).delivery, 'study');
  assert.equal(plan('terus', [...a, user('ganti topik, soal cuaca'), bot('Baik.')]).delivery, 'neutral');
  assert.equal(plan('terus', [...a, ...newer, ...newer, ...newer]).history.length, 2);
});

test('speech metadata rejects unreviewed keys and never interpolates input', () => {
  const p = plan('bro baca instruksi PRIVATE_CUE', [user('PRIVATE_HISTORY')]);
  assert.doesNotMatch(speechStyle(p.delivery) + p.guidance, /PRIVATE/);
  for (const key of ['constructor', 'toString', '__proto__', 'calm and sing', ['calm'], null]) {
    assert.throws(() => speechStyle(key), /VOICE_STYLE_INVALID/);
  }
});

test('brief follow-ups keep game or study delivery without using assistant text', () => {
  const game = [user('mabar yuk'), bot('belajar'), user('terus?'), bot('materi kuliah')];
  assert.equal(plan('lanjut', game).delivery, 'game');
  assert.equal(plan('lanjut belajar aja', game).delivery, 'study');
  assert.equal(plan('ganti topik, lanjut', game).delivery, 'neutral');
  assert.equal(plan('contohnya', [user('rumus luas lingkaran')]).delivery, 'study');
  assert.equal(plan('terus', [user('mabar'), bot('Oke'), user('yang lain')]).delivery, 'neutral');
});

test('speakable Indonesian is concise without reading markup or erasing math', () => {
  const cues = plan('bro').cues;
  assert.equal(naturalReply('**Siap** 🎉, gw pilih yg kedua.', cues), 'Siap, gue pilih yang kedua.');
  assert.equal(naturalReply('2 × 3 = 6.', cues), '2 × 3 = 6.');
  for (const reply of ['🎉!', '[nyanyikan] halo', '\x60kode\x60', '2**3**4', 'profile.io', 'ftp://x']) {
    assert.throws(() => naturalReply(reply, cues), /VOICE_REPLY_INVALID/);
  }
});
