'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { voiceIntent, createVoiceResponder } = require('../src/voice-call');

function message(text) {
  return { guild: {}, channel: { type: 0, name: 'bot-commands' }, content: '<@123> ' + text };
}

const examples = {
  leave: [
    'keluar vc', 'tugas gw udah kelar, silahkan keluar vc', 'tugasnya selesai nih. cabut dari vc dong!',
    'makasih udah nemenin, sekarang keluar VC ya', 'aku udah selesai belajar, silakan leave voice channel',
    'udah beres nih, tolong keluar dari voice', 'oke Hengs, keluar vc dulu', 'meeting udah selesai jadi keluar vc aja',
    'keluar vc ya, makasih udah nemenin', 'gw mau tidur, kluar vc dong',
  ],
  join: [
    'join vc', 'udah rame nih, temenin gw di vc dong', 'gw lagi nugas, masuk ke voice gw yuk',
    'lagi sepi nih, gabung vc ya', 'tolong temenin aku di voice channel', 'aku mau belajar, join vc dulu dong',
    'Hengs, sini masuk vc', 'yuk gabung ke vc kita', 'gw sendirian nih. tolong masuk vc',
    'temenin gue di vc bentar, gw lagi belajar',
  ],
};
for (const [action, inputs] of Object.entries(examples)) {
  for (const input of inputs) test('voice ' + action + ' | ' + input, () => {
    assert.equal(voiceIntent(message(input), '123'), action);
  });
}
for (const input of [
  'jangan keluar vc dulu', 'tugas gw udah kelar, jangan keluar vc', 'kalau kelar keluar vc aja',
  'keluar vc?', 'siapa yang minta masuk vc', 'dia bilang keluar vc', 'tugas gw belum kelar, keluar vc',
  '“keluar vc”', 'contohnya, masuk vc', 'gw mau tidur, dia keluar vc', 'besok join vc', 'join vc nanti',
  'kasih tau cara keluar vc', 'join vc terus keluar vc', 'keluar vc, eh batal', 'join vc, tapi jangan sekarang',
  'gw udah keluar vc', 'tugas gw udah kelar, silahkan keluar vc kalau sepi', 'keluar vc @everyone',
  'masuk vc <@456>',
]) test('voice no action | ' + input, () => {
  assert.equal(voiceIntent(message(input), '123'), null);
});

test('replies to the bot are direct, not a subscription to future messages', async () => {
  const actions = [], replies = [];
  const respond = createVoiceResponder(async ({ action, member }) => {
    actions.push([member.id, action]);
    return 'Belum bisa masuk karena VC penuh.';
  });
  const turn = { ...message(''), content: 'lagi sepi nih, join vc ya', id: 'first',
    member: { id: 'a' }, reply: async body => replies.push(body) };
  assert.equal(await respond(turn, '123'), false);
  assert.equal(await respond({ ...turn, mentions: { repliedUser: { id: '456' } } }, '123'), false);
  const direct = { ...turn, mentions: { repliedUser: { id: '123' } } };
  await Promise.all([respond(direct, '123'), respond(direct, '123')]);
  assert.deepEqual(actions, [['a', 'join']]);
  assert.equal(replies.length, 1);
  assert.match(replies[0].content, /penuh/);
  assert.equal(replies[0].allowedMentions.repliedUser, false);
  assert.equal(await respond({ ...turn, id: 'second', member: { id: 'b' } }, '123'), false);
});

test('clarification instead of a wave cannot trigger an action, even with a busy conversation', async () => {
  const replies = [];
  const respond = createVoiceResponder(() => assert.fail('must not invoke voice'));
  for (const text of ['mau join vc atau keluar vc?', 'jangan keluar vc dulu', 'tadi dia bilang masuk vc']) {
    assert.equal(await respond({ ...message(text), reply: async body => replies.push(body.content) }, '123'), true);
  }
  assert.match(replies[0], /Mau aku/);
  assert.match(replies[1], /nggak mengubah/);
  assert.equal(replies.length, 3);
});

test('voice follow-up routes mentions and verified replies to consent without granting it', async () => {
  const guild = { id: 'home', members: { me: { voice: { channelId: 'vc' } } } };
  const m = { ...message(''), guild, guildId: guild.id, member: { voice: { channelId: 'vc' } }, author: { id: 'speaker' } };
  const starts = [], replies = [];
  const respond = createVoiceResponder(() => assert.fail('no move'), { start(i, handsFree) {
    starts.push([i.user.id, handsFree]);
    return 'panel';
  } });
  const reply = { ...m, content: 'gw mau ngobrol, coba stop mute', mentions: { repliedUser: { id: '123' } },
    id: 'one', reply: async body => replies.push(body.content) };
  await Promise.all([respond(reply, '123'), respond(reply, '123')]);
  assert.deepEqual(starts, [['speaker', true]]);
  assert.deepEqual(replies, ['panel']);
  const cached = { ...reply, id: 'two', mentions: {}, reference: { channelId: 'cmd', messageId: 'first' },
    channel: { ...reply.channel, id: 'cmd', messages: { cache: new Map([['first', { author: { id: '123' } }]]) } } };
  assert.equal(await respond(cached, '123'), true);
  assert.equal(await respond({ ...cached, id: 'three', reference: { channelId: 'cmd', messageId: 'fake' } }, '123'), false);
  for (const s of ['unmute dong', 'buka mic', 'stop mute', 'gw mau ngobrol', 'mau ngobrol di vc']) {
    assert.equal(voiceIntent({ ...m, content: '<@123> ' + s }, '123'), 'talk');
  }
  assert.equal(voiceIntent({ ...m, content: '<@123> sini join vc buat ngobrol' }, '123'), 'join-talk');
  for (const s of ['jangan unmute', 'dia bilang unmute', 'unmute orang lain', 'buka mic?', 'gw mau ngobrol soal kuliah', 'jangan disconnect', 'kalau sepi keluar dari voice lain']) {
    assert.equal(voiceIntent({ ...m, content: '<@123> ' + s }, '123'), null);
  }
  assert.equal(voiceIntent({ ...m, member: { voice: {} }, content: '<@123> gw mau ngobrol' }, '123'), null);
  for (const s of ['disconnect dong', 'keluar dari voice lain', 'keluar dari vc itu', 'keluar']) {
    assert.equal(voiceIntent({ ...m, content: '<@123> ' + s }, '123'), 'leave');
  }
});

test('separate phrasing, no punctuation and a real member in a different room', () => {
  assert.equal(voiceIntent(message('tugas aku sudah beres silakan keluar dari vc'), '123'), 'leave');
  assert.equal(voiceIntent(message('kelas selesai, jadi gabung ke voice aku ya'), '123'), 'join');
  assert.equal(voiceIntent({ ...message('masuk vc'), channel: { type: 2, id: 'other' },
    member: { voice: { channelId: 'mine' } } }, '123'), null);
});
