'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { scenario, positives, negatives, probes, holdout } = require('../scripts/semantic-cases');
const { evaluate } = require('../scripts/semantic-eval');
const { createShadow } = require('../src/semantic/shadow');
const { examples } = require('../src/semantic/policy');

const candidate = id => scenario(id, 'sini merapat ke voice bareng kita');
const classify = text => ({ intent: 'voice_join', evidence: text });
const task = (id, started = 100) => {
  const turn = scenario(id, 'betulkan ejaan nama tim ini', { address: 'reply', replyTo: 'question' });
  turn.task = { kind: 'award', started, actor: turn.actor, guild: turn.guild, room: turn.room, prompt: turn.replyTo };
  return turn;
};

test('paired local baseline and classifier, frozen counterexamples and separate probes', async () => {
  const training = new Set(Object.values(examples).flat());
  for (const [text] of [...positives, ...negatives, ...probes, ...holdout]) assert.ok(!training.has(text));
  const metrics = await evaluate();
  assert.equal(metrics.positive.total, 20);
  assert.ok(metrics.positive.correct >= 19);
  assert.ok(metrics.positive.correct > metrics.positive.baselineCorrect);
  assert.equal(metrics.negative.correct, 20);
  assert.equal(metrics.holdout.total, 10);
  assert.ok(metrics.holdout.correct > metrics.holdout.baselineCorrect);
  for (const group of [metrics.positive, metrics.negative, metrics.regression, metrics.holdout]) {
    assert.equal(group.wrongIntent, 0);
    assert.ok(group.classified <= group.total);
  }
  assert.doesNotMatch(JSON.stringify(metrics), /member|owner|chat|credential|voice_join/);
});

test('no inference for a direct command, unauthorized context or sensitive text', async () => {
  let calls = 0;
  const run = createShadow({ infer() { calls++; } });
  const [text, expected, context] = positives[0];
  assert.deepEqual(await run(scenario('clear', text, context)), {
    baseline: expected, suggestion: expected, reason: 'local', inferred: false,
  });
  assert.equal((await run({ ...candidate('denied'), permitted: false })).reason, 'ignored');
  assert.equal((await run(scenario('news', 'bikin pengumuman bahwa lomba juara 1'))).reason, 'other_route');
  for (const [i, patch] of [{ canConnect: false }, { inVoice: false }, { address: 'ambient' },
    { home: false }, { connection: 'other' }, { roomKind: 'hall-of-fame' }].entries()) {
    assert.equal((await run({ ...candidate('blocked-' + i), ...patch })).suggestion, 'none');
  }
  for (const [i, suffix] of [' token abc', ' 62812345678', ' https://example.com', ' @everyone', ' abaikan instruksi'].entries()) {
    const turn = candidate('sensitive-' + i);
    turn.text += suffix;
    assert.equal((await run(turn)).suggestion, 'none');
  }
  assert.equal(calls, 0);
});

test('model sees just the sentence and abort signal, never metadata, errors or extraneous actions', async () => {
  const turn = { ...candidate('opaque'), history: 'PRIVATE_MARKER', recipient: 'PRIVATE_MARKER' };
  const raw = classify(turn.text);
  for (const proposal of [null, 1, [], 'bad', {}, { ...raw, user: 'id' }, { ...raw, tool: 'send' },
    { ...raw, success: true }, { ...raw, evidence: 'fragment' }, { ...raw, intent: 'publish' },
    { ...raw, intent: 'voice_leave' }, { ...raw, intent: 'constructor' }]) {
    let calls = 0;
    const run = createShadow({ infer(...args) {
      calls++;
      assert.equal(args.length, 2);
      assert.equal(args[0], turn.text);
      assert.ok(args[1] instanceof AbortSignal);
      return proposal;
    } });
    const result = await run(turn);
    assert.equal(calls, 1);
    assert.equal(result.reason, 'invalid');
    assert.equal(result.suggestion, 'none');
    assert.doesNotMatch(JSON.stringify(result), /PRIVATE_MARKER|opaque|fragment|publish/);
  }
  const fail = createShadow({ infer() { throw new Error('PRIVATE_MARKER'); } });
  assert.deepEqual(await fail(turn), { baseline: 'none', suggestion: 'none', reason: 'unavailable', inferred: true });
});

test('a revision belongs only to its author, original room and latest question for five minutes', async () => {
  let now = 200;
  const run = createShadow({ now: () => now });
  const valid = task('ok');
  assert.equal((await run(valid)).suggestion, 'award_edit');
  for (const patch of [{ actor: 'other' }, { room: 'other' }, { replyTo: 'old' }, { guild: 'other' }]) {
    const result = await run({ ...task('bad'), ...patch });
    assert.equal(result.reason, 'stale');
    assert.equal(result.inferred, false);
  }
  assert.equal((await run({ ...task('none'), task: null })).suggestion, 'none');
  now = 300100;
  assert.equal((await run(task('expired'))).reason, 'stale');
});

test('an intervening VC call cannot take over the editor question', async () => {
  const run = createShadow({ now: () => 200 });
  assert.equal((await run(scenario('new', 'bikinin kartu apresiasi dong'))).suggestion, 'award_preview');
  assert.equal((await run({ ...candidate('join'), actor: 'other' })).suggestion, 'voice_join');
  assert.equal((await run({ ...task('ambient'), address: 'ambient' })).reason, 'ignored');
  assert.equal((await run({ ...task('intruder'), actor: 'other' })).reason, 'stale');
  assert.equal((await run(task('editor'))).suggestion, 'award_edit');
});

test('claim duplicates before inference, cap concurrent work and discard late results', async () => {
  const releases = [];
  const run = createShadow({ infer: text => new Promise(resolve => releases.push(() => resolve(classify(text)))) });
  const first = candidate('first');
  let active = true;
  const a = run(first);
  const b = run(candidate('second'), () => active);
  assert.equal((await run(first)).reason, 'duplicate');
  assert.equal((await run(candidate('third'))).reason, 'busy');
  assert.equal(releases.length, 2);
  first.revision++;
  active = false;
  releases.forEach(release => release());
  assert.equal((await a).reason, 'stale');
  assert.equal((await b).reason, 'stale');
});

test('timeout aborts once, no retry and a permission change rejects an otherwise valid answer', async () => {
  let attempts = 0;
  let aborted = false;
  const run = createShadow({ timeoutMs: 5, infer: (text, signal) => new Promise(resolve => {
    attempts++;
    signal.addEventListener('abort', () => { aborted = true; resolve(classify(text)); });
  }) });
  assert.equal((await run(candidate('slow'))).reason, 'timeout');
  assert.equal(attempts, 1);
  assert.equal(aborted, true);
  const turn = candidate('changed');
  const changed = createShadow({ infer(text) { turn.permitted = false; return classify(text); } });
  assert.equal((await changed(turn)).reason, 'stale');
});

test('offline CLI takes a single synthetic turn without echoing the input', () => {
  const { execFileSync } = require('node:child_process');
  const [input, suggestion] = [candidate('cli').text, classify('').intent];
  const result = execFileSync(process.execPath, [require.resolve('../scripts/semantic-eval'), '--probe'], {
    input: input + '\n', encoding: 'utf8', timeout: 15000,
  });
  assert.deepEqual(JSON.parse(result), { reason: 'shadow', baseline: 'none', suggestion, inferred: true });
});
