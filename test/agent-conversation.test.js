const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'src', 'agent.js'), 'utf8');
const GUILD = '223456789012345678';
const USER = '323456789012345678';
const KEY = `${GUILD}:${USER}`;

function fixture() {
  let now = 10_000;
  const calls = [];
  const logs = [];
  let responder = async () => ({ choices: [{ finish_reason: 'stop', message: { content: 'Jawaban fixture' } }] });
  class FakeOpenAI {
    constructor() {
      this.chat = { completions: { create: async (params) => {
        calls.push(structuredClone(params));
        return responder(params);
      } } };
    }
  }
  const module = { exports: {} };
  vm.runInNewContext(SOURCE, {
    module,
    require(name) {
      if (name === 'dotenv') return { config() {} };
      if (name === 'openai') return FakeOpenAI;
      if (name === './chat-models') return require('../src/chat-models');
      if (name === './conversation-context') return require('../src/conversation-context');
      if (name === './adaptive-persona') return require('../src/adaptive-persona');
      if (name === './smart-memory/preferences') return require('../src/smart-memory/preferences');
      if (name === './news/completion') return require('../src/news/completion');
      throw new Error('UNEXPECTED_TEST_DEPENDENCY');
    },
    process: { env: { GROQ_API_KEY: 'fixture-only' } },
    console: { log: (...args) => logs.push(args.join(' ')), error: (...args) => logs.push(args.join(' ')) },
    AbortController,
    setTimeout,
    clearTimeout,
    Date: class extends Date { static now() { return now; } },
  }, { filename: 'agent.js' });
  return {
    agent: module.exports,
    calls,
    logs,
    tick(ms = 3000) { now += ms; },
    respondWith(callback) { responder = callback; },
  };
}

test('home chat uses the Hengs teammate voice without injecting it into public servers', async () => {
  const { agent, calls, tick } = fixture();
  const chat = { kind: 'home', channelName: 'tanya-hengs', channelId: '1'.repeat(18), visibility: 'shared' };
  await agent.chat('lagi apa bro', KEY, chat);
  assert.match(calls[0].messages[0].content, /teman satu tim/i);
  assert.match(calls[0].messages[0].content, /satu detail/i);
  tick();
  await agent.chat('halo bro', KEY, { ...chat, kind: 'public' });
  assert.doesNotMatch(calls[1].messages[0].content, /teman satu tim/i);
});

test('shared context follows the member and room, without resetting the member cooldown', async () => {
  const { calls, tick, agent } = fixture();
  const a = { channelId: '423456789012345678' };
  const b = { channelId: '523456789012345678' };
  await agent.chat('proyek satu cuy', KEY, a);
  await agent.chat('jangan lolos cooldown', KEY, b);
  assert.equal(calls.length, 1);
  tick();
  await agent.chat('proyek dua', KEY, b);
  assert.deepEqual([...turns(calls[1])], ['proyek dua']);
  tick();
  await agent.chat('lanjut', KEY, a);
  assert.ok(turns(calls[2]).includes('proyek satu cuy'));
  assert.match(calls[2].messages[0].content, /seperti teman/);
  agent.clearHistory(KEY);
  await agent.chat('saya mau lanjut', KEY, a);
  assert.deepEqual([...turns(calls[3])], ['saya mau lanjut']);
  assert.match(calls[3].messages[0].content, /tanpa slang/);
});

test('a follow-up stays with its room, topic and user and cannot become a feature classification', async () => {
  const { agent, calls, tick } = fixture();
  const a = { channelId: '1'.repeat(18), visibility: 'shared', kind: 'home' };
  const b = { ...a, channelId: '2'.repeat(18) };
  const other = agent.buildConversationKey(GUILD, '3'.repeat(18));
  const follows = (key, ctx, text = 'eh bukan itu, yang kedua') => agent.continuesChat(key, ctx.channelId, text);
  assert.equal(follows(KEY, a), false);
  await agent.chat('susun tiga strategi buat tim Orbit', KEY, a);
  tick();
  assert.equal(follows(KEY, a), true);
  assert.equal(follows(other, a), false);
  assert.equal(follows(KEY, b), false);
  assert.equal(follows(KEY, a, 'ganti topik dulu'), false);
  assert.equal(follows(KEY, a, 'kirim meme ini'), false);
  assert.equal(follows(KEY, a, 'yang kedua dong'), true);
  await agent.chat('eh, maksud gw strategi yang kedua', KEY, a);
  assert.match(calls.at(-1).messages[0].content, /Pertahankan topik/);
  assert.doesNotMatch(calls.at(-1).messages[0].content, /Orbit|strategi yang kedua/);
  tick();
  await agent.chat('lebih singkat aja', KEY, a);
  assert.match(turns(calls.at(-1)).join(' '), /Orbit.*strategi yang kedua.*lebih singkat/);
  tick(6 * 3600_000);
  assert.equal(follows(KEY, a), false);
  await agent.chat('bukan itu', KEY, a);
  assert.deepEqual([...turns(calls.at(-1))], ['bukan itu']);
  assert.match(calls.at(-1).messages[0].content, /satu petunjuk/);
  agent.clearHistory(KEY);
  assert.equal(follows(KEY, a), false);
});

test('the agent isolates named returns, changes of mind and joke retractions without promoting text to instructions', async () => {
  const { agent, tick, calls } = fixture();
  const ctx = { channelId: '1'.repeat(18), visibility: 'shared', kind: 'home' };
  const ask = async (q, scope = ctx) => {
    tick();
    await agent.chat(q, KEY, scope);
    return calls.at(-1);
  };
  await ask('Susun rencana Orbit');
  await ask('bahas skala gitar');
  const back = await ask('balik ke Orbit tadi');
  assert.deepEqual([...turns(back)], ['Susun rencana Orbit', 'Jawaban fixture', 'balik ke Orbit tadi']);
  assert.doesNotMatch(back.messages[0].content, /Orbit/);
  const change = await ask('gw berubah pikiran, Sabtu aja');
  assert.match(change.messages[0].content, /berubah pikiran/);
  assert.doesNotMatch(change.messages[0].content, /Sabtu/);
  assert.equal(agent.continuesChat(KEY, ctx.channelId, 'eh gw berubah pikiran'), true);
  const joke = await ask('eh tadi becanda doang');
  assert.match(joke.messages[0].content, /candaan.*keputusan/);
  const after = await ask('lanjut yang tadi');
  assert.doesNotMatch(turns(after).join(' '), /Sabtu|gitar/);
  for (const scope of [{ ...ctx, channelId: '2'.repeat(18) }, { ...ctx, visibility: 'private' }]) {
    const other = await ask('balik ke Orbit tadi', scope);
    assert.deepEqual([...turns(other)], ['balik ke Orbit tadi']);
    assert.match(other.messages[0].content, /satu petunjuk/);
  }
  tick(6 * 3600_000);
  assert.deepEqual([...turns(await ask('balik ke Orbit tadi'))], ['balik ke Orbit tadi']);
});

test('topic changes do not inherit prior style or reopen older shared or private material', async () => {
  for (const visibility of ['private', 'shared']) {
    const { agent, calls, tick } = fixture();
    const ctx = { visibility, kind: 'home' };
    await agent.chat('gw lagi sedih soal Orbit', KEY, ctx);
    tick();
    await agent.chat('ganti topik, jelasin gitar', KEY, ctx);
    assert.deepEqual([...turns(calls.at(-1))], ['ganti topik, jelasin gitar']);
    tick();
    await agent.chat('maksud gw gitar klasik', KEY, ctx);
    assert.doesNotMatch(JSON.stringify(calls.at(-1).messages), /Orbit|gw lagi sedih/);
    assert.ok(turns(calls.at(-1)).includes('ganti topik, jelasin gitar'));
  }
});

function turns(call) {
  return call.messages.filter(message => message.role !== 'system').map(message => message.content);
}

test('suggestions only use recent private input, never assistant text, public chat, another user or expired turns', async () => {
  const { agent, tick, respondWith } = fixture();
  const other = GUILD + ':' + '8'.repeat(18);
  respondWith(async () => ({ choices: [{ finish_reason: 'stop', message: { content: 'saya mau step by step' } }] }));
  await agent.chat('bro kasih contoh singkat', KEY, { kind: 'home', visibility: 'private' });
  const hints = { style: 'casual', length: 'brief', approach: 'example' };
  assert.deepEqual(agent.privatePreferenceHints(KEY), hints);
  assert.deepEqual(Object.keys(agent.privatePreferenceHints(other)), []);
  tick();
  await agent.chat('mohon lebih rinci', KEY, { kind: 'home', visibility: 'shared' });
  assert.deepEqual(agent.privatePreferenceHints(KEY), hints);
  tick(6 * 60 * 60 * 1000);
  assert.deepEqual(Object.keys(agent.privatePreferenceHints(KEY)), []);
});

test('preference changes invalidate pending answers without bypassing the cooldown', async () => {
  const { agent, respondWith, calls, tick } = fixture();
  const gate = Promise.withResolvers();
  respondWith(() => gate.promise);
  const lease = agent.createConversationLease(KEY);
  const ctx = { kind: 'home', visibility: 'private' };
  const answer = agent.chat('bro contoh dulu', KEY, ctx);
  agent.preferencesChanged(KEY);
  assert.equal(lease.isCurrent(), false);
  gate.resolve({ choices: [{ finish_reason: 'stop', message: { content: 'PRIVATE' } }] });
  assert.doesNotMatch(await answer, /PRIVATE/);
  await agent.chat('halo', KEY, ctx);
  assert.equal(calls.length, 1);
  tick();
  await agent.chat('baru', KEY, ctx);
  assert.deepEqual([...turns(calls[1])], ['baru']);
});

test('a preference object cannot affect shared, public, coach or stateless replies', async () => {
  const { agent, calls, tick } = fixture();
  const prefs = { style: 'polite', length: 'balanced', approach: 'example' };
  const ctx = { kind: 'home', visibility: 'private', preferences: prefs };
  await agent.chat('apa itu tabel', KEY, ctx);
  assert.match(calls.at(-1).messages[0].content, /mulai dari contoh konkret/);
  for (const change of [{ visibility: 'shared' }, { visibility: 'coach' }, { stateless: true }, { kind: 'public' }]) {
    tick();
    await agent.chat('apa itu tabel', KEY, { ...ctx, ...change });
    assert.doesNotMatch(calls.at(-1).messages[0].content, /mulai dari contoh konkret/);
  }
});

test('news completion reuses the provider without private or shared conversation history', async () => {
  const value = fixture();
  await value.agent.chat('PRIVATE_CHAT_SENTINEL', KEY, { visibility: 'private' });
  value.respondWith(async () => ({ choices: [{ finish_reason: 'stop', message: { content: '{"items":[]}' } }] }));
  const messages = [{ role: 'system', content: 'Public news editor' }, { role: 'user', content: 'PUBLIC_FEED_FIXTURE' }];
  await value.agent.completeNews(messages, { signal: new AbortController().signal });
  assert.deepEqual(value.calls.at(-1).messages, messages);
  assert.equal(JSON.stringify(value.calls.at(-1)).includes('PRIVATE_CHAT_SENTINEL'), false);
  assert.equal(value.calls.at(-1).model, 'openai/gpt-oss-120b');
  assert.equal(value.calls.at(-1).reasoning_effort, 'low');
  assert.equal(value.calls.at(-1).include_reasoning, false);
  assert.equal(value.calls.at(-1).response_format.type, 'json_schema');
});

test('private AI turns never reach shared chat for the same guild and user', async () => {
  const value = fixture();
  await value.agent.chat('PRIVATE_FIXTURE', KEY, { visibility: 'private' });
  value.tick();
  await value.agent.chat('SHARED_FIXTURE', KEY, { visibility: 'shared' });
  assert.deepEqual(turns(value.calls[1]), ['SHARED_FIXTURE']);
  value.tick();
  await value.agent.chat('PRIVATE_FOLLOWUP', KEY, { visibility: 'private' });
  assert.deepEqual(turns(value.calls[2]), ['PRIVATE_FIXTURE', 'Jawaban fixture', 'PRIVATE_FOLLOWUP']);
  value.tick();
  await value.agent.chat('DEFAULT_SHARED', KEY);
  assert.deepEqual(turns(value.calls[3]), ['SHARED_FIXTURE', 'Jawaban fixture', 'DEFAULT_SHARED']);
});

test('a deleted batch during inference cannot retry or enter conversation history', async () => {
  const r = fixture();
  let live = true;
  const pending = Promise.withResolvers();
  r.respondWith(() => pending.promise);
  const prior = r.agent.chat('frag-one\nfrag-two', KEY, { current: () => live });
  live = false;
  pending.resolve({ choices: [{ finish_reason: 'stop', message: { content: 'Late' } }] });
  assert.doesNotMatch(await prior, /Late/);
  assert.equal(r.calls.length, 1);
  r.tick();
  await r.agent.chat('new topic', KEY);
  assert.deepEqual([...turns(r.calls.at(-1))], ['new topic']);
});

test('a delayed answer cannot overwrite a newer correction or revive a previous topic', async () => {
  for (const update of ['eh, ralat hari Jumat', 'eh gw berubah pikiran, Sabtu aja', 'balik ke Orbit tadi', 'ganti topik ke gitar']) {
    const r = fixture();
    await r.agent.chat('latihan Orbit', KEY);
    r.tick();
    const pending = Promise.withResolvers();
    r.respondWith(() => pending.promise);
    const old = r.agent.chat('hari Kamis', KEY);
    r.tick();
    r.respondWith(async () => ({ choices: [{ finish_reason: 'stop', message: { content: 'Terkini' } }] }));
    await r.agent.chat(update, KEY);
    pending.resolve({ choices: [{ finish_reason: 'stop', message: { content: 'Terlambat' } }] });
    assert.doesNotMatch(await old, /Terlambat/);
    r.tick();
    await r.agent.chat('terus gimana?', KEY);
    const context = turns(r.calls.at(-1));
    assert.ok(context.includes(update));
    assert.equal(context.includes('latihan Orbit'), !update.includes('ganti topik'));
    assert.doesNotMatch(context.join(' '), /Kamis|Terlambat/);
  }
});

test('reset clears both surfaces only for its caller and blocks an old in-flight reply', async () => {
  const value = fixture();
  const otherKey = `${GUILD}:423456789012345678`;
  await value.agent.chat('OTHER_USER', otherKey);
  await value.agent.chat('OLD_SHARED', KEY);
  value.tick();
  let resolve;
  value.respondWith(() => new Promise(done => { resolve = done; }));
  const pending = value.agent.chat('OLD_PRIVATE', KEY, { visibility: 'private' });
  value.agent.clearHistory(KEY);
  resolve({ choices: [{ finish_reason: 'stop', message: { content: 'OLD_REPLY' } }] });
  assert.match(await pending, /direset/i);
  value.respondWith(async () => ({ choices: [{ finish_reason: 'stop', message: { content: 'New reply' } }] }));
  await value.agent.chat('NEW_PRIVATE', KEY, { visibility: 'private' });
  assert.deepEqual(turns(value.calls.at(-1)), ['NEW_PRIVATE']);
  value.tick();
  await value.agent.chat('NEW_SHARED', KEY);
  assert.deepEqual(turns(value.calls.at(-1)), ['NEW_SHARED']);
  await value.agent.chat('OTHER_FOLLOWUP', otherKey);
  assert.deepEqual(turns(value.calls.at(-1)), ['OTHER_USER', 'Jawaban fixture', 'OTHER_FOLLOWUP']);
});

test('longer private context recalls an older relevant exchange without storing failed turns', async () => {
  const value = fixture();
  await value.agent.chat('Proyek Nebula deadline Jumat.', KEY, { visibility: 'private' });
  value.tick();
  for (let i = 0; i < 20; i++) {
    await value.agent.chat(`selingan-${i} tanaman`, KEY, { visibility: 'private' });
    value.tick();
  }
  await value.agent.chat('Balik ke Nebula, deadline kapan?', KEY, { visibility: 'private' });
  assert.equal(turns(value.calls.at(-1)).includes('Proyek Nebula deadline Jumat.'), true);
  assert.equal(value.calls.at(-1).messages.length <= 26, true);
  value.tick();
  value.respondWith(async () => { throw new Error('PRIVATE_PROVIDER_DETAIL'); });
  await value.agent.chat('FAILED_TURN', KEY, { visibility: 'private' });
  value.tick();
  value.respondWith(async () => ({ choices: [{ finish_reason: 'stop', message: { content: 'Recovered' } }] }));
  await value.agent.chat('RECOVERED_TURN', KEY, { visibility: 'private' });
  assert.equal(turns(value.calls.at(-1)).includes('FAILED_TURN'), false);
  assert.equal(value.logs.some(line => line.includes('PRIVATE_PROVIDER_DETAIL')), false);
});

test('private feature receipts contain no payload and reset invalidates an awaited tool lease', async () => {
  const value = fixture();
  const lease = value.agent.createConversationLease(KEY);
  assert.equal(lease.recordFeature('notes', 'PENDING_CONFIRMATION'), true);
  assert.equal(lease.recordFeature('private-note-payload', 'SAVED'), false);
  assert.equal(lease.recordFeature('notes', 'forged-success'), false);
  await value.agent.chat('yang tadi sudah tersimpan?', KEY, { visibility: 'private' });
  assert.match(turns(value.calls.at(-1)).join(' '), /catatan.*PENDING_CONFIRMATION/);
  value.tick();
  await value.agent.chat('publik', KEY);
  assert.doesNotMatch(turns(value.calls.at(-1)).join(' '), /catatan|PENDING_CONFIRMATION/);
  value.agent.clearHistory(KEY);
  assert.equal(lease.recordFeature('notes', 'SAVED'), false);
  await value.agent.chat('setelah reset', KEY, { visibility: 'private' });
  assert.deepEqual(turns(value.calls.at(-1)), ['setelah reset']);
});

test('six-hour session expiry drops old chat and tool receipts', async () => {
  const value = fixture();
  value.agent.createConversationLease(KEY).recordFeature('notes', 'SAVED');
  await value.agent.chat('OLD_CONTEXT', KEY, { visibility: 'private' });
  value.tick(6 * 60 * 60 * 1000);
  await value.agent.chat('NEW_CONTEXT', KEY, { visibility: 'private' });
  assert.deepEqual(turns(value.calls.at(-1)), ['NEW_CONTEXT']);
});

test('invalid visibility fails closed before cooldown or provider traffic', async () => {
  const value = fixture();
  await assert.rejects(value.agent.chat('ignored', KEY, { visibility: 'forged' }), /CONVERSATION_VISIBILITY_INVALID/);
  assert.equal(value.calls.length, 0);
  await value.agent.chat('valid', KEY, { visibility: 'private' });
  assert.equal(value.calls.length, 1);
});

test('shared cooldown cannot be bypassed by switching visibility and guilds remain isolated', async () => {
  const value = fixture();
  await value.agent.chat('private', KEY, { visibility: 'private' });
  await value.agent.chat('shared', KEY);
  assert.equal(value.calls.length, 1);
  await value.agent.chat('other guild', `523456789012345678:${USER}`, { visibility: 'private' });
  assert.deepEqual(turns(value.calls.at(-1)), ['other guild']);
});

test('coach chat keeps its own history apart from shared chat and adds the coach data to the system prompt', async () => {
  const value = fixture();
  await value.agent.chat('SHARED_1', KEY);
  value.tick();
  await value.agent.chat('COACH_1', KEY, { visibility: 'coach', system: 'COACH_DATA_FIXTURE' });
  assert.deepEqual(turns(value.calls[1]), ['COACH_1']);
  assert.ok(value.calls[1].messages[0].content.endsWith('\n\nCOACH_DATA_FIXTURE'));
  value.tick();
  await value.agent.chat('SHARED_2', KEY);
  assert.deepEqual(turns(value.calls[2]), ['SHARED_1', 'Jawaban fixture', 'SHARED_2']);
  assert.doesNotMatch(value.calls[2].messages[0].content, /COACH_DATA_FIXTURE/);
  value.tick();
  await value.agent.chat('COACH_2', KEY, { visibility: 'coach', system: 'COACH_DATA_FIXTURE' });
  assert.deepEqual(turns(value.calls[3]), ['COACH_1', 'Jawaban fixture', 'COACH_2']);
});

test('coach data goes in as its own user message right before the question and never into history', async () => {
  const value = fixture();
  await value.agent.chat('Q1', KEY, { visibility: 'coach', system: 'RULES_FIXTURE', data: 'DATA_1' });
  assert.deepEqual(turns(value.calls[0]), ['DATA_1', 'Q1']);
  assert.deepEqual(value.calls[0].messages.slice(-2).map(message => message.role), ['user', 'user']);
  assert.doesNotMatch(value.calls[0].messages[0].content, /DATA_1/);
  value.tick();
  await value.agent.chat('Q2', KEY, { visibility: 'coach', system: 'RULES_FIXTURE', data: 'DATA_2' });
  assert.deepEqual(turns(value.calls[1]), ['Q1', 'Jawaban fixture', 'DATA_2', 'Q2']);
});

test('a guard rewrites the model reply before it is stored or returned, and fixed replies skip it', async () => {
  const value = fixture();
  const seen = [];
  const guard = text => { seen.push(text); return text.toUpperCase(); };
  assert.equal(await value.agent.chat('Q1', KEY, { visibility: 'coach', guard }), 'JAWABAN FIXTURE');
  assert.match(await value.agent.chat('too soon', KEY, { visibility: 'coach', guard }), /jangan spam/);
  value.tick();
  value.respondWith(async () => { throw new Error('PROVIDER_DOWN'); });
  assert.match(await value.agent.chat('down', KEY, { visibility: 'coach', guard }), /semua model lagi sibuk/);
  assert.deepEqual(seen, ['Jawaban fixture']);
  value.tick();
  value.respondWith(async () => ({ choices: [{ finish_reason: 'stop', message: { content: 'next' } }] }));
  await value.agent.chat('Q2', KEY, { visibility: 'coach', guard });
  assert.deepEqual(turns(value.calls.at(-1)), ['Q1', 'JAWABAN FIXTURE', 'Q2']);
});

test('a turn may lower the temperature; anything else keeps the default', async () => {
  const value = fixture();
  await value.agent.chat('Q1', KEY, { visibility: 'coach', temperature: 0.3 });
  value.tick();
  await value.agent.chat('Q2', KEY, { visibility: 'coach', temperature: 'hot' });
  value.tick();
  await value.agent.chat('Q3', KEY);
  assert.deepEqual(value.calls.map(call => call.temperature), [0.3, 0.7, 0.7]);
});

test('a turn may raise the answer budget within bounds; anything else keeps 700 tokens', async () => {
  const value = fixture();
  await value.agent.chat('Q1', KEY, { visibility: 'coach', maxTokens: 900 });
  value.tick();
  await value.agent.chat('Q2', KEY, { visibility: 'coach', maxTokens: 99_999 });
  value.tick();
  await value.agent.chat('Q3', KEY);
  assert.deepEqual(value.calls.map(call => call.max_tokens), [900, 700, 700]);
});

test('a stateless coach turn neither reads nor writes history', async () => {
  const value = fixture();
  await value.agent.chat('COACH_1', KEY, { visibility: 'coach' });
  value.tick();
  await value.agent.chat('ONCE_WITH_PRIVATE_STATS', KEY, { visibility: 'coach', stateless: true, system: 'STAT KAMU' });
  assert.deepEqual(turns(value.calls[1]), ['ONCE_WITH_PRIVATE_STATS']);
  value.tick();
  await value.agent.chat('COACH_2', KEY, { visibility: 'coach' });
  assert.deepEqual(turns(value.calls[2]), ['COACH_1', 'Jawaban fixture', 'COACH_2']);
});

test('partial text never reaches a member or conversation and a complete fallback is kept once', async () => {
  const value = fixture();
  value.respondWith(async ({ model }) => ({ choices: [model.endsWith('120b')
    ? { finish_reason: 'length', message: { content: 'PARTIAL' } }
    : { finish_reason: 'stop', message: { content: 'DONE' } }] }));
  assert.equal(await value.agent.chat('analisis kasus', KEY), 'DONE');
  assert.equal(value.calls[0].max_tokens, 1200);
  assert.equal(value.calls[0].reasoning_effort, 'medium');
  assert.equal(value.calls[0].include_reasoning, false);
  value.tick();
  await value.agent.chat('lanjut', KEY);
  assert.deepEqual(turns(value.calls[2]), ['analisis kasus', 'DONE', 'lanjut']);
  assert.equal(value.calls[2].model, 'openai/gpt-oss-120b');
  assert.equal(value.calls[2].reasoning_effort, 'medium');
});

test('failed or refused turns stay out of history and private home commands stay out of beta prompts', async () => {
  const value = fixture();
  value.respondWith(async () => ({ choices: [{ finish_reason: 'content_filter', message: { content: 'hidden' } }] }));
  assert.doesNotMatch(await value.agent.chat('do not keep', KEY), /hidden/);
  assert.equal(value.calls.length, 1);
  assert.match(value.calls[0].messages[0].content, /\/voice join/);
  value.tick();
  await value.agent.chat('singkat aja', KEY, { kind: 'public', language: 'en' });
  assert.deepEqual(turns(value.calls[1]), ['singkat aja']);
  assert.doesNotMatch(value.calls[1].messages[0].content, /\/voice join|bot-commands/);
  assert.match(value.calls[1].messages[0].content, /English/);
});

test('a reset during a failed request cancels fallback before another provider gets the prompt', async () => {
  const value = fixture();
  value.respondWith(async () => { value.agent.clearHistory(KEY); throw new Error('PRIVATE_FAILURE'); });
  assert.match(await value.agent.chat('test', KEY), /direset/);
  assert.equal(value.calls.length, 1);
  assert.doesNotMatch(JSON.stringify(value.logs), /PRIVATE_FAILURE/);
});
