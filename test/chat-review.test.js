'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { catalog, snapshot, CASES } = require('../scripts/chat-review');
const { chatPins } = require('../src/chat-models');

test('catalog review never promotes IDs or lists paid router options', () => {
  const before = chatPins();
  const result = snapshot('openrouter', { data: [
    { id: 'test/paid' }, { id: 'old:free', created: 2 }, { id: 'new:free', created: 3 },
    { id: 'bad\nid:free' }, { id: before.openrouter[0] }, { id: before.openrouter[1], active: false },
  ] });
  assert.deepEqual(result.seen, [before.openrouter[0]]);
  assert.deepEqual(result.reviewOnly, ['new:free', 'old:free']);
  assert.equal(result.missingSlots[0], 2);
  assert.equal(result.promoted, false);
  assert.deepEqual(chatPins(), before);
  assert.equal(CASES.length, 6);
});

test('the manual CLI only fetches known metadata routes without redirects or cross-provider keys', async () => {
  const requests = [];
  const env = { GROQ_API_KEY: 'fixture', OPENROUTER_API_KEY: 'never', GROQ_MODEL: 'operator-model' };
  const request = async (url, options) => {
    requests.push([url, options]);
    return new Response(JSON.stringify({ data: [{ id: 'operator-model' }, { id: 'other:free' }] }));
  };
  assert.deepEqual((await catalog('groq', env, request)).seen, ['operator-model']);
  await catalog('openrouter', env, request);
  await assert.rejects(catalog('toString', env, request));
  await assert.rejects(catalog('groq', {}, request));
  assert.equal(requests.length, 2);
  assert.equal(requests[0][1].headers.Authorization, 'Bearer fixture');
  assert.equal(requests[1][1].headers.Authorization, undefined);
  for (const [url, options] of requests) {
    assert.ok(url.endsWith('/v1/models'));
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.equal(options.body, undefined);
  }
});

test('an empty, malformed or oversized snapshot is never reported as model retirement', async () => {
  assert.throws(() => snapshot('groq', {}));
  assert.throws(() => snapshot('openrouter', { data: [{ id: 'paid' }] }));
  await assert.rejects(catalog('openrouter', {}, async () => new Response('x'.repeat(8 * 1024 * 1024 + 1))), /OVERSIZE/);
});
