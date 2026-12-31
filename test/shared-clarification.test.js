'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { sharedClarification } = require('../src/chat-mode');
const { createVoiceResponder } = require('../src/voice-call');

const channel = { id: 'shared', type: 0, name: '🤖・bot-commands' };
const vc = { id: 'voice', type: 2, guildId: 'home', name: 'Hangout' };
const msg = (room = channel) => ({ channel: room, channelId: room.id, guildId: 'home', guild: { id: 'home' } });

// Exercise the real message listener with injected dependencies, never start a client.
function listener(deps = {}) {
  const source = fs.readFileSync(require.resolve('../src/index'), 'utf8');
  const start = source.indexOf('async function sharedReply(');
  const router = source.indexOf('async function homeRoute(');
  const end = source.indexOf('\n});', start);
  assert.ok(start > 0 && end > start);
  let receive;
  const bot = { id: '123', bot: true };
  const respondToVoice = createVoiceResponder(() => assert.fail('unexpected voice operation'), null, {
    home: 'home', complete: () => assert.fail('unexpected classifier'),
  });
  vm.runInNewContext(source.slice(router, source.indexOf('\n}', router) + 2) + '\n' + source.slice(start, end + 4), {
    ...deps,
    ...require('../src/chat-mode'), ...require('../src/prompt-assistant'), respondToVoice,
    client: { user: bot, on: (_, fn) => { receive = fn; } }, Events: { MessageCreate: 'message' },
    guildAccess: { classify: () => ({ kind: 'home' }) },
    moderationHub: { handleMessage: m => m.blocked }, messageAudit: { handleCommand() {}, observe() {} },
    chatTrends: { observe() {} }, handleStatusMessage: () => false,
    require(name) {
      if (name === './community-help') return require('../src/community-help');
      if (name === './ops/appreciation-chat') return { handle() {}, offer() {}, answersQuestion() { return false; } };
      assert.fail('unexpected dependency');
    },
  });
  let id = 0;
  return async (text, type = 'mention', room = vc, extra = {}) => {
    const out = [];
    const author = { id: 'member', bot: false };
    const m = { ...msg(room), id: String(++id), author, member: { id: author.id, user: author },
      channel: { ...room, guild: { channels: { cache: [{ type: 0, name: 'tanya-hengs' }] } },
        messages: { cache: new Map([['ref', { author: bot }]]) } },
      content: type === 'mention' ? '<@123> ' + text : text,
      reference: type === 'mention' ? null : { channelId: room.id, messageId: type === 'missing' ? 'missing' : 'ref' },
      mentions: { repliedUser: type === 'reply' ? bot : null, users: new Set(type === 'mention' ? [bot.id] : []), has: () => type === 'mention' },
      react: async emoji => out.push(emoji), reply: async body => out.push(structuredClone(body)), ...extra };
    await receive(m);
    return out;
  };
}

test('a confirmed shared chat follow-up skips only the feature classifier, never quota or moderation', async () => {
  const events = [];
  let available = true;
  const send = listener({
    HOME_CHAT_DAILY_LIMIT: 40,
    scrimResults: { coach: () => false },
    homeChatQuota: { allows: () => available, spend: () => events.push('quota') },
    classifyIntent: () => { events.push('classify'); return { intent: 'help' }; },
    agent: { buildConversationKey: () => 'key', continuesChat: (key, room, message) =>
      key === 'key' && room === 'tanya' && message === 'maksud gw yang kedua',
      chat: async () => { events.push('chat'); return 'revised'; } },
    startTypingIndicator: async () => () => {},
  });
  const room = { id: 'tanya', name: 'tanya-hengs', type: 0 };
  assert.equal((await send('maksud gw yang kedua', 'mention', room))[0].content, 'revised');
  assert.deepEqual(events, ['quota', 'chat']);
  await send('pertanyaan lain', 'mention', room);
  await send('maksud gw yang kedua', 'mention', room, { attachments: { size: 1 } });
  assert.deepEqual(events.slice(2), ['quota', 'classify', 'quota', 'classify']);
  available = false;
  assert.match((await send('maksud gw yang kedua', 'mention', room))[0].content, /habis/);
  assert.deepEqual(await send('maksud gw yang kedua', 'mention', room, { blocked: true }), []);
  assert.equal(events.length, 6);
});

test('message listener clarifies directed requests once, with and without reply notifications', async () => {
  const send = listener();
  for (const room of [vc, channel]) {
    for (const type of ['mention', 'reply', 'cached']) {
      const out = await send('halo, tlngin dong', type, room);
      assert.equal(out.length, 1);
      assert.match(out[0].content, /\?/);
      assert.deepEqual(out[0].allowedMentions, { parse: [], repliedUser: false });
    }
    assert.deepEqual(await send('halo', 'mention', room), ['👋']);
    assert.deepEqual(await send('tolong dong', 'missing', room), []);
    assert.deepEqual(await send('tolong dong', 'cached', room, { reference: { channelId: 'elsewhere', messageId: 'ref' } }), []);
    assert.deepEqual(await send('tolong dong', 'mention', room, { blocked: true }), []);
  }
  assert.deepEqual(await send('tolong dong', 'mention', { ...channel, name: 'ngobrol' }), ['👋']);
  assert.deepEqual(await send('tolong dong', 'mention', { ...channel, name: 'member-achievements' }), []);
  assert.match((await send('', 'mention', vc, { attachments: { size: 1 } }))[0].content, /lampiran/);
});

test('shared rooms distinguish low-information social turns from requests, even with greeting, slang or typos', () => {
  for (const place of [channel, vc]) {
    for (const text of ['', '👋', 'halo HENGS!!', 'Makasihhh yaa 🙏', 'terima kasih', 'halo bang', 'sip oke', 'wkwkwk',
      'iya', 'oke mantap', '👍🏽', '😅 <:wave:123>', 'good night', 'makasih banyak bro']) {
      assert.equal(sharedClarification(msg(place), text), null, text);
    }
    for (const text of ['?', 'halo?', 'oi bentar, bantuin dong', 'bang kok gini', 'eh salah maksud gua', 'mau tnaya',
      'tlng dong', '??', 'kok melambai terus', 'ini gimana yak', 'ga gitu', 'oke sekarang bantu ya', 'haloooo ada yang bisa bantu?']) {
      const reply = sharedClarification(msg(place), text);
      assert.match(reply, /\?/, text);
      assert.ok(reply.length < 300);
    }
  }
});

test('clarification uses existing guides, asks for missing input and never echoes request or privileged route details', () => {
  assert.match(sharedClarification(msg(), 'apa yang bisa lu lakuin?', { kind: 'help', content: 'private-admin' }), /Tanya|tanya/);
  assert.match(sharedClarification(msg(), 'mau kirim meme'), /\/kirim meme/);
  assert.match(sharedClarification(msg(), 'belajar algoritma gimana ya?'), /\/hengs ask/);
  assert.match(sharedClarification(msg(), 'bisa merapat ke voice besok?'), /VC/);
  assert.match(sharedClarification({ ...msg(), attachments: { size: 1 } }, ''), /lampiran/);
  assert.match(sharedClarification(msg(vc), 'bukan itu, yang tadi'), /tadi|maksud/);
  for (const kind of ['help', 'permission', 'unknown', 'chat', 'personal_action']) {
    const answer = sharedClarification(msg(), 'fixture-personal <@999> @everyone', { kind, content: 'private-admin' });
    assert.doesNotMatch(answer, /fixture-personal|999|@everyone|private-admin/);
  }
});

test('existing placement guards stay in force for unrelated channels, bot traffic and mixed pings', () => {
  for (const m of [msg({ ...channel, name: 'ngobrol' }), msg({ ...channel, name: 'bot-commands-archive' }),
    msg({ ...channel, name: 'member-achievements' }), msg({ ...vc, type: 13 }), msg({ ...vc, guildId: 'other' }),
    { ...msg(), author: { bot: true } }, { ...msg(), mentions: { everyone: true } }]) {
    assert.equal(sharedClarification(m, 'tolong dong'), null);
  }
});

test('an abstaining classifier leaves a useful response without executing or making a second model call', async () => {
  const user = { id: 'a', bot: false };
  const member = { id: user.id, user, voice: { channelId: vc.id, channel: { ...vc, permissionsFor: () => ({ has: () => true }) } } };
  const guild = { id: 'home', members: { me: { voice: { channelId: null } } },
    voiceStates: { cache: new Map([[user.id, { channelId: vc.id, id: user.id, member }]]) } };
  let calls = 0;
  const respond = createVoiceResponder(() => assert.fail('no action'), null, {
    home: guild.id, complete: async () => { calls++; return '{"intent":"none"}'; },
    quota: { allows: () => true, spend() {} },
  });
  const text = 'bisa merapat ke voice sebentar buat bahas strategi?';
  const m = { ...msg(vc), guild, author: user, member, id: 'one', content: '<@123> ' + text };
  assert.equal(await respond(m, '123'), false);
  assert.match(sharedClarification(m, text), /VC/);
  assert.equal(calls, 1);
});
