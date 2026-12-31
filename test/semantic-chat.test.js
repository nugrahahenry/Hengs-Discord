'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createVoiceResponder } = require('../src/voice-call');
const chat = require('../src/ops/appreciation-chat');
const pending = require('../src/ops/appreciation-pending');
const { resolvePrompt } = require('../src/prompt-assistant');
const { chatPlacement } = require('../src/chat-mode');

const bot = '100';
const guildId = '123456789012345678';
const author = { id: '223456789012345678' };
function fixture(t) {
  const { DISCORD_GUILD_ID, OWNER_ID } = process.env;
  process.env.DISCORD_GUILD_ID = guildId;
  process.env.OWNER_ID = author.id;
  t.after(() => {
    pending.clear(guildId, author.id);
    for (const [key, value] of Object.entries({ DISCORD_GUILD_ID, OWNER_ID })) {
      if (value) process.env[key] = value;
      else delete process.env[key];
    }
  });
  const replies = [], actions = [];
  const me = { voice: { channelId: null } };
  const own = { type: 2, id: 'vc', name: 'Ngobrol', guildId, permissionsFor: () => ({ has: () => true }) };
  const guild = { id: guildId, members: { me }, voiceStates: { cache: new Map() }, channels: { cache: [{ type: 0, name: 'tanya-hengs' }] } };
  const channel = { type: 0, name: 'bot-commands', guild };
  assert.equal(chatPlacement(channel), 'wave');
  const respond = createVoiceResponder(async ({ action }) => { actions.push(action); return 'done'; });
  function message(id, text, ref) {
    return { id, guild, guildId, channelId: 'shared', author, channel,
      member: { id: author.id, voice: { channel: own, channelId: own.id } },
      content: ref ? text : '<@100> ' + text,
      reference: ref && { messageId: ref },
      mentions: ref ? { repliedUser: { id: bot } } : { users: new Set([bot]) },
      reply: async body => ({ id: 'answer' + replies.push(body) }),
    };
  }
  return { message, me, own, replies, actions, respond, scope: { guildId, channelId: 'shared', requesterId: author.id } };
}

test('an indirect VC suggestion cannot call voice, a fresh addressed instruction can', async t => {
  const { message, me, replies, actions, respond } = fixture(t);
  const join = message('v1', 'sini merapat ke voice bareng kita');
  await Promise.all([respond(join, bot), respond(join, bot)]);
  assert.equal(replies.length, 1);
  assert.match(replies[0].content, /join vc/);
  assert.equal(replies[0].allowedMentions.repliedUser, false);
  assert.deepEqual(actions, []);
  assert.equal(await respond(message('v2', 'iya', 'answer1'), bot), false);
  await respond(message('v3', 'join vc', 'answer1'), bot);
  me.voice.channelId = 'vc';
  await respond(message('v4', 'makasih, waktunya pamit dari voice'), bot);
  assert.match(replies.at(-1).content, /keluar vc/);
  assert.deepEqual(actions, ['join']);
  await respond(message('v5', 'tugas gw udah kelar, silahkan keluar vc'), bot);
  assert.deepEqual(actions, ['join', 'leave']);
});

test('an indirect request cannot leak across servers, channels or VC access', async t => {
  const { message, me, own, replies, actions, respond } = fixture(t);
  const join = 'sini merapat ke voice bareng kita';
  for (const [i, patch] of [{ guildId: 'other' }, { channel: { name: 'umum', type: 0 } },
    { channel: { name: 'bot-settings', type: 0 } }, { content: join }, { author: { bot: true } },
    { mentions: { everyone: true } }, { content: '<@100> jangan ' + join }].entries()) {
    assert.equal(await respond({ ...message('negative' + i, join), ...patch }, bot), false);
  }
  me.voice.channelId = 'other';
  assert.equal(await respond(message('elsewhere', join), bot), false);
  me.voice.channelId = 'vc';
  assert.equal(await respond(message('story', 'aku izin pamit dari vc'), bot), false);
  me.voice.channelId = null;
  own.permissionsFor = () => ({ has: () => false });
  assert.equal(await respond(message('denied', join), bot), false);
  assert.deepEqual(replies, []);
  assert.deepEqual(actions, []);
});

test('editor in shared bot-commands can start an empty card and redirect one reply without losing data', async t => {
  const { message, scope, replies } = fixture(t);
  const text = 'bantu abadikan kemenangan squad kita';
  const first = message('a1', text);
  const route = resolvePrompt({ prompt: text, scopeKind: 'home', actor: first, guild: first.guild });
  assert.equal(route.handled, false);
  assert.equal(route.kind, 'chat');
  const now = Date.now();
  assert.equal(await chat.offer(first, bot, now), true);
  assert.equal(await chat.offer(first, bot, now), true);
  assert.equal(replies.length, 1);
  assert.match(replies[0].content, /Siapa yang mau/);
  assert.deepEqual(pending.current(scope, now).data, {});
  assert.equal(await chat.handle(message('a2', 'Hengs Family', 'answer1'), bot), true);
  assert.equal(await chat.handle(message('a3', 'revisi daftar pemain', 'answer2'), bot), true);
  assert.match(replies[2].content, /Siapa aja pemainnya/);
  assert.equal(await chat.handle(message('a4', 'Nama lama', 'answer2'), bot), false);
  assert.equal(await chat.handle(message('a5', 'A, B', 'answer3'), bot), true);
  const current = pending.current(scope);
  assert.deepEqual(current.data, { recipient: 'Hengs Family', players: 'A; B' });
  assert.equal(current.expires, now + pending.TTL);
  assert.equal(await chat.offer(message('a6', text), bot), false);
  assert.equal(pending.current(scope).key, current.key);
  assert.equal(replies.length, 4);
  assert.equal(await chat.handle(message('a7', 'ralat nama tim', 'answer4'), bot), true);
  assert.match(replies.at(-1).content, /Siapa yang mau/);
  assert.equal(await chat.handle(message('a8', 'ralat nama tim jadi Orion', 'answer5'), bot), true);
  assert.deepEqual(pending.current(scope).data, { recipient: 'Orion', players: 'A; B' });
  assert.equal(pending.current(scope).expires, now + pending.TTL);
});

test('only addressed home editor requests can open a semantic card question', async t => {
  const { message, replies, scope } = fixture(t);
  for (const [i, patch] of [{ mentions: {} }, { author: { id: 'other' } }, { guildId: 'other' },
    { channel: { name: 'hall-of-fame' } }, { channel: { name: 'general' } }, { content: '<@100> jangan buat poster juara' },
    { content: '<@100> contoh buat poster juara' }, { content: '<@100> buat poster juara <@200>' },
    { content: '<@100> tolong publish poster juara' }].entries()) {
    assert.equal(await chat.offer({ ...message('deny-' + i, 'buat poster juara buat tim gw'), ...patch }, bot), false);
  }
  assert.equal(pending.current(scope), undefined);
  assert.deepEqual(replies, []);
});
