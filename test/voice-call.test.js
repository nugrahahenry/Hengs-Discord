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
  const logs = [];
  const call = createVoiceCalls(voice, store, code => logs.push(code));
  return { invoke: (props = {}) => call({ member, guild, action: 'join', ...props }), voice, store, channel, member, add, guild, call, logs };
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

async function presence() {
  const r = rig();
  const states = r.guild.voiceStates.cache;
  const me = r.guild.members.me;
  me.user = { id: me.id, bot: true };
  me.voice.channelId = 'a';
  states.set(me.id, { id: me.id, member: me, channelId: 'a' });
  await r.invoke();
  const original = r.voice.getVoiceConnection();
  function change(id, joined, bot) {
    if (joined) r.add(id, bot);
    else states.delete(id);
    r.call.voiceState({ channelId: joined ? null : 'a' },
      { guild: r.guild, id, channelId: joined ? 'a' : null });
  }
  return { ...r, states, original, change };
}

const grace = 15 * 60_000;

test('muted people keep Hengs present, bot activity cannot postpone the 15 minute empty deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const r = await presence();
  r.member.voice.selfMute = true;
  r.change('peer', true, false);
  r.change('peer', false);
  t.mock.timers.tick(grace * 2);
  assert.equal(r.voice.getVoiceConnection(), r.original);
  r.change('speaker', false);
  t.mock.timers.tick(grace - 1);
  r.change('music', true, true);
  assert.equal(r.voice.getVoiceConnection(), r.original);
  t.mock.timers.tick(1);
  assert.equal(r.voice.getVoiceConnection(), null);
  assert.deepEqual(r.logs, ['LEFT_EMPTY']);
});

test('a returning human cancels the entire previous deadline, even with only one second left', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const r = await presence();
  r.change('speaker', false);
  t.mock.timers.tick(grace - 1000);
  r.change('friend', true, false);
  r.change('friend', false);
  t.mock.timers.tick(grace - 1);
  assert.equal(r.voice.getVoiceConnection(), r.original);
  t.mock.timers.tick(1);
  assert.equal(r.voice.getVoiceConnection(), null);
});

test('empty check revalidates the exact connection and never acts on uncertain membership', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const action of ['unknown', 'missed-join', 'no-self', 'moved', 'replaced', 'disconnect']) {
    const r = await presence();
    r.change('speaker', false);
    if (action === 'unknown') r.add('unknown');
    if (action === 'missed-join') r.add('quiet', false);
    if (action === 'no-self') r.states.delete('bot');
    if (action === 'moved') r.original.joinConfig.channelId = 'b';
    if (action === 'disconnect') r.original.emit('disconnected');
    if (action === 'replaced' || action === 'disconnect') {
      if (action === 'disconnect') assert.equal(r.voice.getVoiceConnection(), null);
      r.voice.joinVoiceChannel({ channelId: 'a' }).state.status = 'ready';
    }
    const expected = r.voice.getVoiceConnection();
    t.mock.timers.tick(grace);
    assert.equal(r.voice.getVoiceConnection(), expected, action);
    assert.deepEqual(r.logs, action === 'disconnect' ? ['LEFT_DISCONNECTED'] : []);
  }
});

test('transport reasons survive synchronous session teardown and never include raw gateway data', async () => {
  for (const [packet, code] of [
    [{ closeCode: 4014 }, 'LEFT_WS_4014'],
    [{ reason: 1 }, 'LEFT_ADAPTER_UNAVAILABLE'],
    [{ reason: 2 }, 'LEFT_ENDPOINT_REMOVED'],
    [{ reason: 3 }, 'LEFT_LOCAL_DISCONNECT'],
    [{ reason: 'private', closeCode: 4999 }, 'LEFT_DISCONNECTED'],
  ]) {
    const r = await presence();
    r.voice.VoiceConnectionDisconnectReason = { AdapterUnavailable: 1, EndpointRemoved: 2, Manual: 3 };
    const state = { status: 'disconnected', ...packet };
    if (packet.closeCode) r.original.on('stateChange', () => r.original.destroy());
    r.original.emit('stateChange', null, state);
    r.original.emit('disconnected', null, state);
    assert.deepEqual(r.logs, [code]);
    assert.equal(r.voice.getVoiceConnection(), null);
  }
});

test('explicit leave takes effect immediately while an empty-room timer is armed', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const r = await presence();
  r.change('speaker', false);
  r.guild.ownerId = r.member.id;
  r.original.destroy = () => {
    r.guild.members.me.voice.channelId = null;
    r.original.state.status = 'destroyed';
    r.voice.getVoiceConnection = () => undefined;
  };
  assert.match(await r.invoke({ action: 'leave' }), /keluar/);
  t.mock.timers.tick(grace);
  assert.deepEqual(r.logs, ['LEFT_REQUEST']);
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
