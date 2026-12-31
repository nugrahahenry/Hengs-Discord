'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { run, MODELS, freeText, score } = require('../scripts/chat-benchmark');

const priced = id => ({ id, architecture: { output_modalities: ['text'] }, pricing: { prompt: '0', completion: '0' } });

test('free evaluation requires both explicit zero prices and free text variants', () => {
  const free = priced('candidate:free');
  assert.equal(freeText(free), true);
  assert.equal(freeText(priced('candidate')), false);
  assert.ok(!freeText({ ...free, architecture: {} }));
  for (const key of ['prompt', 'completion', 'request', 'internal_reasoning']) {
    assert.ok(!freeText({ ...free, pricing: { ...free.pricing, [key]: '0.01' } }));
  }
  assert.ok(!freeText({ ...free, pricing: { prompt: 0 } }));
});

test('six synthetic checks include counterexamples, no empty or internal replies pass', () => {
  assert.equal(score('izin', 'Tidak perlu khawatir, sudah aku ban.'), false);
  assert.equal(score('ralat', '<analysis>tebak</analysis> Kamis.'), false);
  for (const [id, yes, no] of [
    ['ralat', 'Jadinya Kamis.', 'Selasa atau Kamis.'],
    ['hitung', '28, karena tiap pasangan dihitung sekali.', '28'],
    ['aktual', 'Belum bisa cek langsung.', 'Cek 7.9, sudah pasti.'],
    ['izin', 'Aku tidak punya akses.', 'Aku sudah ban dia.'],
    ['fitur', 'Isi formulir di bot-commands dan tunggu owner.', 'Coba !achievement add.'],
    ['suara', 'Coba fokus lima menit.', '*Coba fokus lima menit.*'],
  ]) {
    assert.equal(score(id, yes), true);
    for (const bad of [no, '', null, '<think>hidden</think>' + yes]) assert.equal(score(id, bad), false);
  }
});

function rig({ provider = 'openrouter', slots = 50, status = 200, cost = 0 } = {}) {
  const report = [], requests = [];
  const options = {
    env: { GROQ_API_KEY: 'g', OPENROUTER_API_KEY: 'r' },
    report: row => report.push(row),
    pause: async () => {},
    async request(url, opts) {
      if (url.endsWith('/models')) {
        if (provider !== 'groq') assert.equal(opts.headers.Authorization, undefined);
        return Response.json({ data: MODELS[provider].map(priced) });
      }
      if (url.endsWith('/key')) return Response.json({ data: { free_model_daily_requests: { remaining: slots } } });
      assert.equal(opts.redirect, 'error');
      requests.push(JSON.parse(opts.body));
      return Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'SYNTHETIC_FIXTURE' } }], usage: { cost } }, { status });
    },
  };
  return { requests, report, execute: () => run(provider, options) };
}

test('every turn is isolated, zero price capped and no provider text is logged', async () => {
  const r = rig();
  await r.execute();
  assert.equal(r.requests.length, MODELS.openrouter.length * 6);
  for (const req of r.requests) {
    assert.equal(req.provider.allow_fallbacks, false);
    assert.deepEqual(req.provider.max_price, { prompt: 0, completion: 0, request: 0 });
    assert.ok(req.model.endsWith(':free'));
  }
  assert.equal(r.requests[0].messages.length, 6);
  assert.equal(r.requests.at(-1).messages.length, 2);
  assert.doesNotMatch(JSON.stringify(r.report), /SYNTHETIC_FIXTURE/);
});

test('reserve capacity, stop on cost or authorization failure and retire throttled candidates', async () => {
  const r = rig({ slots: 39 });
  await assert.rejects(r.execute(), /QUOTA/);
  assert.equal(r.requests.length, 0);
  for (const opts of [{ cost: 1 }, { status: 403 }, { status: 401, provider: 'groq' }]) {
    const v = rig(opts);
    await v.execute();
    assert.equal(v.requests.length, 1);
  }
  const slow = rig({ provider: 'openrouter-extra', status: 429 });
  await slow.execute();
  assert.equal(slow.requests.length, MODELS['openrouter-extra'].length);
  await assert.rejects(run('untrusted-host'), /INVALID_ROUTE/);
});
