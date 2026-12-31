'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { spawnSync } = require('node:child_process');
const { audioChunks, benchmark, normalize, QUESTION } = require('../scripts/voice-benchmark');

const encode = event => 'data: ' + JSON.stringify(event) + '\r\n\r\n';
const delta = data => encode({ event_type: 'step.delta', delta: { type: 'audio', data } });
const end = encode({ event_type: 'interaction.completed' });
const collect = async parts => {
  const chunks = [];
  for await (const data of audioChunks(Readable.from(parts.map(p => Buffer.from(p))))) chunks.push(data);
  return Buffer.concat(chunks);
};

test('voice lab accepts a complete audio stream split at arbitrary byte boundaries', async () => {
  const sample = Buffer.from([0, 1, 2, 3]);
  const valid = 'event: step.delta\n' + delta(sample.toString('base64')) + end + 'data: [DONE]\n';
  assert.deepEqual(await collect([...valid]), sample);
});

test('stream errors, odd PCM, empty output, oversized, late and partial frames fail closed', async () => {
  const frame = delta('AAE=');
  for (const bad of [end, frame, frame + end + frame, frame + end + end, delta('AA==') + end, delta('%%%') + end,
    encode({ event_type: 'step.delta', delta: { type: 'audio', data: 'AAE=', mime_type: 'audio/wav' } }) + end,
    delta('UklGRg==') + end, frame + encode({ event_type: 'interaction.failed' }) + end,
    delta(Buffer.alloc(720002).toString('base64')) + end]) await assert.rejects(collect([bad]));
});

test('transcript comparison preserves meaning when normalizing punctuation and numbers', () => {
  assert.equal(normalize(QUESTION), normalize('Kalau 8 tim saling bertemu 1 kali ada berapa pertandingan'));
  assert.notEqual(normalize(QUESTION), normalize(QUESTION.replace('satu', 'dua')));
});

test('the lab rejects arbitrary models or routes before any provider access', async () => {
  for (const [model, mode, stt] of [['constructor', 'wav', 'turbo'], ['baseline', 'other', 'full'], ['candidate', 'flash', 'paid']]) {
    await assert.rejects(benchmark({ model, mode, stt }), /VOICE_LAB_INVALID/);
  }
});

test('offline command needs no credentials and never boots a Discord client', () => {
  const result = spawnSync(process.execPath, [require.resolve('../scripts/voice-benchmark')], {
    encoding: 'utf8', windowsHide: true, env: { PATH: process.env.PATH },
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Offline/);
});
