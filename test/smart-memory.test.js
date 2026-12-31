'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { classify } = require('../src/adaptive-persona');
const { describe, guidance, validPreferences } = require('../src/smart-memory/preferences');
const { createPreviews, TTL } = require('../src/smart-memory/preview');
const { MessageFlags } = require('discord.js');
const { createSmartMemory } = require('../src/smart-memory/service');
const { createPreferenceStore, FILE } = require('../src/smart-memory/store');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const casual = { style: 'casual', length: 'detailed', approach: 'example' };
const polite = { style: 'polite', length: 'brief', approach: 'direct' };
test('only reviewed preferences influence wording and no prompt data becomes an instruction', () => {
  const state = classify('apa itu tabel');
  assert.equal(describe(casual), 'Santai · Rinci · Contoh dulu');
  assert.match(guidance(casual, state), /santai.*rinci.*contoh/);
  assert.match(guidance(polite, state), /sopan.*singkat.*inti/);
  assert.doesNotMatch(guidance({ ...casual, extra: 'PRIVATE' }, state), /PRIVATE/);
  for (const style of ['__proto__', ['casual'], 'constructor', 'arbitrary text']) {
    const p = { ...casual, style };
    assert.equal(validPreferences(p), false);
    assert.equal(guidance(p, state), '');
    assert.throws(() => describe(p));
  }
});

test('a direct request or a sensitive correction overrides saved defaults', () => {
  assert.equal(guidance(casual, classify('saya mau jawaban singkat')), '');
  for (const text of ['aku takut', 'aku cuma mau curhat', 'ralat jawabannya']) {
    assert.equal(guidance(casual, classify(text)), '');
  }
  assert.doesNotMatch(guidance(polite, classify('bro lebih detail')), /singkat|sopan/);
});

function request(member = 'a') {
  return { guildId: 'home', user: { id: member }, channelId: 'c', async reply(data) { this.data = data; } };
}

test('a private preview binds one actor, guild, channel and action, never someone else’s changes', async () => {
  const p = createPreviews();
  const a = request(), b = request('b');
  await p.preview(a, casual);
  await p.preview(b, polite);
  assert.equal(a.data.flags, MessageFlags.Ephemeral);
  const customId = a.data.components[0].components[0].custom_id;
  for (const other of [b, { ...a, guildId: 'other' }, { ...a, channelId: 'other' }, { ...a, user: { id: 'a', bot: true } }]) {
    assert.equal(p.consume({ ...other, customId }), null);
  }
  assert.equal(p.consume({ ...a, customId: customId + ':yes' }), null);
  assert.deepEqual(p.consume({ ...a, customId }), { confirmed: true, value: casual });
  assert.equal(p.consume({ ...a, customId }), null);
  assert.deepEqual(p.consume({ ...b, customId: b.data.components[0].components[1].custom_id }), { confirmed: false, value: polite });
});

test('superseded, cancelled, expired, reset and failed previews cannot be reused', async () => {
  let now = 100;
  const p = createPreviews({ now: () => now });
  const a = request();
  const yes = () => ({ ...a, customId: a.data.components[0].components[0].custom_id });
  await p.preview(a, casual);
  const original = yes();
  await p.preview(a, null);
  assert.equal(p.consume(original), null);
  now += TTL;
  assert.equal(p.consume(yes()), null);
  await p.preview(a, casual);
  p.clear(a.guildId, a.user.id);
  assert.equal(p.consume(yes()), null);
  await p.preview(a, null);
  assert.equal(p.consume({ ...a, customId: a.data.components[0].components[1].custom_id }).confirmed, false);
  assert.equal(p.consume(yes()), null);
  a.reply = async data => { a.data = data; throw Error('fixture'); };
  await assert.rejects(p.preview(a, casual));
  assert.equal(p.consume(yes()), null);
});

const home = '1'.repeat(18), first = '2'.repeat(18), second = '3'.repeat(18);
function service(limit = 10, options = {}) {
  const cleared = [];
  const agent = {
    buildConversationKey: (guild, id) => guild + ':' + id,
    preferencesChanged(key) { cleared.push(key); },
    privatePreferenceHints: key => key === home + ':' + first ? { ...casual, voice: true, unexpected: 'PRIVATE' } : {},
  };
  return { ...createSmartMemory({ home, agent, limit, profiles: new Map(), ...options }), cleared };
}

async function open(s, id, fields = {}, guild = home) {
  const i = { ...request(id), guildId: guild, options: {
    getString: key => fields[key] ?? null, getBoolean: key => fields[key] ?? null } };
  await s.command(i);
  assert.equal(i.data.flags, MessageFlags.Ephemeral);
  return i;
}

function click(s, interaction, index = 0, props = {}) {
  return s.button({ ...interaction, customId: interaction.data.components[0].components[index].custom_id,
    async deferUpdate() {}, async editReply(p) { interaction.edited = p; },
    async followUp(p) { interaction.followed = p; }, ...props });
}

test('private suggestion is opt-in and confirmed, no raw input, no cross-account read, write or delete', async () => {
  const s = service();
  const a = await open(s, first, { aksi: 'suggest' });
  assert.doesNotMatch(a.data.content, /PRIVATE/);
  assert.equal(s.get(home, first), undefined);
  await click(s, a, 0, { user: { id: second } });
  assert.equal(a.followed.flags, MessageFlags.Ephemeral);
  assert.equal(s.get(home, first), undefined);
  await click(s, a);
  assert.deepEqual(s.get(home, first), { ...casual, voice: false });
  assert.equal(s.forVoice(home, first), undefined);
  assert.deepEqual(a.edited.components, []);
  await click(s, a);
  assert.equal(s.cleared.length, 1);
  const b = await open(s, second, { gaya: 'polite', panjang: 'brief', cara: 'direct' });
  assert.equal(s.get(home, second), undefined);
  await click(s, b);
  assert.deepEqual(s.get(home, second), { ...polite, voice: false });
  assert.equal(s.get(second, first), undefined);
  assert.doesNotMatch((await open(s, second)).data.content, /Santai/);
  const forget = await open(s, first, { aksi: 'forget' });
  await click(s, forget, 1);
  assert.deepEqual(s.get(home, first), { ...casual, voice: false });
  await click(s, await open(s, first, { aksi: 'forget' }));
  assert.equal(s.get(home, first), undefined);
  assert.deepEqual(s.get(home, second), { ...polite, voice: false });
  assert.deepEqual(s.cleared, [home + ':' + first, home + ':' + second, home + ':' + first]);
});

test('forged scope, malformed preference, no hint and old preview after a reset cannot save', async () => {
  const s = service();
  for (const i of [await open(s, second, { aksi: 'suggest' }), await open(s, first, { gaya: 'other' }),
    await open(s, first, { gaya: 'casual' }, second), await open(s, first, { aksi: 'forget', cara: 'direct' })]) {
    assert.equal(i.data.components, undefined);
  }
  const a = await open(s, first, { gaya: 'polite' });
  await assert.rejects(click(s, a, 0, { deferUpdate: async () => { throw Error('fixture'); } }));
  assert.equal(s.get(home, first), undefined);
  await click(s, a, 0, { deferUpdate: async () => s.cancel(home, first) });
  assert.equal(s.get(home, first), undefined);
  assert.deepEqual(s.cleared, []);
});

test('limits never evict another member, edits preserve untouched fields, departure cancels previews', async () => {
  const s = service(1);
  await click(s, await open(s, first, { aksi: 'suggest' }));
  await click(s, await open(s, second, { gaya: 'polite' }));
  assert.equal(s.get(home, second), undefined);
  await click(s, await open(s, first, { panjang: 'brief' }));
  assert.deepEqual(s.get(home, first), { ...casual, length: 'brief', voice: false });
  const pending = await open(s, first, { gaya: 'polite' });
  s.remove(home, first);
  await click(s, pending);
  assert.equal(s.get(home, first), undefined);
  await click(s, await open(s, second, { gaya: 'casual' }));
  assert.equal(s.get(home, second).style, 'casual');
  assert.equal(service().get(home, second), undefined);
});

function folder(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hengs-prefs-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test('fresh install, upgrade and restart preserve only confirmed per-user settings and explicit VC permission', async t => {
  const directory = folder(t);
  const changed = [];
  const load = () => service(10, { profiles: createPreferenceStore({ directory }),
    onVoiceChange: (guild, id) => changed.push([guild, id]) });
  const legacy = path.join(directory, 'personal-memory-state.json');
  const state = path.join(directory, FILE);
  const s = load();
  assert.equal(s.get(home, first), undefined);
  assert.deepEqual(fs.readdirSync(directory), []);
  fs.writeFileSync(legacy, '{"version":1}');
  const old = load();
  const a = await open(old, first, { aksi: 'suggest' });
  assert.match(a.data.content, /VC tidak diizinkan/);
  assert.equal(fs.existsSync(state), false);
  await click(old, a);
  await click(old, await open(old, second, { gaya: 'polite' }));
  const restarted = load();
  assert.deepEqual(restarted.get(home, first), { ...casual, voice: false });
  assert.equal(restarted.forVoice(home, first), undefined);
  const optIn = await open(restarted, first, { suara: true });
  assert.match(optIn.data.content, /VC diizinkan/);
  assert.equal(restarted.forVoice(home, first), undefined);
  await click(restarted, optIn, 0, { user: { id: second } });
  assert.equal(restarted.forVoice(home, first), undefined);
  await click(restarted, optIn);
  const next = load();
  assert.deepEqual(next.forVoice(home, first), { ...casual, voice: true });
  assert.equal(next.forVoice(home, second), undefined);
  assert.equal(next.forVoice(second, first), undefined);
  const data = fs.readFileSync(state, 'utf8');
  assert.doesNotMatch(data, /PRIVATE|unexpected|prompt|history|transcript/);
  assert.equal(JSON.parse(data).version, 1);
  await click(next, await open(next, first, { suara: false }));
  assert.equal(load().forVoice(home, first), undefined);
  assert.deepEqual(changed, [[home, first], [home, first]]);
  await click(next, await open(next, first, { aksi: 'forget' }));
  assert.equal(load().get(home, first), undefined);
  assert.equal(load().get(home, second).style, 'polite');
  next.remove(home, second);
  assert.equal(load().get(home, second), undefined);
  assert.equal(fs.readFileSync(legacy, 'utf8'), '{"version":1}');
});

test('invalid version, duplicate keys, extra fields and fake consent never load or overwrite the original', async t => {
  const directory = folder(t);
  const file = path.join(directory, FILE);
  const entry = { key: home + ':' + first, updatedAt: 1, ...casual, voice: true };
  for (const data of ['{', { version: 2, records: [entry] }, { version: 1, records: [entry, entry] },
    { version: 1, records: [{ ...entry, voice: 'yes' }] }, { version: 1, records: [{ ...entry, raw: 'PRIVATE' }] },
    { version: 1, records: [{ ...entry, key: '__proto__' }] }, { version: 1, records: [{ ...entry, style: 'injected' }] }]) {
    const raw = typeof data === 'string' ? data : JSON.stringify(data);
    fs.writeFileSync(file, raw);
    const profiles = createPreferenceStore({ directory });
    const logs = [];
    const s = service(10, { profiles, log: code => logs.push(code) });
    assert.equal(s.forVoice(home, first), undefined);
    assert.match((await open(s, first, { gaya: 'polite' })).data.content, /bermasalah/);
    assert.throws(() => profiles.set(entry.key, { ...casual, voice: false }), /UNAVAILABLE/);
    assert.equal(fs.readFileSync(file, 'utf8'), raw);
    assert.deepEqual(logs, ['READ_FAILED', 'READ_FAILED']);
  }
});

test('stale writers cannot restore old consent or clobber a changed file', t => {
  const directory = folder(t);
  const key = home + ':' + first;
  const stale = createPreferenceStore({ directory });
  stale.set(key, { ...casual, voice: true });
  const active = createPreferenceStore({ directory });
  active.set(key, { ...casual, voice: false });
  assert.throws(() => stale.set(home + ':' + second, { ...polite, voice: false }), /UNAVAILABLE/);
  assert.throws(() => stale.get(key), /UNAVAILABLE/);
  const fresh = createPreferenceStore({ directory });
  assert.equal(fresh.get(key).voice, false);
  assert.equal(fresh.size, 1);
  assert.deepEqual(fs.readdirSync(directory), [FILE]);
});

test('failed atomic revocation reports failure, silences voice and leaves the original file intact for retry', async t => {
  const directory = folder(t);
  const io = Object.create(fs);
  const logs = [], changes = [];
  const s = service(10, { profiles: createPreferenceStore({ directory, io }), log: code => logs.push(code),
    onVoiceChange: (_, id) => changes.push(id) });
  await click(s, await open(s, first, { suara: true }));
  const old = fs.readFileSync(path.join(directory, FILE));
  io.renameSync = () => { throw Error('PRIVATE'); };
  const revoke = await open(s, first, { suara: false });
  await click(s, revoke);
  assert.match(revoke.edited.content, /bermasalah.*restart/);
  assert.deepEqual(logs, ['WRITE_FAILED']);
  assert.equal(s.forVoice(home, first), undefined);
  assert.deepEqual(changes, [first, first]);
  assert.deepEqual(fs.readdirSync(directory), [FILE]);
  assert.deepEqual(fs.readFileSync(path.join(directory, FILE)), old);
  delete io.renameSync;
  await click(s, await open(s, first, { suara: false }));
  assert.equal(s.get(home, first).voice, false);
});
