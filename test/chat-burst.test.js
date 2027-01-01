'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createChatBursts, answerBurst, QUIET_MS, MAX_MS } = require('../src/chat-burst');
const { createVoiceResponder } = require('../src/voice-call');

function rig() {
  let time = 50, seq = 0;
  const timers = new Set();
  const collect = createChatBursts({
    home: 'home', now: () => time,
    schedule(run, ms) { const timer = { run, at: time + ms }; timers.add(timer); return timer; },
    unschedule: timer => timers.delete(timer),
  });
  function advance(ms) {
    time += ms;
    for (const t of [...timers]) if (time >= t.at && timers.delete(t)) t.run();
  }
  const channel = (id, name, type = 0) => ({ id, guildId: 'home', type, name,
    permissionsFor: who => ({ has: () => !who.denied }) });
  const chat = channel('main', '🤖・tanya-hengs'), vc = channel('vc', 'Lounge', 2);
  const commands = channel('commands', 'bot-commands');
  const other = channel('other', 'tanya-hengs');
  const member = (id, bot = false) => ({ id, user: { id, bot }, voice: { channel: vc, channelId: bot ? null : vc.id } });
  const a = member('a'), b = member('b'), me = member('123', true);
  const guild = { id: 'home', members: { me, cache: new Map([[a.id, a], [b.id, b]]) },
    channels: { cache: new Map([chat, vc, commands, other].map(c => [c.id, c])) },
    voiceStates: { cache: new Map([[a.id, { id: a.id, channelId: vc.id, member: a }]]) } };
  const inputs = [], replies = [], calls = [], charges = [];
  const deps = { agent: { buildConversationKey: (g, u) => g + ':' + u,
    async chat(text, key, ctx) { inputs.push({ text, key, ctx }); return 'answer'; } },
    admit: msg => { charges.push(msg.author.id); return true; },
    voice: createVoiceResponder(({ action }) => calls.push(action), { start: () => calls.push('consent') },
      { home: 'home', complete: () => assert.fail('no intent provider'), quota: { allows: () => true, spend: () => {} } }) };
  function msg(text, { who = a, room = chat, direct = false, ...patch } = {}) {
    return { id: 'm' + ++seq, guild, guildId: guild.id, channel: room, channelId: room.id, member: who, author: who.user,
      content: (direct ? '<@123> ' : '') + text, mentions: { users: new Set(direct ? [me.id] : []) },
      reply: async body => { replies.push(body); return { id: 'panel' }; },
      react: async () => assert.fail('no unsolicited reactions'), ...patch };
  }
  const begin = m => collect.begin(m, me.id);
  function send(text, options) {
    const m = msg(text, options);
    const ticket = begin(m);
    if (!ticket) return undefined;
    const work = ticket.approve();
    return work ? work.then(async batch => {
      if (!batch || batch.single) return batch;
      await answerBurst(m, batch, deps);
      return 'combined';
    }) : null;
  }
  return { collect, timers, advance, chat, vc, commands, other, guild, a, b, me, inputs, replies, calls, charges,
    deps, msg, begin, send, ask: (text, opts) => send(text, { direct: true, ...opts }) };
}

test('quick greetings, complete questions and open fragments use distinct quiet windows', async () => {
  for (const [text, delay] of [['oi', 500], ['Halooo!', 500], ['Gimana cara belajar SQL?', 900],
    ['jelaskan fungsi indeks', 1500], ['gw mau tanya', 2500], ['tolong jelasin', 2500], ['', 2500]]) {
    const r = rig();
    const pending = r.ask(text);
    r.advance(delay - 1);
    assert.equal(r.timers.size, 1, text);
    r.advance(1);
    assert.equal(r.timers.size, 0, text);
    assert.deepEqual(await pending, { single: true });
  }
});

test('a quick greeting can still become one question, and never absorbs a late or unrelated message', async () => {
  const r = rig();
  const done = r.ask('oi');
  r.advance(420);
  r.send('tolong jelasin');
  r.advance(2200);
  r.send('fungsi indeks');
  r.advance(QUIET_MS);
  await done;
  assert.deepEqual(r.inputs.map(i => i.text), ['oi\ntolong jelasin\nfungsi indeks']);
  const late = r.ask('oi', { createdTimestamp: 100 });
  assert.equal(r.send('tolong jelasin', { createdTimestamp: 700 }), undefined);
  assert.deepEqual(await late, { single: true });
  const hello = r.ask('oi');
  assert.equal(r.send('bro jadi mabar?'), undefined);
  r.advance(500);
  assert.deepEqual(await hello, { single: true });
  assert.equal(r.inputs.length, 1);
});

test('shorter timers never skip moderation or accept plain continuations while moderation lags', async () => {
  for (const result of ['accept', 'block', 'timeout']) {
    const r = rig();
    const first = r.begin(r.msg('oi', { direct: true }));
    r.advance(600);
    assert.equal(r.send('tolong jelasin'), undefined);
    if (result === 'block') first.cancel();
    if (result === 'timeout') r.advance(QUIET_MS);
    assert.deepEqual(await first.approve(), result === 'accept' ? { single: true } : null);
    assert.equal(r.timers.size, 0);
  }
});

test('a bare call and a greeting stay local when merged, even in the AI room', async () => {
  for (const key of ['chat', 'commands', 'vc']) {
    const r = rig(), room = r[key];
    const first = r.ask('', { room });
    r.ask('oi', { room });
    r.advance(QUIET_MS);
    assert.equal(await first, 'combined');
    assert.match(r.replies[0].content, /oi/i);
    assert.deepEqual([r.inputs, r.charges, r.calls], [[], [], []]);
  }
});

test('slow approval cannot clear a newer question or reply to a removed greeting', async () => {
  const r = rig();
  const msg = r.msg('oi', { direct: true });
  const stale = r.begin(msg);
  r.advance(510);
  const next = r.ask('tolong jelasin');
  r.collect.removed(msg);
  assert.equal(await stale.approve(), null);
  r.send('cara kerja indeks');
  r.advance(QUIET_MS);
  assert.equal(await next, 'combined');
  assert.equal(r.inputs[0].text, 'tolong jelasin\ncara kerja indeks');
});

test('one mention collects only related plain continuations, charges once and replies after quiet', async () => {
  const r = rig();
  const done = r.ask('tolong jelasin');
  r.advance(1750);
  assert.equal(r.send('apa itu overfitting'), null);
  r.advance(1400);
  assert.equal(r.send('sama underfitting'), null);
  r.advance(1100);
  assert.equal(r.send('pakai contoh sederhana'), null);
  r.advance(QUIET_MS - 1);
  assert.deepEqual([r.inputs, r.replies, r.charges], [[], [], []]);
  r.advance(1);
  assert.equal(await done, 'combined');
  assert.equal(r.inputs[0].text, 'tolong jelasin\napa itu overfitting\nsama underfitting\npakai contoh sederhana');
  assert.equal(r.inputs[0].ctx.channelId, 'main');
  assert.equal(r.inputs[0].ctx.visibility, 'shared');
  assert.deepEqual(r.charges, ['a']);
  assert.equal(r.replies.length, 1);
  assert.deepEqual(r.replies[0].allowedMentions, { parse: [], repliedUser: false });
  assert.equal(r.send('pakai contoh lagi'), undefined);
  assert.equal(r.timers.size, 0);
});

test('interleaved speakers, threads and other rooms never share prompts or an open window', async () => {
  const r = rig();
  const one = r.ask('jelasin Orbit');
  assert.equal(r.send('yang kedua', { who: r.b }), undefined);
  assert.equal(r.send('yang ketiga', { room: r.other }), undefined);
  const two = r.ask('bahas Neo', { who: r.b });
  const three = r.ask('bahas Solar', { room: r.other });
  r.send('versi singkat', { who: r.b });
  r.send('yang terbaru', { room: r.other });
  r.send('maksud gw Orbit klasik');
  r.advance(QUIET_MS);
  await Promise.all([one, two, three]);
  assert.deepEqual(r.inputs.map(x => [x.key, x.ctx.channelId, x.text]).sort(), [
    ['home:a', 'main', 'jelasin Orbit\nmaksud gw Orbit klasik'],
    ['home:a', 'other', 'bahas Solar\nyang terbaru'],
    ['home:b', 'main', 'bahas Neo\nversi singkat'],
  ]);
  assert.equal(r.send('yang lain', { room: { ...r.chat, type: 11 } }), undefined);
});

test('even after an incomplete opener, peer chatter cannot fill a missing subject', async () => {
  for (const side of ['Raka udah masuk?', 'yang lain ikut gak?', 'sama siapa?', 'kamu sudah makan?', 'eh balik lobby dulu',
    'Budi, jadi main?', 'besok jadi ketemu?', 'saya duluan ya', 'invite dong', 'oke sip', 'yuk makan']) {
    const r = rig();
    const work = r.ask('tolong jelasin');
    assert.equal(r.send(side), undefined, side);
    r.advance(QUIET_MS);
    assert.deepEqual(await work, { single: true });
    assert.deepEqual(r.inputs, []);
  }
});

test('an aside closes the continuation window, so even a plausible later fragment stays out', async () => {
  for (const aside of ['eh bro lu udah makan?', 'gue otw ya', 'wkwkwk', 'kalian jadi mabar?', 'tadi menang gak?',
    'hai guys', 'Raka, lu jadi ikut?', 'ok', 'makasih', 'besok aku libur', 'gw lagi di jalan', 'ke lobby dong',
    'cuy invite dong', 'aku ikut juga', 'aku tadi kalah', 'bawa payung ya', 'gas', '👍']) {
    const r = rig();
    const first = r.ask('jelaskan basis data');
    r.send('untuk pemula');
    assert.equal(r.send(aside), undefined, aside);
    assert.equal(r.send('versi panjang'), undefined, aside);
    r.advance(QUIET_MS);
    await first;
    assert.deepEqual(r.inputs.map(i => i.text), ['jelaskan basis data\nuntuk pemula'], aside);
    assert.equal(r.replies.length, 1);
  }
});

test('reply to another person, mentions, files, sensitive and unrelated traffic never become continuations', async () => {
  for (const patch of [
    { reference: { messageId: 'other', channelId: 'main' }, mentions: { repliedUser: { id: 'b' } } },
    { reference: { messageId: 'unknown', channelId: 'main' } },
    { mentions: { roles: new Set(['role']) } }, { mentions: { everyone: true } },
    { content: '<@456> kasih contoh' }, { content: 'buat password fiktif' }, { content: 'contohnya https://example.org' },
    { attachments: { size: 1 } }, { stickers: { size: 1 } }, { messageSnapshots: { size: 1 } }, { poll: {} },
  ]) {
    const r = rig();
    const first = r.ask('bantu jelasin');
    assert.equal(r.send('dengan contoh', patch), undefined);
    r.advance(QUIET_MS);
    assert.deepEqual(await first, { single: true });
    assert.deepEqual([r.inputs, r.replies], [[], []]);
  }
});

test('a mention, normal bot reply or bare call can start, no bot or unintended surface does', async () => {
  const r = rig();
  for (const patch of [{ guildId: 'elsewhere' }, { author: { id: 'a', bot: true } }, { system: true },
    { attachments: { size: 1 } }, { content: '/hengs reset' }, { room: { ...r.chat, type: 11 } },
    ...['hasil-scrim', 'ngobrol', 'bot-settings', 'member-achievements'].map(name => ({ room: { ...r.chat, name } }))]) {
    assert.equal(r.ask('tolong', patch), undefined);
  }
  assert.equal(r.send('tolong jelaskan'), undefined);
  const first = r.send('bisa jelasin', { reference: { messageId: 'botmsg', channelId: 'main' }, mentions: { repliedUser: r.me } });
  r.send('machine learning');
  r.advance(QUIET_MS);
  await first;
  const second = r.ask('');
  r.send('gw mau tanya');
  r.ask('tentang gitar');
  r.advance(QUIET_MS);
  await second;
  assert.deepEqual(r.inputs.map(x => x.text), ['bisa jelasin\nmachine learning', 'gw mau tanya\ntentang gitar']);
});

test('a hard deadline and length caps cannot be bypassed by more fragments or duplicates', async () => {
  const r = rig();
  const done = r.ask('bantu');
  for (let i = 0; i < 3; i++) { r.advance(2200); r.ask('lanjut ' + i); }
  r.advance(MAX_MS - 6600);
  await done;
  assert.equal(r.inputs.length, 1);
  assert.equal(r.send('yang terbaru'), undefined);
  for (const input of [['a'.repeat(1000), 'b'.repeat(950)], Array(6).fill('bagian')]) {
    const t = rig();
    const pending = t.ask(input[0]);
    for (const s of input.slice(1)) t.ask(s);
    t.advance(QUIET_MS);
    await pending;
    assert.equal(t.inputs.length, 0);
    assert.match(t.replies[0].content, /5 bagian/);
  }
  const single = r.msg('satu', { direct: true });
  const wait = r.begin(single).approve();
  assert.equal(r.begin(single).approve(), null);
  r.advance(QUIET_MS);
  assert.deepEqual(await wait, { single: true });
  assert.equal(r.begin(single).approve(), null);
});

test('a delayed gateway replay cannot silently reopen an old collection window', async () => {
  for (const sent of [50, 100 + QUIET_MS, 100 + MAX_MS]) {
    const r = rig();
    const first = r.ask('jelasin', { createdTimestamp: 100 });
    assert.equal(r.send('contoh singkat', { createdTimestamp: sent }), undefined);
    assert.deepEqual(await first, { single: true });
    assert.deepEqual(r.inputs, []);
  }
});

test('out-of-order moderation cannot reorder parts and one rejection cancels the whole turn', async () => {
  for (const result of ['pass', 'blocked', 'waiting']) {
    const r = rig();
    const first = r.begin(r.msg('jelasin', { direct: true }));
    const next = r.begin(r.msg('topik graf'));
    if (result === 'pass') next.approve();
    if (result === 'blocked') next.cancel();
    const wait = first.approve();
    r.advance(QUIET_MS);
    const batch = await wait;
    if (result === 'pass') {
      assert.equal(batch.text, 'jelasin\ntopik graf');
      batch.done();
    } else assert.equal(batch, null);
  }
});

test('delete, reset, change of access, voice movement and disconnect prevent dispatch', async () => {
  for (const reason of ['delete', 'reset', 'leave', 'rename', 'bot', 'access', 'disconnect', 'moved', 'cancel']) {
    const r = rig();
    const room = reason === 'moved' ? r.vc : r.chat;
    const first = r.ask('bahas strategi', { room });
    const part = r.msg('untuk pemula', { room });
    r.begin(part).approve();
    if (reason === 'delete') r.collect.removed({ id: part.id });
    if (reason === 'reset') r.collect.reset('home', 'a');
    if (reason === 'leave') r.guild.members.cache.delete('a');
    if (reason === 'rename') room.name = 'ngobrol';
    if (reason === 'bot') r.me.denied = true;
    if (reason === 'access') r.a.denied = true;
    if (reason === 'disconnect') r.collect.cancel();
    if (reason === 'moved') r.collect.moved({ channelId: room.id }, { id: 'a', guild: r.guild, channelId: null });
    if (reason === 'cancel') r.send('gak jadi');
    r.advance(QUIET_MS);
    assert.equal(await first, null, reason);
    assert.deepEqual([r.calls, r.inputs, r.replies], [[], [], []], reason);
  }
});

test('voice phrases split across messages only offer local buttons, including in tanya-hengs', async () => {
  for (const label of ['vc', 'commands', 'chat']) {
    const r = rig(), room = r[label];
    const work = r.ask('sini masuk', { room });
    r.send('vc', { room });
    r.send('gw mau ngobrol', { room });
    r.advance(QUIET_MS);
    await work;
    assert.equal(r.replies.length, 1);
    assert.match(r.replies[0].components[0].components[0].custom_id, /:join-talk$/);
    assert.deepEqual([r.calls, r.inputs, r.charges], [[], [], []]);
  }
});

test('an indirect split invitation can suggest a conversation locally but cannot start one', async () => {
  for (const label of ['vc', 'commands', 'chat']) {
    const r = rig(), room = r[label];
    const work = r.ask('bisa mampir ke vc', { room });
    r.send('sekalian ngobrol bareng?', { room });
    r.advance(QUIET_MS);
    await work;
    assert.equal(r.replies.length, 1);
    assert.match(r.replies[0].components?.[0].components[0].custom_id || '', /:join-talk$/);
    assert.deepEqual([r.calls, r.inputs, r.charges], [[], [], []]);
  }
});

test('split DC means Discord, a retraction while waiting cannot trigger the earlier invitation', async () => {
  const r = rig();
  const opts = { room: r.vc };
  const work = r.ask('masuk', opts);
  r.send('dc', opts);
  r.send('gw mau ngobrol', opts);
  r.advance(QUIET_MS);
  await work;
  assert.match(r.replies[0].components[0].components[0].custom_id, /:join-talk$/);
  for (const text of ['eh jangan', 'nggak usah masuk', 'gajadi', 'batal deh', 'jangan dulu']) {
    const first = r.ask('masuk vc', opts);
    r.send(text, opts);
    r.advance(QUIET_MS);
    assert.equal(await first, null, text);
  }
  assert.deepEqual([r.calls, r.inputs], [[], []]);
});

test('local rooms and assembled operations or secrets never invoke AI or an operation', async () => {
  for (const [label, one, two] of [['commands', 'bantu', 'rancang strategi'], ['vc', 'bantu', 'jelaskan ini'],
    ['chat', 'bikin', 'pengumuman latihan'], ['chat', 'tolong catat', 'beli susu'], ['chat', 'pass', 'word fiktif']]) {
    const r = rig(), room = r[label];
    const work = r.ask(one, { room });
    r.ask(two, { room });
    r.advance(QUIET_MS);
    await work;
    assert.deepEqual([r.inputs, r.calls, r.charges], [[], [], []], label + ' ' + one);
    assert.equal(r.replies.length, 1);
  }
});

test('quota and cancellation during typing or inference suppress downstream work', async () => {
  for (const stage of ['quota', 'typing', 'answer']) {
    const r = rig();
    if (stage === 'quota') r.deps.admit = () => false;
    if (stage === 'typing') r.chat.sendTyping = async () => r.collect.reset('home', 'a');
    if (stage === 'answer') r.deps.agent.chat = async (_, __, ctx) => {
      r.collect.reset('home', 'a');
      assert.equal(ctx.current(), false);
      return 'never shown';
    };
    const work = r.ask('jelasin');
    r.send('fungsi hash');
    r.advance(QUIET_MS);
    await work;
    assert.deepEqual([r.replies, r.inputs], [[], []]);
  }
});
