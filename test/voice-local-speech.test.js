'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createLocalSpeech, LocalAudio } = require('../src/voice-turn/local-speech');

function rig() {
  const children = [];
  const engine = createLocalSpeech('supertonic3', { inspect() {}, launch(file, args, options) {
    const proc = Object.assign(new EventEmitter(), {
      args, options, requests: [], killed: false, exitCode: null,
      send(text, cb) { this.requests.push(text); this.ack = cb; },
      kill() { this.killed = true; },
    });
    children.push(proc);
    return proc;
  } });
  return { engine, children };
}

const samples = () => new Float32Array(6000).fill(0.15);
const signal = () => new AbortController().signal;

test('local speech needs explicit opt-in and a pinned installation, missing assets keep primary available', () => {
  const log = [];
  const logger = code => log.push(code);
  for (const mode of [undefined, '', 'true', 'remote', 'supertonic3 ']) {
    assert.equal(createLocalSpeech(mode, { inspect() { assert.fail(); }, logger }), null);
  }
  assert.deepEqual(log, []);
  assert.equal(createLocalSpeech('supertonic3', { root: __filename, logger }), null);
  assert.deepEqual(log, ['LOCAL_TTS_UNAVAILABLE']);
});

test('one lazy CPU worker gets only safe reply text and no inherited secrets, flags, transcript or history', async () => {
  const { engine, children } = rig();
  for (const value of [' ', '@everyone', 'https://example.com', 'otp', 'a'.repeat(241), { text: 'halo' }]) {
    await assert.rejects(engine.speak(value, signal()));
  }
  await assert.rejects(engine.speak('halo', AbortSignal.abort()));
  assert.equal(children.length, 0);
  const first = engine.speak(' Halo. ', signal());
  const [proc] = children;
  assert.deepEqual(proc.args, []);
  assert.deepEqual(proc.options.execArgv, []);
  assert.deepEqual(proc.options.stdio, ['ignore', 'ignore', 'ignore', 'ipc']);
  assert.ok(Object.keys(proc.options.env).every(k => ['OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'SystemRoot'].includes(k)));
  await assert.rejects(engine.speak('Satu lagi.', signal()), /VOICE_LOCAL_TTS_FAILED/);
  assert.deepEqual(proc.requests, ['Halo.']);
  proc.emit('message', samples());
  assert.equal((await first).pcm.length, 6000 * Float32Array.BYTES_PER_ELEMENT);
  const second = engine.speak('Tes.', signal());
  assert.equal(children.length, 1);
  assert.deepEqual(proc.requests, ['Halo.', 'Tes.']);
  proc.emit('message', samples());
  assert.ok(await second instanceof LocalAudio);
  engine.close();
  assert.equal(proc.killed, true);
});

test('no PCM from empty, nonfinite, extreme, silent, short, untyped or oversized worker output', async () => {
  for (const invalid of [new Float32Array(), new Float32Array(6000), samples().fill(NaN, 5, 6),
    samples().fill(Infinity), samples().fill(9), new Float32Array(40).fill(0.1), Buffer.alloc(100),
    new Float32Array(15 * 44100 + 1).fill(0.1)]) {
    const { engine, children } = rig();
    const pending = engine.speak('Tes.', signal());
    children[0].emit('message', invalid);
    await assert.rejects(pending, /VOICE_LOCAL_TTS_FAILED/);
    assert.equal(children[0].killed, true);
  }
});

test('a failed, cancelled or timed-out worker cannot contaminate the next session', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const kind of ['abort', 'exit', 'error', 'disconnect', 'timeout', 'send', 'close']) {
    const { engine, children } = rig();
    const controller = new AbortController();
    const pending = engine.speak('Tes.', controller.signal);
    const [old] = children;
    if (kind === 'abort') controller.abort();
    else if (kind === 'timeout') t.mock.timers.tick(15000);
    else if (kind === 'send') old.ack(Error('private'));
    else if (kind === 'close') engine.close();
    else old.emit(kind, Error('private'));
    await assert.rejects(pending, { message: 'VOICE_LOCAL_TTS_FAILED' });
    assert.equal(old.killed, true);
    const next = engine.speak('Baru.', signal());
    old.ack(Error('late'));
    old.emit('message', samples().fill(0.2));
    old.emit('exit');
    assert.equal(children[1].killed, false);
    children[1].emit('message', samples());
    assert.equal((await next).pcm.readFloatLE(), Math.fround(0.15));
    engine.close();
  }
});
