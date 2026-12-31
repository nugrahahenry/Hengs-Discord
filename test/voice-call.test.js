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
  const store = { setVoiceChannel(_, id) { this.id = id; }, clearVoiceChannel() { this.id = null; } };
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
  const guild = { id: 'home', members: { me: {} }, voiceStates: { cache: new Map() } };
  guild.voiceStates.cache.set(member.id, { id: member.id, member, channelId: 'a' });
  function add(id, bot) {
    guild.voiceStates.cache.set(id, { id, channelId: 'a',
      member: { id, displayName: 'Jockie Music', user: { id, bot }, voice: { channelId: 'a' } } });
  }
  const call = createVoiceCalls(voice, store);
  return { invoke: (props = {}) => call({ member, guild, action: 'join', ...props }), voice, store, channel, member, add };
}

test('join, explicit target and restore count actual humans, never names or bot accounts', async () => {
  for (const mode of ['normal', 'target', 'restore']) {
    const r = rig();
    r.add('music', true);
    r.add('other', false);
    const props = mode === 'normal' ? {} : { target: r.channel, restore: mode === 'restore' };
    assert.match(await r.invoke(props), /satu orang/);
    assert.equal(r.voice.getVoiceConnection(), undefined);
    r.add('other', true);
    assert.match(await r.invoke(props), /masuk/);
  }
  const unknown = rig();
  unknown.add('uncached');
  assert.match(await unknown.invoke(), /memastikan/);
  assert.equal(unknown.voice.getVoiceConnection(), undefined);
});

test('second human while connecting closes the new connection before saving', async () => {
  const r = rig();
  r.voice.entersState = async () => r.add('second', false);
  assert.match(await r.invoke(), /satu orang/);
  assert.equal(r.voice.getVoiceConnection(), null);
  assert.equal(r.store.id, undefined);
});

test('join is silent, idempotent and cannot be hijacked or ended from another VC', async () => {
  const { invoke, voice, store, member, channel } = rig();
  await invoke();
  const already = voice.getVoiceConnection();
  assert.equal(already.joinConfig.selfMute, true);
  assert.equal(already.joinConfig.selfDeaf, true);
  assert.equal(store.id, 'a');
  await invoke();
  const other = { ...member, voice: { channel: { ...channel, id: 'b' }, channelId: 'b' } };
  await invoke({ member: other });
  await invoke({ member: other, action: 'leave' });
  assert.equal(voice.getVoiceConnection(), already);
  await invoke({ action: 'leave' });
  assert.equal(store.id, null);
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
