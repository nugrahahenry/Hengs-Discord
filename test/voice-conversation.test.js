'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createConversation, HOLD_MS } = require('../src/voice-turn/conversation');

function conversation() {
  let time = 100;
  const flow = createConversation({ speaker: 'a', now: () => time });
  return { say: text => flow.decide('a', text), flow, tick(ms) { time += ms; } };
}

test('an actual question, correction, greeting or quoted example gets a reply even when it sounds like a pause', () => {
  const { say } = conversation();
  for (const text of ['Hengs', 'iya?', 'terus?', 'Tunggu apa lagi?', 'Oke, tapi kenapa?',
    'Hmm, jelasin lagi dong', 'Gue mau nanya, gimana cara belajarnya', 'Aku capek banget',
    'Jangan cuma dengerin aja, gue butuh saran', 'Maksud gue yang tadi', 'iya deh '.repeat(65) + 'tapi kenapa?',
    'Apa arti “dengerin dulu”?', '"jangan jawab dulu" itu maksudnya apa?', 'Dia minta gue dengerin dulu.']) {
    assert.equal(say(text).question, text, text);
  }
});

test('standalone acknowledgements and explicit no-reply do not enter the next question', () => {
  const { say } = conversation();
  for (const text of ['hmm...', 'Oke, makasih!', 'Iya.', 'oh gitu', 'sip', 'enggak usah dijawab', 'jangan balas']) {
    assert.equal(say(text).status, 'acknowledged', text);
  }
  assert.equal(say('Gue mau nanya kalau...').status, 'waitingMore');
  assert.equal(say('gak perlu dijawab').status, 'acknowledged');
  assert.equal(say('jadi kapan?').question, 'jadi kapan?');
});

test('unfinished thought, pause and filler join once without turning a pause into a command', () => {
  const { say } = conversation();
  const first = 'Gue bingung karena';
  for (const text of [first, 'bentar, gue belum selesai ngomong', 'Bentar ya, gue mikir dulu', 'Hengs tunggu dulu ya', 'hmm', 'besok ujian tapi']) {
    assert.deepEqual(say(text), { status: 'waitingMore' }, text);
  }
  const result = say('catatan gue hilang, gimana?');
  assert.equal(result.question, first + ' besok ujian tapi catatan gue hilang, gimana?');
  assert.equal(result.historyText, result.question);
  assert.equal(say('terus?').question, 'terus?');
});

test('listening requires a direct invitation, never a quote, a negated request or a rhetorical question', () => {
  for (const request of ['Dengerin dulu', 'Hengs, cukup dengerin', 'tolong jangan dijawab dulu ya',
    'gue cuma mau curhat aja', 'aku mau cerita dulu', 'dengarkan saya dulu', 'gue mau cerita, dengerin dulu', 'gw cuma mau didengerin']) {
    const { say } = conversation();
    for (const text of [request, 'Kenapa sih ini terjadi?', 'Aku belum minta saran', 'Dia bilang "sekarang jawab".']) {
      assert.deepEqual(say(text), { status: 'quiet' }, text);
    }
    const response = say('Hengs, sekarang boleh jawab.');
    assert.match(response.question, /Kenapa sih/);
    assert.ok(!response.question.includes(request));
    assert.equal(response.historyText, 'Hengs, sekarang boleh jawab.');
    assert.equal(say('siapa?').question, 'siapa?');
  }
});

test('only the invited speaker can release the short story and only in this session', () => {
  for (const invite of ['sekarang jawab', 'apa pendapat lu?', 'menurut kamu gimana?', 'kasih saran dong']) {
    const { say, flow } = conversation();
    assert.equal(say('Dengerin dulu ya, latihan gue batal.').status, 'quiet');
    assert.throws(() => flow.decide('b', invite), /FLOW_INVALID/);
    assert.equal(conversation().say(invite).question, invite);
    assert.equal(say(invite).question, 'latihan gue batal. ' + invite);
  }
});

test('changing a pending thought drops only unfinished words and never releases listening mode', () => {
  const { say } = conversation();
  assert.equal(say('Tadinya gue mau ngajak tapi').status, 'waitingMore');
  const change = 'eh gw berubah pikiran, bahas latihan aja';
  assert.equal(say(change).question, change);
  say('gue nanya karena');
  assert.equal(say('tadi gw cuma bercanda').status, 'acknowledged');
  assert.equal(say('lanjut soal Orbit tadi').question, 'lanjut soal Orbit tadi');
  say('dengerin dulu');
  assert.equal(say('soalnya gue kepikiran').status, 'quiet');
  assert.equal(say('gw berubah pikiran, soal ujian aja').status, 'quiet');
  const result = say('sekarang jawab');
  assert.doesNotMatch(result.question, /kepikiran/);
  assert.match(result.question, /ujian/);
  assert.equal(result.historyText, 'sekarang jawab');
});

test('expiry, reversed clock, explicit topic switch and cancellation discard fragments', () => {
  for (const end of ['ttl', 'clock', 'topic', 'cancel']) {
    const { say, tick, flow } = conversation();
    say('soalnya kemarin gue mau bilang');
    if (end === 'ttl') { tick(HOLD_MS - 1); say('dan'); tick(1); }
    if (end === 'clock') tick(-1);
    if (end === 'cancel') flow.clear();
    const next = end === 'topic' ? 'Btw, hari apa?' : 'hari apa?';
    assert.equal(say(next).question, next);
  }
});

test('real timer expiry drops content while keeping the request for silence', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { say } = conversation();
  say('Dengerin aja, ini rahasia.');
  t.mock.timers.tick(HOLD_MS);
  assert.equal(say('Susah juga ya?').status, 'quiet');
  assert.equal(say('Sekarang jawab').question, 'Susah juga ya? Sekarang jawab');
});

test('a bare invitation cannot cause a guess about an expired story, a new question still works', () => {
  const { say, tick } = conversation();
  say('dengerin dulu');
  say('cerita lama');
  tick(HOLD_MS);
  assert.deepEqual(say('menurut lu gimana?'), { status: 'repeat' });
  assert.equal(say('Kenapa?').question, 'Kenapa?');
  say('dengerin dulu');
  assert.equal(say('Sekarang jawab pertanyaan baru ini').question, 'Sekarang jawab pertanyaan baru ini');
});

test('an oversize combined question is never truncated into a different prompt or replayed', () => {
  const { say } = conversation();
  say('a'.repeat(590) + ' karena');
  assert.throws(() => say('ini panjang'), /FLOW_TOO_LONG/);
  assert.equal(say('lagi').question, 'lagi');
});
