'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { setImmediate: flush } = require('node:timers/promises');
const { createVoiceSessions, SESSION_MS, CONSENT_MS } = require('../src/voice-turn/session');
const { handsFreePolicy } = require('../src/voice-turn/hands-free');
const { createVoiceCalls, createVoiceResponder } = require('../src/voice-call');

function rig({ disabled = false, handsFreePolicy, voicePreferences, localSpeech } = {}) {
  let now = 100;
  const events = [], panels = [], replies = [], logs = [];
  const panel = { id: 'panel', edit: async payload => { panels.push(payload); } };
  const room = { guildId: 'home', id: 'vc', type: 2, name: 'Ngobrol',
    permissionsFor: member => ({ has: () => !member.denied }),
    send: async payload => { panels.push(payload); return panel; } };
  const guild = { id: 'home', members: { cache: new Map() }, voiceStates: { cache: new Map() } };
  function add(id, bot = false) {
    const member = { id, user: { id, bot } };
    member.voice = { id, guild, member, channel: room, channelId: room.id, selfMute: bot, selfDeaf: bot };
    guild.members.cache.set(id, member);
    guild.voiceStates.cache.set(id, member.voice);
    return member;
  }
  const me = guild.members.me = add('hengs', true);
  add('a');
  add('b', true); // a music bot, never a speaker
  const conn = Object.assign(new EventEmitter(), {
    state: { status: 'ready' }, receiver: { subscriptions: new Map(), speaking: Object.assign(new EventEmitter(), { users: new Map() }) },
    joinConfig: { channelId: 'vc', selfMute: true, selfDeaf: true },
    rejoin(opts) {
      Object.assign(conn.joinConfig, opts);
      Object.assign(me.voice, opts);
      events.push(opts.selfMute ? 'mute' : 'unmute');
      return true;
    },
    destroy() { conn.state.status = 'destroyed'; conn.emit('stateChange', null, conn.state); },
  });
  const voice = { getVoiceConnection: () => conn, VoiceConnectionStatus: { Ready: 'ready', Destroyed: 'destroyed' } };
  const providers = {
    async transcribe(audio) { events.push('stt'); return 'fixture-' + audio; },
    async answer(q, history) { events.push({ q, history }); return { text: 'answer', delivery: 'neutral' }; },
    async stream() { events.push('tts'); return 'stream'; },
  };
  const io = {
    async capture(c, user) { events.push('capture-' + user); return user; },
    async playStream() { events.push('play'); },
  };
  const quota = { allows: () => true, spend: id => events.push('spent-' + id) };
  const sessions = createVoiceSessions({ home: 'home', providers: disabled ? null : providers, localSpeech,
    voice, chatQuota: quota, handsFreePolicy, voicePreferences, now: () => now, io, logger: code => logs.push(code) });
  const start = (id = 'a', props = {}) => sessions.start({ guild, guildId: 'home', user: { id }, ...props });
  const click = (action, id = 'a', props = {}) => sessions.button({
    customId: action === 'talk' ? panels.at(-1).components[0]?.components[0]?.custom_id.replace(/agree$/, 'talk-0') || 'closed'
      : panels[0].components[0].components[0].custom_id.replace(/(?:auto)?agree$/, action),
    channelId: room.id, guildId: 'home', user: { id }, message: panel,
    reply: async payload => replies.push(payload), deferUpdate: async () => {}, ...props,
  });
  const ready = async () => { await start(); await click('agree'); await flush(); };
  return { sessions, ready, click, start, guild, conn, room, panel, panels, replies, logs, events, providers, io,
    quota, add, tick(ms) { now += ms; } };
}

const auto = { options: { getBoolean: name => name === 'handsfree' } };
const fixturePolicy = handsFreePolicy('participants');

function control(r, label, view = r.panels.at(-1)) {
  const button = view.components.flatMap(row => row.components).find(b => b.label === label);
  assert.ok(button, label);
  return button.custom_id;
}

const tap = (r, label, id = 'a', patch = {}) =>
  r.click('selected', id, { customId: control(r, label), ...patch });

test('voice panel fits a short message and keeps provider notice visible before consent', async t => {
  for (const options of [auto, {}]) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    t.after(() => r.sessions.cancel());
    r.add('c');
    await r.start('a', options);
    const panel = r.panels[0];
    assert.ok(panel.content.length <= 400 && panel.content.split('\n').length <= 6);
    assert.match(panel.content, /0\/2 setuju/);
    assert.match(panel.content, /10 detik.*Groq.*Gemini/);
    assert.match(panel.content, /semua|seluruh VC/i);
    assert.match(panel.content, /Cuma aku/);
    assert.doesNotMatch(panel.content, /🎙/);
    assert.ok(panel.components[0].components.length <= 5);
    await tap(r, 'Detail', 'c');
    const detail = r.replies.at(-1);
    assert.equal(detail.flags, 64);
    assert.deepEqual(detail.allowedMentions.parse, []);
    assert.match(detail.content, /30 detik/);
    assert.match(detail.content, /aktivitas suara Discord/);
    assert.match(detail.content, /tidak bisa ditarik/);
    assert.match(detail.content, /5 menit.*6 giliran/);
    assert.match(detail.content, /bot lain/);
    if (options === auto) assert.match(detail.content, /setelah transkripsi.*giliran tetap dihitung/);
    assert.equal(r.panels.length, 1);
    await tap(r, 'Detail', 'stranger');
    assert.doesNotMatch(r.replies.at(-1).content, /Groq/);
    assert.deepEqual(r.events, []);
  }
});

test('solo in a five-person VC requires explicit opener opt-in then a fresh manual press for each turn', async t => {
  for (const options of [auto, {}]) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    t.after(() => r.sessions.cancel());
    for (const id of ['c', 'd', 'e', 'f']) r.add(id);
    await r.start('c', options);
    const first = r.panels[0];
    await tap(r, 'Cuma aku', 'a');
    assert.equal(r.panels.length, 1);
    await tap(r, options === auto ? 'Setuju Hands-Free' : 'Saya setuju', 'c');
    await tap(r, 'Cuma aku', 'c');
    assert.match(r.panels.at(-1).content, /Cuma aku.*0\/1 setuju/);
    assert.match(r.panels.at(-1).content, /semua|seluruh VC/i);
    assert.match(r.sessions.guidance(r.guild, 'vc', 'a'), /pemanggil/i);
    assert.match(r.sessions.guidance(r.guild, 'vc', 'c'), /Setuju/);
    await r.click('agree', 'c', { customId: first.components[0].components[0].custom_id });
    await tap(r, 'Setuju', 'a');
    await tap(r, 'Setuju', 'c', { channelId: 'elsewhere' });
    await tap(r, 'Setuju', 'c', { message: { id: 'other' } });
    await tap(r, 'Setuju', 'c', { deferUpdate: async () => { throw Error('fixture'); } });
    assert.match(r.panels.at(-1).content, /0\/1 setuju/);
    await tap(r, 'Setuju', 'c');
    assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
    activity(r, 'c');
    activity(r, 'a');
    const prior = control(r, '🎙 Bicara');
    await tap(r, '🎙 Bicara', 'a');
    assert.deepEqual(r.events, []);
    assert.equal(r.conn.joinConfig.selfDeaf, true);
    await tap(r, '🎙 Bicara', 'c');
    assert.equal(r.conn.joinConfig.selfDeaf, true);
    assert.deepEqual(r.events.filter(x => typeof x === 'string' && x.startsWith('capture-')), ['capture-c']);
    await r.click('talk', 'c', { customId: prior });
    assert.equal(r.events.filter(e => e === 'unmute').length, 1);
    await tap(r, 'Stop', 'a');
    assert.deepEqual(r.panels.at(-1).components, []);
    assert.equal(r.sessions.guidance(r.guild, 'vc', 'c'), null);
  }
});

test('solo hands-free filters other speakers even during overlap and needs no second button', async t => {
  for (const policy of [fixturePolicy, handsFreePolicy('opener')]) {
    const profiles = [];
    const r = rig({ handsFreePolicy: policy, voicePreferences: (_, id) => { profiles.push(id); } });
    t.after(() => r.sessions.cancel());
    for (const id of ['c', 'd', 'e', 'f']) r.add(id);
    await r.start('c', policy === fixturePolicy ? auto : {});
    const oldAgree = r.panels[0].components[0].components[0].custom_id;
    await tap(r, 'Cuma aku', 'c');
    const panel = r.panels.at(-1);
    assert.ok(panel.content.length <= 400);
    assert.match(panel.content, /tanpa kata pemicu/i);
    assert.match(panel.content, /sekitar/i);
    assert.match(panel.content, /Groq.*Gemini.*seluruh VC/);
    await tap(r, 'Setuju Hands-Free', 'd');
    await r.click('old', 'c', { customId: oldAgree });
    await tap(r, 'Setuju Hands-Free', 'c', { deferUpdate: async () => { throw Error('no ack'); } });
    activity(r, 'c');
    assert.deepEqual(r.events, []);
    await tap(r, 'Setuju Hands-Free', 'c');
    assert.match(r.panels.at(-1).content, /Cuma aku.*Hands-Free/);
    assert.doesNotMatch(JSON.stringify(r.panels.at(-1)), /Bicara/);
    assert.match(r.sessions.guidance(r.guild, 'vc', 'c'), /🎙/);
    await tap(r, 'Detail', 'a');
    assert.match(r.replies.at(-1).content, /otomatis/);
    assert.doesNotMatch(r.replies.at(-1).content, /setiap peserta bisa/i);
    r.conn.receiver.speaking.users.set('d', true);
    r.conn.receiver.speaking.emit('start', 'd');
    activity(r, 'a');
    activity(r, 'b');
    assert.deepEqual(r.events, ['unmute']);
    for (let turn = 0; turn < 2; turn++) {
      activity(r, 'c');
      assert.equal(r.events.at(-1), 'capture-c'); // subscribe in time for the first frame
      await flush();
    }
    assert.deepEqual(profiles, ['c', 'c']);
    assert.equal(r.events.filter(x => x === 'play').length, 2);
    assert.deepEqual(r.events.filter(x => typeof x === 'string' && /^(spent|capture)-/.test(x)),
      ['spent-c', 'capture-c', 'spent-c', 'capture-c']);
    await tap(r, 'Stop', 'f');
    assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
    activity(r, 'c');
    assert.equal(r.events.at(-1), 'mute');
  }
});

test('a friend cannot interrupt solo hands-free but can veto a pending reply and a new attendee closes it', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const change of ['stop', 'join']) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    t.after(() => r.sessions.cancel());
    r.add('c');
    await r.start();
    await tap(r, 'Cuma aku');
    await tap(r, 'Setuju Hands-Free');
    const gate = Promise.withResolvers(), started = Promise.withResolvers();
    r.providers.transcribe = (_, signal) => { started.resolve(signal); return gate.promise; };
    activity(r, 'a');
    const signal = await started.promise;
    await flush(); // The Potong control arrives via the serialized panel edit.
    const speaking = r.conn.receiver.speaking;
    speaking.users.set('c', true);
    speaking.emit('start', 'c');
    t.mock.timers.tick(600);
    await tap(r, 'Potong', 'c');
    assert.equal(signal.aborted, false);
    if (change === 'stop') await tap(r, 'Stop', 'c');
    else r.sessions.voiceState({ channelId: null }, r.add('other').voice);
    assert.equal(signal.aborted, true);
    gate.resolve('late');
    await flush();
    assert.deepEqual(r.events, ['unmute', 'spent-a', 'capture-a', 'mute']);
    assert.equal(speaking.listenerCount('start'), 0);
  }
});

test('solo automatic consent cannot be forged, reused after a manual choice or completed after Stop', async t => {
  for (const scenario of ['disabled', 'unsupported', 'manual', 'stop', 'move', 'expired']) {
    const r = rig({ handsFreePolicy: scenario === 'disabled' ? undefined : fixturePolicy });
    t.after(() => r.sessions.cancel());
    r.add('c');
    if (scenario === 'unsupported') r.conn.receiver.speaking = null;
    await r.start();
    await tap(r, 'Cuma aku');
    if (['disabled', 'unsupported'].includes(scenario)) {
      assert.doesNotMatch(JSON.stringify(r.panels.at(-1)), /Hands-Free/);
      await r.click('forged', 'a', { customId: control(r, 'Setuju').replace('soloagree', 'soloautoagree') });
      assert.match(r.panels.at(-1).content, /0\/1 setuju/);
    } else {
      const delayed = Promise.withResolvers();
      const click = tap(r, 'Setuju Hands-Free', 'a', { deferUpdate: () => delayed.promise });
      if (scenario === 'manual') await tap(r, 'Setuju');
      if (scenario === 'stop') await tap(r, 'Tolak dan tutup', 'c');
      if (scenario === 'move') r.add('d');
      if (scenario === 'expired') r.tick(CONSENT_MS);
      delayed.resolve();
      await click;
      activity(r, 'a');
      if (scenario === 'manual') control(r, '🎙 Bicara');
      else assert.equal(r.sessions.guidance(r.guild, 'vc', 'a'), null);
    }
    assert.deepEqual(r.events, []);
    assert.equal(r.conn.joinConfig.selfDeaf, true);
  }
});

test('solo switch invalidates pending approvals but honors an in-flight group veto', async t => {
  for (const action of ['veto', 'move', 'expire', 'failed-switch']) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    t.after(() => r.sessions.cancel());
    r.add('c');
    await r.start('a', auto);
    const veto = control(r, 'Tolak dan tutup');
    const delayed = Promise.withResolvers();
    const old = tap(r, 'Setuju Hands-Free', 'a', { deferUpdate: () => delayed.promise });
    r.tick(CONSENT_MS - 500);
    await tap(r, 'Cuma aku', 'a', action === 'failed-switch' ? { deferUpdate: async () => { throw Error('fixture'); } } : {});
    delayed.resolve();
    await old;
    if (action !== 'failed-switch') assert.match(r.panels.at(-1).content, /0\/1 setuju/);
    if (action === 'veto') await r.click('stop', 'c', { customId: veto });
    if (action === 'move') { r.add('new'); r.sessions.recheck({ guild: r.guild }); }
    if (action === 'expire') { r.tick(501); await tap(r, 'Setuju'); }
    await flush();
    assert.deepEqual(r.panels.at(-1).components, []);
    assert.deepEqual(r.events, []);
  }
});

test('solo does not continue capture after a peer veto, participant change or failed panel edit', async t => {
  for (const fault of ['stop', 'move', 'panel', 'revoke']) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    t.after(() => r.sessions.cancel());
    r.add('c');
    await r.start('a', auto);
    await tap(r, 'Cuma aku');
    await tap(r, 'Setuju');
    const captured = Promise.withResolvers();
    const entered = Promise.withResolvers();
    r.io.capture = async (_, id, signal) => {
      assert.equal(id, 'a');
      entered.resolve(signal);
      return captured.promise;
    };
    if (fault === 'panel') r.panel.edit = async () => { throw Error('fixture'); };
    const speak = tap(r, '🎙 Bicara', 'a', fault === 'revoke' ? {
      deferUpdate: async () => { r.guild.members.cache.get('a').denied = true; },
    } : {});
    if (fault === 'stop' || fault === 'move') {
      const signal = await entered.promise;
      if (fault === 'stop') await tap(r, 'Stop', 'c');
      else r.sessions.voiceState({ channelId: 'vc' }, { guild: r.guild, channelId: null, id: 'c' });
      assert.equal(signal.aborted, true);
    }
    captured.resolve('discard');
    await speak;
    assert.ok(!r.events.includes('stt'));
    assert.equal(r.conn.joinConfig.selfMute, true);
    assert.equal(r.conn.joinConfig.selfDeaf, true);
    assert.equal(r.sessions.guidance(r.guild, 'vc', 'a'), null);
  }
});

test('silent join in a five-person VC offers one requester button, then needs five independent consents', async t => {
  const r = rig({ handsFreePolicy: fixturePolicy });
  t.after(() => r.sessions.cancel());
  for (const id of ['c', 'd', 'e', 'f']) r.add(id);
  const { guild, room: channel, conn } = r;
  const me = guild.members.me;
  const member = guild.members.cache.get('a');
  me.voice.channelId = null;
  let current;
  const call = createVoiceCalls({
    VoiceConnectionStatus: { Ready: 'ready', Disconnected: 'disconnected', Destroyed: 'destroyed' },
    getVoiceConnection: () => current,
    joinVoiceChannel(opts) {
      assert.ok(opts.selfMute && opts.selfDeaf);
      me.voice.channelId = opts.channelId;
      return current = conn;
    },
    entersState: async () => {},
  }, {});
  const respond = createVoiceResponder(call, r.sessions, { home: guild.id });
  const results = [], edits = [];
  const message = { id: 'invite', guildId: guild.id, guild, member, author: member.user, channel, channelId: channel.id,
    mentions: { repliedUser: me.user }, content: 'sini masuk dc',
    reply: async body => { results.push(body); return { id: 'choice', edit: async p => edits.push(p) }; } };
  await respond(message, me.id);
  assert.equal(results.length, 1);
  const buttons = results[0].components[0].components;
  assert.deepEqual(buttons.map(b => b.label), ['Mulai ngobrol', 'Batal']);
  assert.match(results[0].content, /Setuju Hands-Free/);
  assert.deepEqual(results[0].allowedMentions, { parse: [], repliedUser: false });
  const click = user => respond.button({ guild, guildId: guild.id, channelId: channel.id, user,
    message: { id: 'choice' }, customId: buttons[0].custom_id, deferUpdate: async () => {},
    reply: async p => assert.equal(p.flags, 64), editReply: async body => edits.push(body) });
  await click(guild.members.cache.get('c').user);
  await respond({ ...message, id: 'reply', reference: { channelId: channel.id, messageId: 'choice' }, content: 'setuju' }, me.id);
  assert.match(results[1].content, /Klik.*Mulai ngobrol/);
  assert.deepEqual([r.events, r.panels, edits], [[], [], []]);
  await click(member.user);
  await click(member.user);
  assert.equal(r.panels.length, 1);
  assert.match(r.panels[0].content, /0\/5 setuju/);
  assert.match(edits[0].content, /2 menit/);
  assert.deepEqual(edits[0].components, []);
  for (const id of ['a', 'c', 'd', 'e']) await r.click('autoagree', id);
  activity(r, 'a');
  assert.deepEqual(r.events, []);
  assert.equal(conn.joinConfig.selfDeaf, true);
  await r.click('autoagree', 'f');
  assert.deepEqual(r.events, ['unmute']);
  assert.equal(conn.joinConfig.selfMute, false);
});

function activity(r, id) {
  const speaking = r.conn.receiver.speaking;
  speaking.users.set(id, true);
  speaking.emit('start', id);
  speaking.users.delete(id);
}
async function automatic(policy = fixturePolicy) {
  const r = rig({ handsFreePolicy: policy });
  await r.start('a', auto);
  await r.click('autoagree');
  return r;
}

test('voice guidance is a scoped read-only view, from pending consent to closed', async () => {
  const r = rig({ handsFreePolicy: fixturePolicy });
  const explain = (actor = 'a', room = 'vc') => r.sessions.guidance(r.guild, room, actor);
  assert.equal(explain(), null);
  r.add('c');
  await r.start('a', auto);
  assert.match(explain(), /Setuju Hands-Free/);
  for (const actor of ['b', 'stranger']) assert.equal(explain(actor), null);
  assert.equal(explain('a', 'other'), null);
  assert.equal(r.sessions.guidance({ id: 'elsewhere' }, 'vc', 'a'), null);
  await r.click('autoagree');
  assert.match(explain(), /menunggu|nunggu/);
  assert.match(explain('c'), /Setuju Hands-Free/);
  assert.deepEqual(r.events, []);
  await r.click('autoagree', 'c');
  assert.match(explain(), /🎙/);
  const before = r.events.slice();
  r.add('new');
  assert.equal(explain(), null);
  assert.deepEqual(r.events, before);
  r.sessions.cancel();
  assert.equal(explain(), null);
});

test('manual guidance respects the actual session deadline without arming capture', async () => {
  const r = rig();
  await r.ready();
  assert.match(r.sessions.guidance(r.guild, 'vc', 'a'), /Bicara/);
  r.tick(SESSION_MS);
  assert.equal(r.sessions.guidance(r.guild, 'vc', 'a'), null);
  assert.deepEqual(r.events, []);
  r.sessions.cancel();
});

test('automatic capture needs its own acknowledged unanimous consent, never an old manual click', async () => {
  const off = rig();
  assert.match(await off.start('a', auto), /belum aktif/);
  const r = rig({ handsFreePolicy: fixturePolicy });
  await r.start('a', auto);
  assert.match(r.panels[0].content, /Tanpa kata pemicu/);
  await r.click('agree');
  await r.click('autoagree', 'b');
  await r.click('autoagree', 'a', { deferUpdate: async () => { throw Error('fixture'); } });
  activity(r, 'a');
  assert.deepEqual(r.events, []);
  await r.click('autoagree');
  assert.equal(r.conn.receiver.speaking.listenerCount('start'), 1);
  assert.deepEqual(r.events, ['unmute']);
  await r.click('talk-0');
  activity(r, 'unknown');
  assert.deepEqual(r.events, ['unmute']);
  activity(r, 'a');
  assert.equal(r.events.at(-1), 'capture-a');
  activity(r, 'b');
  await flush();
  activity(r, 'b');
  await flush();
  activity(r, 'a');
  await flush();
  const chats = r.events.filter(e => e.q);
  assert.deepEqual(chats.map(e => e.history.length), [0, 2]);
  assert.deepEqual(chats[1].history.map(e => e.content), ['fixture-a', 'answer']);
  await r.click('stop');
  activity(r, 'a');
  assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
  assert.equal(r.events.at(-1), 'mute');
});

test('both solo modes wait, listen and answer exactly once without consulting private settings while silent', async () => {
  for (const handsfree of [false, true]) {
    let reads = 0;
    const r = rig({ handsFreePolicy: fixturePolicy, voicePreferences: () => { reads++; } });
    const contexts = [];
    const original = r.providers.answer;
    r.providers.answer = (...args) => { contexts.push(args[4]); return original(...args); };
    await r.start('a', handsfree ? auto : {});
    await r.click(handsfree ? 'autoagree' : 'agree');
    const say = async text => {
      r.providers.transcribe = async () => text;
      if (handsfree) activity(r, 'a');
      else await r.click('talk');
      await flush();
      if (!handsfree) assert.equal(r.conn.joinConfig.selfDeaf, true);
    };
    await say('Dengerin dulu');
    assert.match(r.panels.at(-1).content, /Aku dengerin dulu/);
    await say('Latihan batal PRIVATE');
    await say('kenapa sih?');
    assert.equal(reads, 0);
    assert.ok(!r.events.some(e => e.q || e === 'tts' || e === 'play'));
    await say('Menurut lu gimana?');
    assert.equal(reads, 1);
    assert.equal(r.events.filter(e => e === 'play').length, 1);
    assert.equal(r.events.find(e => e.q).q, 'Latihan batal PRIVATE kenapa sih? Menurut lu gimana?');
    await say('Gue bingung karena');
    assert.match(r.panels.at(-1).content, /tunggu lanjutannya/);
    await say('banyak tugas');
    const last = r.events.filter(e => e.q).at(-1);
    assert.equal(last.q, 'Gue bingung karena banyak tugas');
    assert.deepEqual(contexts, [{ afterListening: true }, { afterListening: false }]);
    assert.deepEqual(last.history.map(m => m.content), ['Menurut lu gimana?', 'answer']);
    assert.equal(r.events.filter(e => e === 'spent-a').length, 6);
    assert.equal(r.events.filter(e => e === 'play').length, 2);
    assert.deepEqual(r.panels.at(-1).components, []);
    assert.doesNotMatch(JSON.stringify([r.panels, r.logs]), /PRIVATE|banyak tugas/);
    assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
  }
});

test('a silent session cannot bypass the attempt cap, resume after Stop or leak into the next session', async () => {
  for (const end of ['stop', 'cap', 'reset', 'member']) {
    const r = await automatic();
    r.providers.transcribe = async () => 'Dengerin dulu, PRIVATE';
    for (let i = 0; i < (end === 'cap' ? 7 : 1); i++) { activity(r, 'a'); await flush(); }
    if (end === 'stop') await r.click('stop');
    if (end === 'reset') r.sessions.reset('home', 'a');
    if (end === 'member') {
      r.sessions.voiceState({ channelId: null }, r.add('other').voice);
      r.guild.voiceStates.cache.delete('other');
    }
    await flush();
    assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
    assert.equal(r.events.filter(e => e === 'capture-a').length, end === 'cap' ? 6 : 1);
    assert.ok(!r.events.includes('tts'));
    r.panels.length = 0;
    await r.ready();
    r.providers.transcribe = async () => 'Sekarang jawab';
    await r.click('talk');
    assert.equal(r.events.find(e => e.q).q, 'Sekarang jawab');
    r.sessions.cancel();
  }
});

test('sustained speech before playback yields without reopening the mic or committing a stale answer', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const stage of ['transcribe', 'answer', 'stream']) {
    const r = await automatic();
    const gate = Promise.withResolvers(), started = Promise.withResolvers();
    r.providers[stage] = (...args) => {
      started.resolve(args.find(x => x instanceof AbortSignal));
      return gate.promise;
    };
    activity(r, 'a');
    const signal = await started.promise;
    const speaking = r.conn.receiver.speaking;
    speaking.users.set('b', true);
    speaking.emit('start', 'b');
    t.mock.timers.tick(500);
    assert.equal(signal.aborted, false);
    speaking.users.set('a', true);
    speaking.emit('start', 'a');
    t.mock.timers.tick(80);
    speaking.users.delete('a');
    speaking.emit('end', 'a');
    t.mock.timers.tick(500);
    assert.equal(signal.aborted, false);
    speaking.users.set('a', true);
    speaking.emit('start', 'a');
    t.mock.timers.tick(310);
    assert.equal(signal.aborted, true);
    assert.equal(speaking.listenerCount('end'), 0);
    gate.resolve('late');
    await flush();
    assert.equal(r.events.filter(e => e === 'capture-a').length, 1);
    assert.ok(!r.events.includes('play'));
    assert.match(r.panels.at(-1).content, /dipotong/);
    assert.deepEqual(r.logs, []);
    r.sessions.cancel();
    assert.equal(speaking.listenerCount('start'), 0);
  }
});

test('two to five humans each consent once, one at a time, with isolated history and preferences', async () => {
  for (const count of [2, 3, 4, 5]) for (const automatic of [true, false]) {
    const profiles = [];
    const r = rig({ handsFreePolicy: fixturePolicy, voicePreferences: (_, id) => {
      profiles.push(id);
      return { voice: id === 'a', preference: id };
    } });
    const ids = ['a', ...Array.from({ length: count - 1 }, (_, n) => r.add('person' + n).id)];
    // Group Hands-Free needs evidence that the speaker is addressing Hengs.
    const transcribe = r.providers.transcribe;
    if (automatic) r.providers.transcribe = async id => 'Hengs, ' + await transcribe(id);
    const agree = automatic ? 'autoagree' : 'agree';
    await r.start('a', automatic ? auto : {});
    for (const id of ids.slice(0, -1)) await r.click(agree, id);
    await r.click(agree, 'a');
    await r.click(agree, 'b');
    activity(r, 'a');
    await r.click('talk-0');
    assert.deepEqual(r.events, []);
    assert.ok(r.panels.at(-1).content.includes((count - 1) + '/' + count));
    await r.click(agree, ids.at(-1));
    const prefs = [];
    const answer = r.providers.answer;
    r.providers.answer = (...args) => { prefs.push(args[3]?.preference); return answer(...args); };
    const speak = async id => {
      if (automatic) activity(r, id);
      else await r.click('talk', id);
      await flush();
    };
    for (const id of [...ids, 'a']) await speak(id);
    const chats = r.events.filter(e => e.q);
    assert.deepEqual(profiles, [...ids, 'a']);
    assert.deepEqual(prefs, profiles.map(id => id === 'a' ? id : undefined));
    assert.deepEqual(chats.map(e => e.history.length), [...ids.map(() => 0), 2]);
    assert.deepEqual(chats.at(-1).history.map(e => e.content), ['fixture-a', 'answer']);
    assert.equal(r.events.filter(e => e === 'play').length, count + 1);
    assert.ok(r.panels.every(p => p.content.length <= 2000 && !p.content.includes('fixture-')));
    r.sessions.cancel();
  }
});

async function groupConversation(t) {
  const reads = [];
  const r = rig({ handsFreePolicy: fixturePolicy, voicePreferences: (_, id) => reads.push(id) });
  t.after(() => r.sessions.cancel());
  r.add('peer');
  await r.start('a', auto);
  await r.click('autoagree');
  await r.click('autoagree', 'peer');
  const say = async (id, text) => {
    r.providers.transcribe = async () => { r.events.push('stt'); return text; };
    activity(r, id);
    await flush();
  };
  return { r, say, reads };
}

test('group side talk stops at STT, costs one attempt, cannot enter history or open a follow-up', async t => {
  const { r, say, reads } = await groupConversation(t);
  await say('a', 'guys ayo push mid PRIVATE');
  assert.match(r.panels.at(-1).content, /Panggil.*Hengs/);
  assert.deepEqual(reads, []);
  assert.deepEqual(r.events.slice(-3), ['spent-a', 'capture-a', 'stt']);
  await say('a', 'Hengs, jelasin roam dong');
  r.tick(29_999);
  await say('a', 'terus?');
  await say('peer', 'terus?');
  await say('a', 'contohnya?');
  await say('peer', 'wkwk');
  assert.deepEqual(reads, ['a', 'a']);
  const chats = r.events.filter(e => e.q);
  assert.deepEqual(chats.map(e => e.q), ['Hengs, jelasin roam dong', 'terus?']);
  assert.deepEqual(chats[0].history, []);
  assert.deepEqual(chats[1].history.map(m => m.content), ['jelasin roam dong', 'answer']);
  assert.equal(r.events.filter(e => e === 'play').length, 2);
  assert.equal(r.events.filter(e => e === 'tts').length, 2);
  assert.equal(r.events.filter(e => e === 'stt').length, 6);
  assert.match(r.panels.at(-1).content, /6 giliran/);
  assert.deepEqual(r.panels.at(-1).components, []);
  assert.doesNotMatch(JSON.stringify([r.panels, r.logs]), /PRIVATE|push mid|jelasin roam/);
});

test('group topic switch by name clears earlier speech', async t => {
  const { r, say } = await groupConversation(t);
  await say('a', 'Hengs, bahas scrim Orbit');
  await say('a', 'Eh Hengs, ganti topik ke gitar');
  await say('a', 'contohnya?');
  const chats = r.events.filter(e => e.q);
  assert.deepEqual(chats.at(-1).history.map(m => m.content), ['ganti topik ke gitar', 'answer']);
});

test('only successful playback opens a short follow-up window, with exact expiry and no clock rewind', async t => {
  const { r, say, reads } = await groupConversation(t);
  await say('a', 'Hengs, kabar lu gimana?');
  r.tick(30_000);
  await say('a', 'terus?');
  await say('a', 'Hengs, kasih contoh dong');
  r.tick(-1);
  await say('a', 'terus?');
  r.io.playStream = async () => { throw Error('fixture'); };
  await say('a', 'Hengs, lanjut');
  await say('a', 'terus?');
  assert.deepEqual(reads, ['a', 'a', 'a']);
  assert.equal(r.events.filter(e => e.q).length, 3);
  assert.equal(r.events.filter(e => e === 'play').length, 2);
});

test('group hands-free isolates pending stories, ignores overlapping starts and aborts on departure', async () => {
  const r = rig({ handsFreePolicy: fixturePolicy });
  const peer = r.add('peer');
  await r.start('a', auto);
  await r.click('autoagree');
  await r.click('autoagree', 'peer');
  const say = async (id, text) => {
    r.providers.transcribe = async () => text;
    activity(r, id);
    await flush();
  };
  await say('a', 'Dengerin dulu, cerita pribadi');
  await say('peer', 'Berapa dua tambah dua?');
  await say('a', 'Menurut lu gimana?');
  const chats = r.events.filter(e => e.q);
  assert.deepEqual(chats.map(e => e.q), ['Berapa dua tambah dua?', 'cerita pribadi Menurut lu gimana?']);
  const block = Promise.withResolvers();
  let signal;
  r.io.capture = (c, id, s) => { signal = s; return block.promise; };
  activity(r, 'peer');
  activity(r, 'a');
  assert.equal(r.events.filter(e => String(e).startsWith('spent-')).length, 4);
  r.guild.voiceStates.cache.delete('peer');
  r.sessions.voiceState(peer.voice, { ...peer.voice, channelId: null });
  assert.equal(signal.aborted, true);
  block.resolve('late');
  await flush();
  assert.equal(r.events.filter(e => e === 'play').length, 2);
  assert.deepEqual(r.panels.at(-1).components, []);
});

test('bot disconnect cannot rejoin the previous channel just to silence the microphone', async () => {
  const r = await automatic();
  const me = r.guild.members.me;
  me.voice.channelId = null;
  r.sessions.voiceState({ channelId: 'vc' }, me.voice);
  assert.deepEqual(r.events, ['unmute']);
  assert.equal(r.conn.state.status, 'destroyed');
  assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
});

test('failed mic activation or moderator mute gives guidance without listening', async () => {
  for (const muted of [true, false]) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    r.guild.members.me.voice.serverMute = muted;
    r.conn.rejoin = () => false;
    const result = await r.start('a', auto);
    if (muted) assert.match(result, /moderator/);
    else {
      await r.click('autoagree');
      await flush();
      assert.match(r.panels.at(-1).content, /Mic atau pendengaran/);
      assert.deepEqual(r.panels.at(-1).components, []);
    }
    activity(r, 'a');
    assert.deepEqual(r.events, []);
  }
});

test('a sixth human prevents opening both modes, even with a music bot nickname', async () => {
  for (const options of [auto, {}]) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    for (let n = 0; n < 5; n++) r.add('other' + n).displayName = 'Jockie Music';
    assert.match(await r.start('a', options), /5 orang/);
    assert.deepEqual(r.panels, []);
    assert.deepEqual(r.events, []);
  }
});

test('music can play throughout, never authorize or open a stream, and cannot mask a second person', async () => {
  const r = await automatic();
  const speaking = r.conn.receiver.speaking;
  const bot = r.add('music', true);
  r.sessions.voiceState({ channelId: null }, bot.voice);
  speaking.users.set('music', true);
  speaking.emit('start', 'music');
  activity(r, 'a');
  await flush();
  assert.deepEqual(r.events.filter(e => String(e).startsWith('capture')), ['capture-a']);
  assert.equal(r.events.filter(e => e === 'play').length, 1);
  r.guild.voiceStates.cache.delete('music');
  r.sessions.voiceState(bot.voice, { ...bot.voice, channelId: null });
  assert.equal(speaking.listenerCount('start'), 1);
  r.sessions.voiceState({ channelId: null }, r.add('second').voice);
  await flush();
  assert.match(r.panels.at(-1).content, /Peserta VC berubah/);
  assert.equal(speaking.listenerCount('start'), 0);
  assert.equal(r.conn.joinConfig.selfDeaf, true);
});

test('automatic capture checks the local policy, mute, quota, time and roster on each start', async () => {
  const r = await automatic(handsFreePolicy('opener'));
  assert.match(r.panels[0].content, /Hanya suara pembuka/);
  activity(r, 'b');
  r.guild.members.cache.get('a').voice.mute = true;
  activity(r, 'a');
  r.guild.members.cache.get('a').voice.mute = false;
  r.quota.allows = () => false;
  activity(r, 'a');
  assert.deepEqual(r.events, ['unmute']);
  r.quota.allows = () => true;
  r.tick(SESSION_MS);
  activity(r, 'a');
  assert.deepEqual(r.events, ['unmute', 'mute']);
  const changed = await automatic();
  changed.add('new');
  activity(changed, 'b');
  assert.deepEqual(changed.events, ['unmute', 'mute']);
});

test('stop, member change, disconnect and reset during hands-free capture discard late audio', async () => {
  for (const action of ['stop', 'reset', 'join', 'disconnect']) {
    const r = await automatic();
    const gate = Promise.withResolvers();
    let signal;
    r.io.capture = (_, id, scope) => { signal = scope; return gate.promise; };
    activity(r, 'a');
    assert.equal(signal.aborted, false);
    if (action === 'stop') await r.click('stop');
    if (action === 'reset') r.sessions.reset('home', 'a');
    if (action === 'join') r.sessions.voiceState({ channelId: null }, r.add('other').voice);
    if (action === 'disconnect') r.conn.destroy();
    assert.equal(signal.aborted, true);
    gate.resolve('late');
    await flush();
    assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
    assert.ok(!r.events.includes('stt'));
    assert.deepEqual(r.panels.at(-1).components, []);
  }
});

test('voice recall uses the consenting speaker only and revocation drops a pending response', async () => {
  for (const automatic of [false, true]) {
    const reads = [], args = [];
    let enabled = false;
    const r = rig({ handsFreePolicy: fixturePolicy, voicePreferences(guild, id) {
      reads.push([guild, id]);
      return { style: 'polite', length: 'brief', approach: 'auto', voice: enabled };
    } });
    await r.start('a', automatic ? auto : {});
    activity(r, 'a');
    assert.deepEqual(reads, []);
    await r.click(automatic ? 'autoagree' : 'agree');
    const start = () => automatic ? activity(r, 'a') : r.click('talk');
    const gate = Promise.withResolvers();
    r.providers.answer = async (_, history, signal, profile) => {
      args.push({ signal, profile });
      if (enabled) await gate.promise;
      return { text: 'reply' };
    };
    await start();
    await flush();
    assert.equal(args[0].profile, undefined);
    enabled = true;
    const pending = start();
    await flush();
    assert.equal(args[1].profile.style, 'polite');
    assert.deepEqual(reads, [['home', 'a'], ['home', 'a']]);
    r.sessions.reset('home', 'b');
    assert.equal(args[1].signal.aborted, false);
    r.sessions.reset('home', 'a');
    assert.equal(args[1].signal.aborted, true);
    gate.resolve();
    await pending;
    await flush();
    assert.equal(r.events.filter(x => x === 'play').length, 1);
    assert.deepEqual(r.panels.at(-1).components, []);
  }
});

test('interrupted automatic playback starts no new capture and still respects the six-turn cap', async () => {
  const r = await automatic();
  r.io.playStream = async (_, conn, body, signal, check, control) => {
    activity(r, 'b');
    control.onSpeech();
  };
  for (let i = 0; i < 8; i++) { activity(r, 'a'); await flush(); }
  assert.equal(r.events.filter(e => e === 'capture-a').length, 6);
  assert.ok(!r.events.includes('capture-b'));
  assert.ok(r.events.filter(e => e.q).every(e => !e.history.length));
  assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
  assert.equal(r.conn.joinConfig.selfDeaf, true);
  assert.deepEqual(r.logs, []);
});

test('voice command is opt-in, home only, never joins for the caller and rejects unverified members', async () => {
  for (const fault of ['disabled', 'visitor', 'wrong-room', 'foreign', 'denied', 'unknown', 'crowded', 'stream']) {
    const r = rig({ disabled: fault === 'disabled' });
    if (fault === 'denied') r.guild.members.me.denied = true;
    if (fault === 'wrong-room') r.conn.joinConfig.channelId = 'elsewhere';
    if (fault === 'unknown') r.guild.voiceStates.cache.set('c', { channelId: 'vc' });
    if (fault === 'crowded') for (let i = 1; i <= 7; i++) r.add('m' + i);
    if (fault === 'stream') r.conn.receiver.subscriptions.set('a', {});
    await r.start(fault === 'visitor' ? 'outsider' : 'a', fault === 'foreign' ? { guildId: 'other' } : {});
    assert.deepEqual(r.panels, [], fault);
    assert.deepEqual(r.events, []);
  }
});

test('no implicit consent from opening a session, no forged panel or replay, and a single veto closes', async () => {
  const r = rig();
  await r.start();
  await r.click('talk');
  await r.click('agree', 'b');
  await r.click('agree', 'outsider');
  for (const forged of [{ guildId: 'other' }, { channelId: 'bad' }, { message: { id: 'other' } }, { customId: 'hengs-talk:wrong:agree' }]) {
    await r.click('agree', 'a', forged);
  }
  await r.click('talk');
  await r.click('stop');
  await r.click('agree');
  await r.click('talk');
  await flush();
  assert.deepEqual(r.events, []);
  assert.deepEqual(r.panels.at(-1).components, []);
  assert.ok(r.replies.every(x => x.flags === 64));
  await r.start();
  await r.click('agree');
  assert.match(r.replies.at(-1).content, /ditutup/);
});

test('a failed acknowledgement or a late agreement after Stop cannot activate the mic', async () => {
  const r = rig();
  await r.start();
  await r.click('agree', 'a', { deferUpdate: async () => { throw Error('fixture'); } });
  await r.click('talk');
  assert.match(r.panels.at(-1).content, /0\/1 setuju/);
  const gate = Promise.withResolvers();
  const delayed = r.click('agree', 'a', { deferUpdate: () => gate.promise });
  await r.click('stop');
  gate.resolve();
  await delayed;
  await flush();
  assert.deepEqual(r.panels.at(-1).components, []);
  assert.deepEqual(r.events, []);
  assert.equal(r.conn.joinConfig.selfDeaf, true);
});

test('a spoken correction chain keeps its subject in three pairs without publishing a transcript', async () => {
  const r = rig();
  const lines = ['Susun latihan Orbit', 'ralat hari Rabu', 'maksudku hari Jumat', 'yang kedua aja', 'lebih singkat'];
  r.providers.transcribe = async () => lines.shift();
  await r.ready();
  for (let index = 0; index < 5; index++) await r.click('talk');
  const last = r.events.filter(e => e.q).at(-1);
  assert.deepEqual(last.history.filter(m => m.role === 'user').map(m => m.content),
    ['Susun latihan Orbit', 'maksudku hari Jumat', 'yang kedua aja']);
  assert.doesNotMatch(JSON.stringify(r.panels), /Orbit|Rabu|Jumat/);
  r.sessions.cancel();
});

test('only the requesting speaker is captured and follow-up context stays per speaker, never in controls', async () => {
  const r = rig();
  await r.ready();
  const stale = r.panels.at(-1).components[0].components[0].custom_id;
  await r.click('talk');
  await r.click('talk', 'a', { customId: stale });
  assert.match(r.replies.at(-1).content, /Belum/);
  await r.click('talk', 'b');
  await r.click('talk');
  const chats = r.events.filter(x => x.q);
  assert.deepEqual(chats[0].history, []);
  assert.deepEqual(chats[1].history.map(x => x.content), ['fixture-a', 'answer']);
  assert.deepEqual(r.events.filter(x => String(x).startsWith('capture')), ['capture-a', 'capture-a']);
  assert.equal(r.events.filter(x => x === 'play').length, 2);
  assert.equal(r.conn.joinConfig.selfMute, true);
  assert.equal(r.conn.joinConfig.selfDeaf, true);
  assert.doesNotMatch(JSON.stringify(r.panels), /fixture|answer/);
  assert.ok(r.panels.every(p => !p.allowedMentions.parse.length));
  r.sessions.cancel();
});

test('interrupt keeps consent, prior completed history and limits, without capturing a new utterance', async () => {
  const r = rig();
  await r.ready();
  await tap(r, 'Detail');
  assert.match(r.replies.at(-1).content, /aktivitas suara Discord/);
  await r.click('talk');
  const play = r.io.playStream;
  let lateCallback;
  r.io.playStream = async (_, conn, body, signal, check, cut) => {
    assert.equal(cut.speakerId, 'a');
    assert.equal(conn.receiver.subscriptions.size, 0);
    lateCallback = cut.onSpeech;
    r.guild.members.cache.get('a').voice.mute = true;
    cut.onSpeech();
    assert.equal(signal.aborted, false);
    r.guild.members.cache.get('a').voice.mute = false;
    cut.onSpeech();
    assert.equal(signal.aborted, true);
  };
  await r.click('talk');
  await flush();
  assert.match(r.panels.at(-1).content, /dipotong/);
  assert.equal(r.conn.joinConfig.selfDeaf, true);
  assert.equal(r.events.filter(e => e === 'capture-a').length, 2);
  assert.equal(r.events.filter(e => e === 'spent-a').length, 2);
  assert.deepEqual(r.logs, []);
  r.io.playStream = async (...args) => {
    lateCallback();
    assert.equal(args[3].aborted, false);
    await play(...args);
  };
  await r.click('talk');
  assert.deepEqual(r.events.filter(e => e.q).at(-1).history.map(m => m.content), ['fixture-a', 'answer']);
  await r.click('talk', 'b');
  assert.ok(!r.events.includes('capture-b'));
  assert.deepEqual(r.logs, []);
  assert.equal(r.events.filter(e => e === 'play').length, 2);
  r.sessions.cancel();
});

test('turn-scoped button rejects outsiders, replay and another participant and drops late provider replies', async () => {
  const r = rig();
  await r.ready();
  for (const n of [1, 2]) {
    const gate = Promise.withResolvers(), started = Promise.withResolvers();
    r.providers.answer = async (q, history, signal) => {
      assert.deepEqual(history, []);
      started.resolve(signal);
      return gate.promise;
    };
    const pending = r.click('talk');
    const signal = await started.promise;
    await flush();
    const button = r.panels.at(-1).components[0].components.find(b => b.label === 'Potong');
    assert.ok(button.custom_id.endsWith(':cut-' + n));
    await r.click('cut-' + n, 'b');
    await r.click('cut-' + n, 'other');
    await r.click('cut-' + n, 'a', { message: { id: 'old' } });
    await r.click('cut-' + (n - 1));
    assert.equal(signal.aborted, false);
    await r.click('cut-' + n);
    assert.equal(signal.aborted, true);
    await r.click('cut-' + n);
    await r.click('talk');
    assert.equal(r.events.filter(e => e === 'capture-a').length, n);
    gate.resolve({ text: 'late' });
    await pending;
    assert.match(r.panels.at(-1).content, /dipotong/);
    assert.ok(!r.panels.at(-1).components[0].components.some(b => b.label === 'Potong'));
    assert.ok(!r.events.includes('tts'));
  }
  assert.deepEqual(r.logs, []);
  r.sessions.cancel();
});

test('interrupt cannot defeat the turn limit or a full session stop', async () => {
  for (const end of ['cap', 'stop', 'roster']) {
    const r = rig();
    await r.ready();
    r.io.playStream = async (_, conn, body, signal, check, cut) => {
      if (end === 'roster') r.add('other');
      cut.onSpeech();
      if (end === 'stop') await r.click('stop');
      assert.equal(signal.aborted, true);
    };
    const count = end === 'cap' ? 6 : 1;
    for (let i = 0; i < count + 1; i++) await r.click('talk');
    await flush();
    assert.equal(r.events.filter(e => e === 'spent-a').length, count);
    assert.deepEqual(r.panels.at(-1).components, []);
    assert.equal(r.conn.joinConfig.selfMute, true);
  }
});

test('the original roster is binding during consent, recording, transcription, answer, synthesis and playback', async () => {
  for (const stage of ['capture', 'transcribe', 'answer', 'stream', 'playStream']) {
    const r = rig();
    await r.ready();
    const gate = Promise.withResolvers();
    const started = Promise.withResolvers();
    const target = Object.hasOwn(r.io, stage) ? r.io : r.providers;
    target[stage] = (...args) => { started.resolve(args.find(arg => arg instanceof AbortSignal)); return gate.promise; };
    const attempt = r.click('talk');
    const signal = await started.promise;
    await r.click('talk');
    assert.match(r.replies.at(-1).content, /Belum/);
    const newcomer = r.add('c');
    r.sessions.voiceState({ channelId: null }, newcomer.voice);
    assert.equal(signal.aborted, true, stage);
    const events = [...r.events];
    gate.resolve('late');
    await attempt;
    assert.deepEqual(r.events, events, stage);
    assert.equal(r.conn.joinConfig.selfDeaf, true);
    assert.equal(r.conn.joinConfig.selfMute, true);
    assert.deepEqual(r.panels.at(-1).components, []);
  }
});

test('a changed roster without a gateway callback is revalidated before the next provider', async () => {
  const r = rig();
  await r.ready();
  r.providers.transcribe = async () => { r.add('second'); return 'late'; };
  await r.click('talk');
  assert.deepEqual(r.events, ['spent-a', 'unmute', 'capture-a', 'mute']);
});

test('an incomplete streamed answer is not committed or synthesized again', async () => {
  const r = rig();
  await r.ready();
  const play = r.io.playStream;
  let turnSignal;
  r.io.playStream = async (_, conn, body, signal, check) => {
    check();
    turnSignal = signal;
    throw Error('partial');
  };
  await r.click('talk');
  assert.equal(turnSignal.aborted, true);
  assert.equal(r.events.filter(x => x === 'tts').length, 1);
  r.io.playStream = play;
  await r.click('talk');
  assert.deepEqual(r.events.filter(x => x.q).at(-1).history, []);
  r.sessions.cancel();
});

test('consent, live window, disconnection, manual stop and turn caps all expire controls', async () => {
  for (const action of ['consent', 'ttl', 'disconnect', 'stop', 'cap']) {
    const r = rig();
    if (action === 'consent') { await r.start(); r.tick(CONSENT_MS); await r.click('agree'); }
    else await r.ready();
    if (action === 'ttl') r.tick(SESSION_MS);
    if (action === 'disconnect') r.conn.emit('stateChange', null, { status: 'disconnected' });
    if (action === 'stop') await r.click('stop');
    if (action === 'cap') for (let i = 0; i < 6; i++) await r.click('talk');
    await r.click('talk');
    await flush();
    assert.deepEqual(r.panels.at(-1).components, [], action);
    assert.equal(r.events.filter(x => x === 'play').length, action === 'cap' ? 6 : 0);
    if (action === 'cap') {
      assert.match(r.panels.at(-1).content, /6 giliran/);
      assert.equal(r.conn.state.status, 'ready');
      assert.equal(r.conn.joinConfig.selfDeaf, true);
    }
  }
});

test('quota, mute and failed acknowledgement prevent capture, failed panel ends session', async () => {
  const r = rig();
  await r.ready();
  r.quota.allows = () => false;
  await r.click('talk');
  r.quota.allows = () => true;
  r.guild.members.cache.get('a').voice.mute = true;
  await r.click('talk');
  r.guild.members.cache.get('a').voice.mute = false;
  await r.click('talk', 'a', { deferUpdate: async () => { throw Error('private'); } });
  assert.deepEqual(r.events, []);
  r.panel.edit = async () => { throw Error('private'); };
  await r.click('talk');
  assert.deepEqual(r.events, ['spent-a', 'unmute', 'mute']);
  assert.doesNotMatch(JSON.stringify(r.logs), /private/);
});

test('a failed turn shows its stage without provider details, raw errors or automatic retry', async t => {
  for (const [step, message, code, hint] of [
    ['capture', 'private', 'CAPTURE', /Discord/],
    ['capture', 'VOICE_NO_AUDIO', 'NO_AUDIO', /mic/],
    ['capture', 'VOICE_TOO_SHORT', 'TOO_SHORT', /singkat/],
    ['transcribe', 'private', 'STT', /transkripsi/],
    ['answer', 'private', 'ANSWER', /jawaban/],
    ['stream', 'private', 'TTS', /suara/],
    ['stream', 'VOICE_TTS_LIMIT', 'TTS_LIMIT', /membatasi/],
    ['playStream', 'private', 'PLAYBACK', /diputar/],
  ]) {
    const r = rig();
    t.after(() => r.sessions.cancel());
    let calls = 0;
    (step in r.io ? r.io : r.providers)[step] = async () => { calls++; throw Error(message); };
    await r.ready();
    await r.click('talk');
    await flush();
    assert.equal(calls, 1);
    assert.deepEqual(r.logs, ['TURN_' + code + '_FAILED']);
    assert.match(r.panels.at(-1).content, hint);
    assert.doesNotMatch(JSON.stringify(r.panels), /private|VOICE_/);
    assert.equal(r.conn.joinConfig.selfDeaf, true);
    if (code === 'TTS_LIMIT') assert.deepEqual(r.panels.at(-1).components, []);
  }
});

test('TTS throttling silences the bot, blocks both modes without spending attempts and requires new consent', async t => {
  for (const delay of [undefined, 125000]) {
    const r = rig({ handsFreePolicy: fixturePolicy });
    t.after(() => r.sessions.cancel());
    await r.start();
    await tap(r, 'Cuma aku');
    await tap(r, 'Setuju Hands-Free');
    const old = control(r, 'Stop');
    r.providers.stream = async () => { throw Object.assign(Error('VOICE_TTS_LIMIT'), { retryAfterMs: delay }); };
    activity(r, 'a');
    await flush();
    assert.deepEqual(r.logs, ['TURN_TTS_LIMIT_FAILED']);
    assert.equal(r.conn.state.status, 'ready');
    assert.equal(r.conn.joinConfig.selfMute && r.conn.joinConfig.selfDeaf, true);
    assert.equal(r.conn.receiver.speaking.listenerCount('start'), 0);
    assert.deepEqual(r.panels.at(-1).components, []);
    assert.match(r.panels.at(-1).content, /Gemini.*<t:\d+:R>.*\/voice ngobrol/);
    const before = r.events.slice();
    r.tick((delay ?? 60_000) - 1);
    for (let n = 0; n < 7; n++) assert.match(await r.start('a', n % 2 ? auto : {}), /Gemini/);
    activity(r, 'a');
    assert.deepEqual(r.events, before);
    r.tick(1);
    assert.match(await r.start(), /Panel/);
    await r.click('old', 'a', { customId: old });
    activity(r, 'a');
    assert.deepEqual(r.events, before);
    assert.match(r.panels.at(-1).content, /0\/1 setuju/);
  }
});

test('solo warmup starts at consent without content or capture and survives a completed Puck turn', async t => {
  const seen = [];
  const r = rig({ handsFreePolicy: fixturePolicy, localSpeech: {
    prepare(...args) { seen.push(args); },
    speak() { assert.fail('Puck available'); }, close() {},
  } });
  t.after(() => r.sessions.cancel());
  r.add('c');
  await r.start('a', auto);
  await tap(r, 'Cuma aku');
  activity(r, 'a');
  assert.equal(seen.length, 0);
  await tap(r, 'Setuju Hands-Free');
  activity(r, 'c');
  assert.equal(seen.length, 1);
  assert.ok(seen[0][0] instanceof AbortSignal);
  assert.deepEqual(seen[0], [seen[0][0], 0]);
  assert.ok(!r.events.some(e => /capture|spent|stt|play/.test(e)));
  activity(r, 'a');
  await flush();
  assert.deepEqual(seen, [[seen[0][0], 0], [seen[0][0], 0]]);
  assert.equal(seen[0][0].aborted, false);
  assert.deepEqual(r.logs, []);
  assert.ok(r.events.includes('play'));
  await tap(r, 'Stop', 'c');
  assert.equal(seen[0][0].aborted, true);
});

test('group warmup waits for every consent, ignores duplicate taps and stops on roster change', async t => {
  for (const options of [auto, {}]) {
    const seen = [];
    const r = rig({ handsFreePolicy: fixturePolicy, localSpeech: {
      prepare(signal) { seen.push(signal); }, close() {},
    } });
    t.after(() => r.sessions.cancel());
    r.add('c');
    await r.start('a', options);
    const accept = options === auto ? 'Setuju Hands-Free' : 'Saya setuju';
    await tap(r, accept);
    await tap(r, accept);
    await tap(r, accept, 'c', { channelId: 'other' });
    assert.deepEqual(seen, []);
    await tap(r, accept, 'c');
    assert.equal(seen.length, 1);
    assert.equal(seen[0].aborted, false);
    r.sessions.voiceState({ channelId: null }, r.add('other').voice);
    assert.equal(seen[0].aborted, true);
  }
});

test('a throwing or rejected warmup does not block Puck or log private errors', async t => {
  for (const prepare of [() => { throw Error('secret'); }, async () => { throw Error('secret'); }]) {
    const r = rig({ localSpeech: { prepare, close() {} } });
    t.after(() => r.sessions.cancel());
    await r.ready();
    await r.click('talk');
    assert.ok(r.events.includes('play'));
    assert.deepEqual(r.logs, ['LOCAL_TTS_PREPARE_FAILED', 'LOCAL_TTS_PREPARE_FAILED']);
  }
});

test('game delivery reaches the local fallback while Puck and the next turn see original text', async t => {
  const requests = [], history = [];
  const answer = { text: 'Tunggu cooldown dulu.', delivery: 'game' };
  const r = rig({ localSpeech: {
    async speak(text, signal, delivery) {
      signal.throwIfAborted();
      requests.push([text, delivery]);
      return 'local';
    },
    close() {},
  } });
  t.after(() => r.sessions.cancel());
  r.providers.answer = async (_, prior) => { history.push(prior); return answer; };
  r.providers.stream = async input => {
    assert.deepEqual(input, answer);
    throw Error('VOICE_TTS_LIMIT');
  };
  await r.ready();
  await r.click('talk');
  await r.click('talk');
  assert.deepEqual(requests, [['Tunggu cooldown dulu.', 'game'], ['Tunggu cooldown dulu.', 'game']]);
  assert.equal(history[1].at(-1).content, 'Tunggu cooldown dulu.');
});

test('one Gemini refusal switches solo Hands-Free to local speech, skips cooldown and returns to Puck', async t => {
  const played = [], requests = [];
  let calls = 0, closes = 0;
  const r = rig({ handsFreePolicy: fixturePolicy, localSpeech: {
    async speak(text, signal) { signal.throwIfAborted(); requests.push(text); return 'local'; },
    close() { closes++; },
  } });
  t.after(() => r.sessions.cancel());
  r.add('c');
  r.providers.stream = async () => {
    if (++calls === 1) throw Object.assign(Error('VOICE_TTS_LIMIT'), { retryAfterMs: 125000 });
    return 'puck';
  };
  r.io.playStream = async (_, conn, body, signal, check) => { check(); played.push(body); };
  await r.start('a', auto);
  assert.match(r.panels.at(-1).content, /suara lokal/);
  assert.ok(r.panels.at(-1).content.length <= 400);
  await tap(r, 'Cuma aku');
  await tap(r, 'Detail');
  assert.match(r.replies.at(-1).content, /server sendiri/);
  activity(r, 'a');
  await tap(r, 'Setuju Hands-Free');
  activity(r, 'c');
  assert.equal(calls, 0);
  assert.deepEqual(requests, []);
  activity(r, 'a');
  await flush();
  assert.match(r.panels.at(-1).content, /Balasan terakhir memakai suara lokal/);
  r.tick(124999);
  activity(r, 'a');
  await flush();
  assert.equal(calls, 1);
  r.tick(1);
  activity(r, 'a');
  await flush();
  assert.equal(calls, 2);
  assert.deepEqual(played, ['local', 'local', 'puck']);
  assert.deepEqual(requests, ['answer', 'answer']);
  assert.deepEqual(r.logs, ['TTS_LIMIT_LOCAL', 'TURN_LOCAL_TTS_PLAYED', 'TURN_LOCAL_TTS_PLAYED']);
  assert.deepEqual(r.events.filter(e => e.history).map(e => e.history.length), [0, 2, 4]);
  assert.equal(r.events.filter(e => e === 'spent-a').length, 3);
  assert.ok(!r.events.includes('capture-c'));
  assert.doesNotMatch(r.panels.at(-1).content, /suara lokal/);
  await tap(r, 'Stop', 'c');
  assert.equal(closes, 1);
});

test('only the remaining backoff crosses sessions and preparing alone never spends a turn', async t => {
  const delays = [];
  const r = rig({ localSpeech: {
    prepare(_, ms) { delays.push(ms); }, async speak() { return 'local'; }, close() {},
  } });
  t.after(() => r.sessions.cancel());
  r.providers.stream = async () => { throw Object.assign(Error('VOICE_TTS_LIMIT'), { retryAfterMs: 60000 }); };
  await r.ready();
  await r.click('talk');
  await tap(r, 'Stop');
  r.tick(12000);
  await r.start();
  await tap(r, 'Saya setuju');
  assert.deepEqual(delays, [0, 0, 48000]);
  assert.equal(r.events.filter(e => e === 'spent-a').length, 1);
  assert.equal(r.events.filter(e => e === 'capture-a').length, 1);
});

test('no local replay for non-limit TTS failures, upstream limits or an interrupted Gemini stream', async t => {
  for (const [step, error, code] of [
    ['transcribe', 'VOICE_TTS_LIMIT', 'STT'], ['answer', 'VOICE_TTS_LIMIT', 'ANSWER'],
    ['stream', '429', 'TTS'], ['stream', 'VOICE_PROVIDER_FAILED', 'TTS'],
    ['playStream', 'VOICE_TTS_LIMIT', 'PLAYBACK'],
  ]) {
    let calls = 0;
    const r = rig({ localSpeech: { speak() { calls++; }, close() {} } });
    t.after(() => r.sessions.cancel());
    (step in r.io ? r.io : r.providers)[step] = async () => { throw Error(error); };
    await r.ready();
    await r.click('talk');
    assert.equal(calls, 0);
    assert.deepEqual(r.logs, ['TURN_' + code + '_FAILED']);
  }
});

test('a local failure closes and mutes once, rejects new sessions until backoff, hides diagnostics', async t => {
  const r = rig({ localSpeech: { speak() { throw Error('sensitive'); }, close() {} } });
  t.after(() => r.sessions.cancel());
  r.providers.stream = async () => { throw Error('VOICE_TTS_LIMIT'); };
  await r.ready();
  await r.click('talk');
  await flush();
  assert.deepEqual(r.logs, ['TTS_LIMIT_LOCAL', 'TURN_LOCAL_TTS_FAILED']);
  assert.equal(r.conn.joinConfig.selfMute && r.conn.joinConfig.selfDeaf, true);
  assert.ok(!r.events.includes('play'));
  assert.doesNotMatch(JSON.stringify(r.panels), /sensitive|fixture-|answer/);
  assert.match(r.panels.at(-1).content, /cadangan.*Gemini/);
  r.tick(59999);
  assert.match(await r.start(), /cadangan/);
  r.tick(1);
  assert.match(await r.start(), /Panel/);
  assert.match(r.panels.at(-1).content, /0\/1 setuju/);
});

test('Stop, Potong, disconnect and roster changes invalidate late local speech before playback', async t => {
  for (const action of ['Stop', 'Potong', 'disconnect', 'roster']) {
    let finish, active;
    const r = rig({ localSpeech: {
      speak(text, signal) { active = signal; return new Promise(resolve => { finish = resolve; }); },
      close() {},
    } });
    t.after(() => r.sessions.cancel());
    r.providers.stream = async () => { throw Error('VOICE_TTS_LIMIT'); };
    await r.ready();
    const turn = r.click('talk');
    await flush();
    assert.equal(active.aborted, false);
    if (action === 'roster') r.sessions.voiceState({ channelId: null }, r.add('c').voice);
    else if (action === 'disconnect') r.conn.destroy();
    else await tap(r, action);
    assert.equal(active.aborted, true);
    finish('late');
    await turn;
    assert.ok(!r.events.includes('play'));
    assert.deepEqual(r.logs, ['TTS_LIMIT_LOCAL']);
    if (action === 'Potong') {
      assert.match(r.panels.at(-1).content, /dipotong/);
      r.tick(60000);
      r.providers.stream = async () => 'puck';
      await r.click('talk');
      assert.deepEqual(r.events.filter(e => e.history).at(-1).history, []);
    }
  }
});

test('session timeout closes the mic without leaving an occupied voice room', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const r = await automatic();
  r.tick(SESSION_MS);
  t.mock.timers.tick(SESSION_MS);
  await flush();
  assert.equal(r.conn.state.status, 'ready');
  assert.equal(r.conn.joinConfig.selfMute && r.conn.joinConfig.selfDeaf, true);
  assert.match(r.panels.at(-1).content, /5 menit.*\/voice ngobrol/);
});

test('a voice provider failure cannot reach playback or history and restores silent presence', async () => {
  const r = rig();
  await r.ready();
  const stream = r.providers.stream;
  r.providers.stream = async () => { throw Error('private'); };
  await r.click('talk');
  assert.equal(r.events.at(-1), 'mute');
  assert.equal(r.events.includes('play'), false);
  r.providers.stream = stream;
  await r.click('talk');
  assert.deepEqual(r.events.filter(x => x.q).at(-1).history, []);
  assert.deepEqual(r.logs, ['TURN_TTS_FAILED']);
});

test('a participant reset, lost permission or removed panel stops an active session without external effects', async () => {
  for (const reason of ['participant', 'permission', 'panel']) {
    const r = rig();
    await r.ready();
    r.sessions.reset('other', 'a');
    r.sessions.reset('home', 'outsider');
    r.sessions.removed({ id: 'other' });
    await flush();
    assert.ok(r.panels.at(-1).components.length);
    if (reason === 'participant') r.sessions.reset('home', 'a');
    if (reason === 'panel') r.sessions.removed(r.panel);
    if (reason === 'permission') {
      r.guild.members.me.denied = true;
      r.sessions.recheck({ guild: r.guild });
    }
    await r.click('talk');
    await flush();
    assert.deepEqual(r.panels.at(-1).components, []);
    assert.deepEqual(r.events, []);
  }
});
