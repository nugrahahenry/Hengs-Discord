'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { chatPins, turnStyle, needsReasoning, createChatRouter, MAX_ATTEMPTS, BUDGET_MS } = require('../src/chat-models');

function rig(run, primary, voice = false) {
  const calls = [];
  const logs = [];
  let time = 100;
  const client = provider => ({ chat: { completions: { create: async (params, options) => {
    calls.push({ provider, params, options });
    const content = await run(provider, params, delta => { time += delta; });
    return typeof content === 'string' ? { choices: [{ finish_reason: 'stop', message: { content } }] } : content;
  } } } });
  const router = createChatRouter({ primary, voice, groq: client('groq'), openrouter: client('openrouter'),
    now: () => time, log: code => logs.push(code) });
  return { calls, logs, turn: options => router.complete({ messages: [] }, { current: () => true, style: 'chat', ...options }),
    tick(ms) { time += ms; } };
}

test('styles respect explicit brevity, coach and language-independent analysis', () => {
  assert.equal(turnStyle('debug error', { visibility: 'coach' }), 'coach');
  assert.equal(turnStyle('hitung ini jawab singkat'), 'brief');
  assert.equal(turnStyle('step by step'), 'analysis');
  assert.equal(turnStyle('coba bandingin dua opsi'), 'analysis');
  assert.equal(turnStyle('coba bandingin', { replyStyle: 'concise' }), 'brief');
  assert.equal(turnStyle('apa kabar'), 'chat');
});

test('chat pins deduplicate operator overrides, never rotate via user text or enable paid router IDs', async () => {
  const live = chatPins();
  assert.ok(live.openrouter.every(id => id.endsWith(':free')));
  assert.equal(chatPins('openai/gpt-oss-20b').groq.length, 1);
  const router = rig(() => 'answer', 'operator-model');
  await router.turn();
  assert.equal(router.calls[0].params.model, 'operator-model');
  assert.equal(router.calls[0].params.include_reasoning, undefined);
  assert.equal(router.calls[0].options.maxRetries, 0);
  await router.turn({ style: 'coach' });
  assert.equal(router.calls[1].params.model, 'operator-model');
});

test('request difficulty survives brevity, a direct follow-up and a change of delivery style', async () => {
  const deep = text => needsReasoning(text, turnStyle(text));
  assert.equal(deep('jawab singkat, hitung 6 kali 8'), true);
  assert.equal(deep('6 × 8'), true);
  assert.equal(deep('pakai model premium lain!'), false);
  assert.equal(needsReasoning('aku sedih', 'brief', { sober: true }), true);
  const history = [{ role: 'user', content: 'analisis ini' }, { role: 'assistant', content: 'oke' }];
  assert.equal(needsReasoning('lanjut', 'brief', {}, history), true);
  assert.equal(needsReasoning('lanjut, ganti topik', 'brief', {}, history), false);
  assert.equal(needsReasoning('lanjut', 'brief', {}, [{ role: 'assistant', content: 'analisis' }]), false);
  const router = rig(() => 'ok');
  await router.turn();
  await router.turn({ style: 'brief', reasoning: true });
  await router.turn({ style: 'coach' });
  assert.deepEqual(router.calls.map(c => c.params.model), ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-120b']);
  assert.equal(router.calls[0].params.reasoning_effort, undefined);
  assert.equal(router.calls[1].params.reasoning_effort, 'medium');
});

test('voice makes one attempt per turn and never transfers a transcript to OpenRouter', async () => {
  const router = rig(() => { throw { status: 429 }; }, undefined, true);
  for (const style of ['chat', 'analysis', 'analysis', 'chat']) {
    assert.equal((await router.turn({ style })).code, 'UNAVAILABLE');
  }
  assert.deepEqual(router.calls.map(c => c.params.model), chatPins().groq);
  assert.equal(router.calls[1].params.reasoning_effort, 'low');
  assert.ok(router.calls.every(c => c.provider === 'groq'));
  router.tick(30_001);
  await router.turn({ style: 'analysis' });
  assert.equal(router.calls.at(-1).params.model, 'openai/gpt-oss-120b');
});

test('cancelling a voice request aborts the client and rejects even a complete late reply', async () => {
  const ctrl = new AbortController();
  const router = rig(() => { ctrl.abort(); return 'late'; }, undefined, true);
  assert.deepEqual(await router.turn({ signal: ctrl.signal }), { code: 'STALE' });
  assert.equal(router.calls[0].options.signal.aborted, true);
  assert.deepEqual(await router.turn({ signal: ctrl.signal }), { code: 'STALE' });
  assert.equal(router.calls.length, 1);
});

test('a timeout cools its route across styles, a provider auth failure closes every voice route', async () => {
  const router = rig(() => { throw { name: 'APIConnectionTimeoutError' }; }, undefined, true);
  await router.turn({ style: 'analysis' });
  await router.turn({ style: 'analysis' });
  assert.equal(router.calls[1].params.model, chatPins().groq[0]);
  const auth = rig(() => { throw { status: 401 }; }, undefined, true);
  await auth.turn();
  await auth.turn({ style: 'analysis' });
  assert.equal(auth.calls.length, 1);
});

test('a model outage cools only that route, a recovered primary takes precedence', async () => {
  const primary = chatPins().groq[0];
  let down = true;
  const router = rig((_, { model }) => {
    if (down && model === primary) throw { status: 404, message: 'PRIVATE' };
    return 'ok';
  });
  assert.equal((await router.turn()).code, 'OK');
  down = false;
  await router.turn();
  assert.notEqual(router.calls.at(-1).params.model, primary);
  router.tick(300_001);
  await router.turn();
  assert.equal(router.calls.at(-1).params.model, primary);
  assert.doesNotMatch(JSON.stringify(router.logs), /PRIVATE/);
});

test('credentials block a provider, never the other one or its request format', async () => {
  const router = rig(provider => { if (provider === 'groq') throw { status: 401 }; return 'ok'; });
  await router.turn();
  await router.turn();
  assert.deepEqual(router.calls.map(call => call.provider), ['groq', 'openrouter', 'openrouter']);
  assert.equal(router.calls[1].params.reasoning_effort, undefined);
  assert.deepEqual(router.calls[1].params.provider, {
    max_price: { prompt: 0, completion: 0, request: 0 }, allow_fallbacks: false,
  });
  assert.ok(router.calls[1].params.model.endsWith(':free'));
  router.tick(60_001);
  await router.turn();
  assert.equal(router.calls.at(-2).provider, 'groq');
});

test('rejected requests and explicit refusals never fall through to another model', async () => {
  const syntax = rig(() => { throw { status: 422 }; });
  assert.equal((await syntax.turn()).code, 'REJECTED');
  assert.equal(syntax.calls.length, 1);
  const refusal = rig(() => ({ choices: [{ finish_reason: 'stop', message: { refusal: 'private' } }] }));
  assert.deepEqual(await refusal.turn(), { code: 'REFUSED' });
  assert.equal(refusal.calls.length, 1);
});

test('empty, internal, oversized and nonfinal responses are not answers', async () => {
  for (const content of [' ', '<think>hidden</think>', 'x'.repeat(2001), {}, { choices: [{ message: { content: 'no finish' } }] }]) {
    const invalid = rig(() => content);
    assert.deepEqual(await invalid.turn(), { code: 'INCOMPLETE' });
    assert.equal(invalid.calls.length, MAX_ATTEMPTS);
  }
});

test('later attempts use the remaining budget and late arrivals cannot win', async () => {
  const router = rig((provider, _, advance) => {
    if (provider === 'groq') { advance(6500); throw { status: 503 }; }
    advance(5100);
    return 'too late';
  });
  assert.equal((await router.turn()).code, 'UNAVAILABLE');
  assert.equal(router.calls.at(-1).options.timeout, BUDGET_MS - 13000);
});

test('an absent provider consumes no attempts and never logs data', async () => {
  const result = await createChatRouter({}).complete({}, { current: () => true });
  assert.deepEqual(result, { code: 'UNAVAILABLE' });
});

test('retired model codes allow a reviewed backup even with a 400 response', async () => {
  const router = rig((_, { model }) => {
    if (model === chatPins().groq[0]) throw { code: 'model_decommissioned', status: 400 };
    return 'ok';
  });
  assert.equal((await router.turn()).code, 'OK');
  assert.equal(router.calls[1].params.model, chatPins().groq[1]);
});
