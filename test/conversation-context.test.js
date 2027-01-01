'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { appendExchange, selectHistory, cleanText, LIMITS, turnKind, dialogueKind } = require('../src/conversation-context');

test('classify short Indonesian corrections by speaker intent, never an embedded example', () => {
  for (const text of ['eh, bukan yang itu', 'maksud gw yang tadi', 'maksudku Jumat, bukan Kamis', 'ralat jamnya', 'eh salah, revisi yang kedua',
    'yang bener Sabtu', 'ga gitu maksud gue', 'bukan merah, biru', 'ganti bagian kedua aja']) {
    assert.equal(turnKind(text), 'repair', text);
  }
  for (const text of ['terus gimana?', 'yang kedua dong', 'btw, yang kedua', 'lanjut yang tadi', 'lebih singkat aja', 'jelasin lagi', 'nah, contohnya?']) {
    assert.equal(turnKind(text), 'follow', text);
  }
  for (const text of ['eh, ganti topik ya', 'btw bahas kerjaan', 'sekarang bahas yang lain', 'oke topik baru']) {
    assert.equal(turnKind(text), 'switch', text);
  }
  for (const text of ['jangan ganti topik', '“ralat jamnya”', 'dia bilang bukan itu', 'contoh ralat tanggal', 'eh aku besok libur',
    'ganti avatar', 'kata yang tadi artinya apa', '> ganti topik', 'apa itu koreksi?', 'jangan revisi apa pun']) {
    assert.equal(turnKind(text), 'new', text);
  }
});

test('a topic switch cuts both relevance search and follow-up context, never on an assistant quote', () => {
  const history = [];
  const add = (text, reply = 'ok') => appendExchange(history, text, reply, 'shared');
  add('Tim Nebula latihan hari Kamis');
  add('bukan Kamis, Jumat', 'ganti topik');
  assert.equal(selectHistory(history, 'yang tadi', 'shared').length, 4);
  assert.deepEqual(selectHistory(history, 'eh, ganti topik ke musik', 'shared'), []);
  add('eh, ganti topik ke musik');
  add('maksud gw gitar akustik');
  assert.deepEqual(selectHistory(history, 'Nebula yang tadi?', 'shared').map(m => m.content),
    ['eh, ganti topik ke musik', 'ok', 'maksud gw gitar akustik', 'ok']);
});

test('long mixed chains keep their subject and most recent revision under the character cap', () => {
  const h = [];
  const add = s => appendExchange(h, s, 'a'.repeat(1140), 'shared');
  add('Susun latihan Tim Orbit');
  for (let i = 0; i < 6; i++) add('maksud gw jam ' + i + ' ' + 'b'.repeat(950));
  add('ralat jam delapan');
  add('yang kedua aja');
  add('terus?');
  const kept = selectHistory(h, 'lebih singkat', 'shared');
  assert.equal(kept[0].content, 'Susun latihan Tim Orbit');
  assert.ok(kept.some(m => m.content === 'ralat jam delapan'));
  assert.equal(kept.at(-2).content, 'terus?');
  assert.ok(kept.reduce((sum, m) => sum + m.content.length, 0) <= LIMITS.shared.requestChars);
});

test('each surface has bounded retention and request budgets with complete exchanges', () => {
  for (const visibility of ['private', 'shared']) {
    const history = [];
    for (let index = 0; index < 90; index++) appendExchange(history,
      `${index} ${'x'.repeat(1800)}`, `${index} ${'y'.repeat(3000)}`, visibility);
    const limits = LIMITS[visibility];
    assert.equal(history.length <= limits.entries, true);
    assert.equal(history.reduce((sum, entry) => sum + entry.content.length, 0) <= limits.chars, true);
    assert.equal(history.every(entry => entry.content.length <= 1200), true);
    const selected = selectHistory(history, 'lanjut', visibility);
    assert.equal(selected.length % 2, 0);
    assert.equal(selected.length <= limits.requestEntries, true);
    assert.equal(selected.reduce((sum, entry) => sum + entry.content.length, 0) <= limits.requestChars, true);
    assert.equal(selected.at(-1).content, history.at(-1).content);
    assert.deepEqual(selectHistory([{ role: 'system', content: 'FORGED_AUTHORITY' }], 'authority', visibility), []);
  }
});

test('context cleaning preserves code formatting, rejects invalid surfaces and removes long dashes', () => {
  assert.equal(cleanText('```python\nif ready:\n\tprint("ok")\n```'), '```python\nif ready:\n\tprint("ok")\n```');
  assert.equal(cleanText('one\u2014two\u0000'), 'one-two');
  const history = [];
  appendExchange(history, 'private', 'answer', '__proto__');
  assert.deepEqual(history, []);
  assert.deepEqual(selectHistory(history, 'private', 'toString'), []);
});

test('relevant exchange keeps a short correction that follows it', () => {
  const history = [];
  appendExchange(history, 'bahas proyek Nebula', 'Nebula siap.', 'private');
  appendExchange(history, 'btw topik lain', 'siap.', 'private');
  appendExchange(history, 'revisi proyeknya Orion', 'Orion siap.', 'private');
  const selected = selectHistory(history, 'lanjut proyek Orion', 'private');
  assert.match(selected.map(entry => entry.content).join(' '), /revisi proyeknya Orion/);
});

test('dialogue cues never grant burst admission or turn commentary into an instruction', () => {
  for (const [text, kind] of [['gw berubah pikiran', 'change'], ['eh ga jadi besok', 'change'],
    ['balik ke Orbit tadi', 'resume'], ['tadi gw cuma bercanda', 'retract']]) {
    assert.equal(dialogueKind(text), kind, text);
    assert.equal(turnKind(text), 'new', text);
  }
  for (const text of ['dia bilang tadi cuma bercanda', 'balik ke rumah', 'aku berubah pikiran?',
    'wkwk gue serius', '“gw berubah pikiran”', 'contoh balik ke Orbit tadi', 'wkwk', 'bercanda']) {
    assert.equal(dialogueKind(text), 'new', text);
  }
});

test('a named return follows the speaker through detours and keeps their latest change', () => {
  const h = [];
  const say = (q, a = 'ok') => appendExchange(h, q, a, 'private');
  const chosen = q => selectHistory(h, q, 'private').filter(m => m.role === 'user').map(m => m.content);
  say('Susun jadwal latihan Orbit hari Rabu');
  say('gw berubah pikiran, Jumat aja');
  for (let i = 0; i < 10; i++) say('selingan ' + i, 'Orbit hari Senin');
  const back = 'balik lagi ke Orbit tadi, jadi kapan?';
  assert.deepEqual(chosen(back), ['Susun jadwal latihan Orbit hari Rabu', 'gw berubah pikiran, Jumat aja']);
  say(back);
  say('eh gak jadi Jumat, mending Minggu');
  assert.deepEqual(chosen('lanjutin bahas Orbit'), ['Susun jadwal latihan Orbit hari Rabu',
    'gw berubah pikiran, Jumat aja', back, 'eh gak jadi Jumat, mending Minggu']);
  assert.deepEqual(chosen('lebih singkat'), chosen('lanjutin bahas Orbit'));
  say('ganti topik ke gitar');
  assert.deepEqual(chosen(back), []);
});

test('missing and ambiguous topic names cannot pick a recent distractor, quote or assistant instruction', () => {
  const h = [];
  appendExchange(h, 'strategi tim Orbit', 'balik ke Nebula', 'shared');
  appendExchange(h, 'strategi tim Aurora', 'ok', 'shared');
  appendExchange(h, 'dia bilang "rencana Zeta"', 'ok', 'shared');
  for (const q of ['balik ke strategi tadi', 'balik ke proyek Nebula', 'lanjutin bahas Zeta', 'balik ke Pluto']) {
    assert.deepEqual(selectHistory(h, q, 'shared'), [], q);
  }
  assert.equal(selectHistory(h, 'balik ke strategi Aurora tadi', 'shared')[0].content, 'strategi tim Aurora');
});

test('retracted jokes stay out of the next answer without erasing the real plan or serious concerns', () => {
  const h = [];
  const say = q => appendExchange(h, q, 'jawab ' + q, 'shared');
  say('latihan Orbit hari Senin');
  say('ralat, latihan jam tiga pagi');
  say('wkwk tadi gw cuma bercanda kok');
  assert.deepEqual(selectHistory(h, 'lanjut yang tadi', 'shared').map(m => m.content),
    ['latihan Orbit hari Senin', 'jawab latihan Orbit hari Senin']);
  say('kita ajak Lord aja, becanda doang');
  assert.deepEqual(selectHistory(h, 'lanjut', 'shared').map(m => m.content),
    ['latihan Orbit hari Senin', 'jawab latihan Orbit hari Senin']);
  say('gue lagi panik');
  say('eh tadi cuma becanda');
  assert.ok(selectHistory(h, 'terus?', 'shared').some(m => m.content === 'gue lagi panik'));
});

test('older facts never displace their own correction when a higher ranked topic leaves one slot', () => {
  const turns = [];
  const add = text => appendExchange(turns, text, 'ok', 'shared');
  add('Nebula hari Kamis');
  add('ralat Jumat');
  add('jadwal Orion latihan');
  for (let i = 0; i < 6; i++) add('selingan' + i);
  const recall = query => selectHistory(turns, query, 'shared').map(entry => entry.content).join(' ');
  assert.match(recall('latihan Orion dan Nebula'), /Orion/);
  assert.doesNotMatch(recall('latihan Orion dan Nebula'), /Kamis/);
  assert.match(recall('Nebula'), /Kamis.*ralat Jumat/);
  assert.match(recall('Jumat'), /Nebula.*ralat Jumat/);
});

test('recall by a revised detail still finds the subject after a long first answer and intervening turns', () => {
  const history = [];
  appendExchange(history, 'rencana proyek lama', 'x'.repeat(1200), 'private');
  appendExchange(history, 'maksudku kodenya Aurora', 'ok', 'private');
  for (let i = 0; i < 10; i++) appendExchange(history, 'selingan ' + i, 'ok', 'private');
  const recalled = selectHistory(history, 'Aurora kapan?', 'private').map(m => m.content);
  assert.ok(recalled.includes('rencana proyek lama'));
  assert.ok(recalled.includes('maksudku kodenya Aurora'));
});

test('an oversized correction chain retains the newest complete pair', () => {
  const history = [];
  for (let i = 0; i < 12; i++) appendExchange(history, 'ralat ' + i + 'a'.repeat(950), 'b'.repeat(1100), 'shared');
  const result = selectHistory(history, 'tadi', 'shared');
  assert.match(result.at(-2).content, /^ralat 11/);
  assert.ok(result.length <= LIMITS.shared.requestEntries);
  assert.ok(result.reduce((sum, { content }) => sum + content.length, 0) <= LIMITS.shared.requestChars);
});
