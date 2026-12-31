'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { Readable } = require('node:stream');
const { lab, compare, voiceSummary } = require('../scripts/provider-lab');
const { CASES } = require('../scripts/chat-review');
const { MODELS } = require('../scripts/chat-benchmark');

function batch(at = 1, model = MODELS.groq[0]) {
  return { schema: 1, at, provider: 'groq', rows: CASES.map(({ id }, i) => ({
    model, test: id, code: 'PASS', ms: 100 + i * 10,
  })) };
}

test('plan, demo, unknown vendors, paid flags, endpoints and missing free confirmations make zero requests', async () => {
  let calls = 0;
  const opts = { request: () => { calls++; }, env: { GROQ_API_KEY: 'fixture', MISTRAL_API_KEY: 'fixture' } };
  assert.equal((await lab([], opts)).live, false);
  assert.equal((await lab(['--demo'], opts)).demo, true);
  for (const args of [['--live', 'groq'], ['--live', 'mistral'], ['--live', 'mistral', '--paid'],
    ['--live', '__proto__'], ['--live', 'openrouter', 'prompt'], ['--live', 'https://invalid.example'],
    ['--live', 'groq', '--free-plan-verified', 'other'], ['--compare', 'remote']]) {
    await assert.rejects(lab(args, opts));
  }
  assert.equal(calls, 0);
});

test('one manual Mistral batch sends fixed cases to one host only and reports no prompts or answers', async () => {
  const sent = [];
  const result = await lab(['--live', 'mistral', '--free-plan-verified'], {
    pause: async () => {}, env: { MISTRAL_API_KEY: 'fixture', GROQ_API_KEY: 'other' },
    request: async (url, options) => {
      sent.push([url, options]);
      if (url.endsWith('/models')) return Response.json({ data: [{ id: MODELS.mistral[0] }] });
      return Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'PRIVATE_FIXTURE' } }] });
    },
  });
  assert.equal(sent.length, 7);
  assert.equal(sent[0][0], 'https://api.mistral.ai/v1/models');
  for (const [i, [url, opts]] of sent.slice(1).entries()) {
    assert.equal(url, 'https://api.mistral.ai/v1/chat/completions');
    assert.equal(opts.redirect, 'error');
    assert.equal(opts.headers.Authorization, 'Bearer fixture');
    const body = JSON.parse(opts.body);
    assert.equal(body.model, MODELS.mistral[0]);
    assert.equal(body.messages.at(-1).content, CASES[i].turns.at(-1));
    assert.equal(body.provider, undefined);
    assert.equal(body.reasoning_effort, undefined);
  }
  assert.equal(result.rows.length, 6);
  assert.equal(result.promoted, false);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE|fixture|Kamis|Authorization/);
});

test('a surprise charge, malformed price or unexpected plan ends the whole batch immediately', async () => {
  for (const [cost, tier] of [[0.01, 100], ['unknown', 100], [0, 101]]) {
    let calls = 0;
    const result = await lab(['--live', 'groq', '--free-plan-verified'], {
      env: { GROQ_API_KEY: 'fixture' }, pause: async () => {},
      request: async url => {
        if (url.endsWith('/models')) return Response.json({ data: MODELS.groq.map(id => ({ id })) });
        calls++;
        return Response.json({ usage: { cost } }, { headers: { 'x-ratelimit-limit-requests': String(tier) } });
      },
    });
    assert.equal(calls, 1);
    assert.equal(result.blocked, true);
    assert.ok(compare([result]).results.every(r => r.status === 'BLOCKED'));
  }
});

test('full coverage and repeat runs precede tail speed, failures count without distorting latency', () => {
  const runs = [1, 2, 3].map(at => {
    const b = batch(at);
    b.rows.push(...batch(at, MODELS.groq[1]).rows.map(r => ({ ...r, ms: 3, code: r.test === 'izin' ? 'CHECK' : 'PASS' })));
    b.rows.push({ model: MODELS.groq[2], test: 'ralat', ms: 1, code: 'HTTP_429' });
    return b;
  });
  assert.equal(compare([runs[0]]).results[0].status, 'MORE_RUNS');
  const comparison = compare(runs);
  const [first, check, down] = comparison.results;
  assert.equal(comparison.promoted, false);
  assert.equal(first.status, 'REVIEW_ONLY');
  assert.equal(first.passed, 18);
  assert.deepEqual(first.latencyMs, { p50: 125, p95: 150 });
  assert.deepEqual(check.review, ['izin']);
  assert.equal(check.status, 'CHECK_QUALITY');
  assert.equal(down.expected, 18);
  assert.equal(down.attempted, 3);
  assert.equal(down.failures.HTTP_429, 3);
  assert.equal(down.latencyMs, null);
  assert.equal(down.status, 'INCOMPLETE');
});

test('offline comparison rejects forged models, duplicate samples, excessive input and invalid metrics', async () => {
  const b = batch();
  assert.throws(() => compare([b, b]));
  for (const patch of [{ model: '__proto__' }, { ms: -1 }, { test: 'unknown' }, { code: 'PRIVATE' }, { ms: Infinity }]) {
    const bad = batch();
    Object.assign(bad.rows[0], patch);
    assert.throws(() => compare([bad]));
  }
  assert.throws(() => compare([{ ...b, rows: [...b.rows, b.rows[0]] }]));
  await assert.rejects(lab(['--compare'], { input: Readable.from([Buffer.alloc(1024 * 1024 + 1)]) }));
  const raw = [b, batch(2)].map(row => JSON.stringify({ ...row, secret: 'PRIVATE' })).join('\r\n');
  const summary = await lab(['--compare'], { input: Readable.from([raw]) });
  assert.equal(summary.batches, 2);
  assert.doesNotMatch(JSON.stringify(summary), /PRIVATE/);
});

test('voice timings keep pipelines distinct, report inaccurate attempts and ignore raw fields', async () => {
  const row = { model: 'candidate', stt: 'turbo', mode: 'flash', exact: true, correct: true,
    sttMs: 100, llmMs: 125, firstAudioMs: 200, playableMs: 500, totalMs: 1200, frames: 100 };
  const samples = [row, { ...row, exact: false, correct: false, playableMs: 0 },
    { ...row, mode: 'wav', question: 'PRIVATE' }];
  const report = await lab(['--voice'], { input: Readable.from(samples.map(s => JSON.stringify(s) + '\n')) });
  assert.equal(report.results.length, 2);
  assert.equal(report.results[0].samples, 2);
  assert.equal(report.results[0].correct, 1);
  assert.equal(report.results[0].latencyMs.playableMs.p95, 500);
  assert.doesNotMatch(JSON.stringify(report), /PRIVATE/);
  for (const patch of [{ mode: 'unknown' }, { frames: 0 }, { playableMs: 20 }, { exact: 'true' }]) {
    assert.throws(() => voiceSummary([{ ...row, ...patch }]));
  }
});
