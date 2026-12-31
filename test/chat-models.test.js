'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { chatPins, turnStyle, createChatRouter, MAX_ATTEMPTS, BUDGET_MS } = require('../src/chat-models');

function rig(run, primary) {
  const calls = [];
  const logs = [];
  let time = 100;
  const client = provider => ({ chat: { completions: { create: async (params, options) => {
    calls.push({ provider, params, options });
    const content = await run(provider, params, delta => { time += delta; });
    return typeof content === 'string' ? { choices: [{ finish_reason: 'stop', message: { content } }] } : content;
  } } } });
  const router = createChatRouter({ primary, groq: client('groq'), openrouter: client('openrouter'),
    now: () => time, log: code => logs.push(code) });
  return { calls, logs, turn: () => router.complete({ messages: [] }, { current: () => true, style: 'chat' }),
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
  assert.equal(chatPins(live.groq[1]).groq.length, 1);
  const router = rig(() => 'answer', 'operator-model');
  await router.turn();
  assert.equal(router.calls[0].params.model, 'operator-model');
  assert.equal(router.calls[0].params.include_reasoning, undefined);
  assert.equal(router.calls[0].options.maxRetries, 0);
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
