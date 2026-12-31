'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { voiceIntent, createVoiceCalls } = require('../src/voice-call');

test('direct voice mentions accept everyday Indonesian without treating normal chat as a call', () => {
  const parse = (content, opts = {}) => voiceIntent({ guild: {}, channel: { type: 0, name: '🤖・bot-commands' },
    content, ...opts }, '123');
  assert.equal(parse('<@123> join vc'), 'join');
  assert.equal(parse('<@!123> masuk ke voice gw dong!'), 'join');
  assert.equal(parse('<@123> keluar vc'), 'leave');
  assert.equal(parse('<@123> temenin vc', { channel: { type: 2, id: 'v' }, member: { voice: { channelId: 'v' } } }), 'join');
  for (const text of ['join vc', '<@123> jangan join vc', '<@123> join vc?', '<@321> join vc']) assert.equal(parse(text), null);
  assert.equal(parse('<@123> join vc', { channel: { name: 'ngobrol', type: 0 } }), null);
  assert.equal(parse('<@123> join vc', { mentions: { everyone: true } }), null);
});

function rig() {
  let current;
  const store = { getVoiceChannel() { return this.id; }, clearVoiceChannel() { this.id = null; } };
  const voice = {
    VoiceConnectionStatus: { Ready: 'ready', Disconnected: 'disconnected', Destroyed: 'destroyed' },
    getVoiceConnection: () => current,
    entersState: async c => { c.state.status = 'ready'; },
    joinVoiceChannel(opts) {
      current = Object.assign(new EventEmitter(), { joinConfig: opts, state: { status: 'connecting' },
        destroy() { this.state.status = 'destroyed'; current = null; } });
      return current;
    },
  };
  const channel = { id: 'a', type: 2, name: 'Ngobrol', guildId: 'home', permissionsFor: () => ({ has: () => true }) };
  const member = { id: 'speaker', user: { id: 'speaker', bot: false }, voice: { channelId: 'a', channel }, permissions: { has: () => false } };
  const guild = { id: 'home', members: { me: { id: 'bot', voice: {} } }, voiceStates: { cache: new Map() } };
  guild.voiceStates.cache.set(member.id, { id: member.id, member, channelId: 'a' });
  function add(id, bot) {
    guild.voiceStates.cache.set(id, { id, channelId: 'a',
      member: { id, displayName: 'Jockie Music', user: { id, bot }, voice: { channelId: 'a' } } });
  }
  const call = createVoiceCalls(voice, store);
  return { invoke: (props = {}) => call({ member, guild, action: 'join', ...props }), voice, store, channel, member, add, guild, call };
}

test('join and explicit target count real humans and allow five plus music bots', async () => {
  for (const mode of ['normal', 'target']) {
    const r = rig();
    r.add('music', true);
    r.add('other', false);
    for (let n = 0; n < 4; n++) r.add('guest' + n, false);
    const props = mode === 'normal' ? {} : { target: r.channel };
    assert.match(await r.invoke(props), /5 orang/);
    assert.equal(r.voice.getVoiceConnection(), undefined);
    r.add('other', true);
    assert.match(await r.invoke(props), /masuk/);
  }
  const unknown = rig();
  unknown.add('uncached');
  assert.match(await unknown.invoke(), /memastikan/);
  assert.equal(unknown.voice.getVoiceConnection(), undefined);
});

test('sixth human while connecting closes the new connection before saving', async () => {
  const r = rig();
  for (let n = 0; n < 4; n++) r.add('guest' + n, false);
  r.voice.entersState = async () => r.add('sixth', false);
  assert.match(await r.invoke(), /5 orang/);
  assert.equal(r.voice.getVoiceConnection(), null);
  assert.equal(r.store.id, undefined);
});

test('join is silent, idempotent and cannot be hijacked or ended from another VC', async () => {
  const { invoke, voice, store, member, channel } = rig();
  const joined = await invoke();
  assert.match(joined, /\/voice ngobrol/);
  assert.match(joined, /Setuju Hands-Free/);
  assert.doesNotMatch(joined, /balas pesan ini/);
  const already = voice.getVoiceConnection();
  assert.equal(already.joinConfig.selfMute, true);
  assert.equal(already.joinConfig.selfDeaf, true);
  assert.equal(store.id, undefined);
  await invoke();
  const other = { ...member, voice: { channel: { ...channel, id: 'b' }, channelId: 'b' } };
  await invoke({ member: other });
  await invoke({ member: other, action: 'leave' });
  assert.equal(voice.getVoiceConnection(), already);
  await invoke({ action: 'leave' });
  assert.equal(voice.getVoiceConnection(), null);
  assert.equal(store.id, undefined);
});

test('guild owner and admin can leave remotely, including stale presence without a local connection', async () => {
  for (const owner of [true, false]) {
    const r = rig();
    const member = { id: 'outside', voice: { channel: { id: 'other' } }, permissions: { has: () => !owner } };
    if (owner) r.guild.ownerId = member.id;
    await r.invoke();
    assert.match(await r.invoke({ action: 'leave', member }), /keluar/);
    assert.equal(r.voice.getVoiceConnection(), null);
    r.guild.members.me.voice.channelId = 'a';
    const sent = [];
    r.guild.shard = { send: packet => { sent.push(packet); r.guild.members.me.voice.channelId = null; } };
    await r.invoke({ action: 'leave', member: { id: 'other', voice: {} } });
    assert.equal(sent.length, 0);
    await r.invoke({ action: 'leave', member });
    assert.deepEqual(sent, [{ op: 4, d: { guild_id: 'home', channel_id: null, self_deaf: true, self_mute: true } }]);
  }
});

test('self removal, terminal disconnect and leave during join never rejoin or keep a destination', async () => {
  for (const how of ['state', '4014', 'leave']) {
    const r = rig();
    const gate = Promise.withResolvers();
    r.voice.entersState = () => gate.promise;
    const joining = r.invoke();
    const first = r.voice.getVoiceConnection();
    r.store.id = 'a';
    const update = (id, channelId) => r.call.voiceState({ channelId }, { guild: r.guild, id, channelId: null });
    update('someone', 'a');
    update('bot', 'old');
    assert.equal(r.voice.getVoiceConnection(), first);
    if (how === 'state') update('bot', 'a');
    if (how === '4014') first.emit('disconnected', null, { closeCode: 4014 });
    if (how === 'leave') await r.invoke({ action: 'leave' });
    assert.equal(r.voice.getVoiceConnection(), null);
    assert.equal(r.store.id, null);
    gate.resolve();
    assert.match(await joining, /ditutup/);
    await r.invoke();
    first.emit('disconnected');
    assert.ok(r.voice.getVoiceConnection());
  }
});

test('startup forgets legacy intent and a late voice state cannot revive a kicked bot', () => {
  const r = rig();
  const sent = [];
  r.guild.shard = { send: p => sent.push(p.d.channel_id) };
  r.store.id = 'a';
  r.call.startup(r.guild);
  assert.equal(r.store.id, null);
  assert.equal(r.voice.getVoiceConnection(), undefined);
  r.guild.members.me.voice.channelId = 'a';
  r.call.startup(r.guild);
  r.call.voiceState({ channelId: null }, { id: 'bot', guild: r.guild, channelId: 'a' });
  assert.deepEqual(sent, [null, null]);
});

test('inaccessible channels, full rooms, counters and room doors never create connections', async () => {
  const { invoke, voice, channel } = rig();
  for (const props of [{ type: 13 }, { name: '👥・All Members: 84' }, { name: 'Bikin Mabar' },
    { full: true }, { permissionsFor: () => null }, { guildId: 'other' }]) {
    await invoke({ target: { ...channel, ...props } });
    assert.equal(voice.getVoiceConnection(), undefined);
  }
});

test('timeout cleans up the failed connection, and concurrent requests cannot start another', async () => {
  const { invoke, voice, store } = rig();
  voice.entersState = async () => { throw new Error('private'); };
  const results = await Promise.all([invoke(), invoke()]);
  assert.match(results[1], /Sebentar/);
  assert.doesNotMatch(results[0], /private/);
  assert.equal(voice.getVoiceConnection(), null);
  assert.equal(store.id, undefined);
});
