'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SpeakingMap } = require('@discordjs/voice');
const { setImmediate: flush } = require('node:timers/promises');
const { watchStarts, handsFreePolicy } = require('../src/voice-turn/hands-free');

test('unknown, absent and truthy activation values do not grant automatic capture', () => {
  for (const value of [undefined, null, '1', 'all', 'true', 'participants ', ['opener']]) {
    assert.equal(handsFreePolicy(value), null);
  }
  assert.equal(handsFreePolicy('opener').allows('a', 'b'), false);
  assert.equal(handsFreePolicy('opener').allows('a', 'a'), true);
});

function rig() {
  const controller = new AbortController();
  const speaking = new SpeakingMap();
  const calls = [];
  const options = { connection: { receiver: { speaking } }, signal: controller.signal,
    eligible: id => id === 'a' || id === 'b', begin: id => calls.push(id), fail: () => calls.push('fail') };
  return { options, speaking, calls, controller };
}

test('first authorized packet is synchronous, overlapping speech and old activity are never queued', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { options, speaking, calls, controller } = rig();
  const gate = Promise.withResolvers();
  speaking.onPacket('a');
  watchStarts({ ...options, begin(id) { calls.push(id); return gate.promise; } });
  speaking.onPacket('a');
  speaking.onPacket('b');
  assert.deepEqual(calls, []);
  t.mock.timers.tick(200);
  speaking.onPacket('other');
  t.mock.timers.tick(200);
  speaking.onPacket('a');
  assert.deepEqual(calls, ['a']);
  t.mock.timers.tick(200);
  speaking.onPacket('b');
  gate.resolve();
  await flush();
  speaking.onPacket('b');
  assert.deepEqual(calls, ['a']);
  t.mock.timers.tick(200);
  speaking.onPacket('b');
  controller.abort();
  t.mock.timers.tick(200);
  speaking.onPacket('a');
  assert.deepEqual(calls, ['a', 'b']);
  assert.equal(speaking.listenerCount('start'), 0);
});

test('missing activity, rejected authorization and delayed turn failures all disarm safely', async () => {
  for (const key of ['begin', 'eligible']) {
    const { options, speaking, calls } = rig();
    watchStarts({ ...options, [key]: key === 'begin' ? async () => { throw Error('fixture'); }
      : () => { throw Error('fixture'); } });
    speaking.onPacket('a');
    await flush();
    assert.deepEqual(calls, ['fail']);
    assert.equal(speaking.listenerCount('start'), 0);
  }
  const { options, speaking, controller } = rig();
  assert.throws(() => watchStarts({ ...options, connection: {} }));
  controller.abort();
  assert.throws(() => watchStarts(options));
  assert.equal(speaking.listenerCount('start'), 0);
});
