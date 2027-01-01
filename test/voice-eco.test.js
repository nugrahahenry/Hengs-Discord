'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { setImmediate: flush } = require('node:timers/promises');
const { createLocalSpeech } = require('../src/voice-turn/local-speech');
const { LocalOpus, phrases } = require('../src/voice-turn/eco-speech');
const { playStream } = require('../src/voice-turn/stream');
const { benchmark, measureCold } = require('../scripts/voice-eco-lab');

const signal = () => new AbortController().signal;
const packet = Buffer.from([3, 0, 248, 255, 254]);
const packets = n => Buffer.concat(Array(n).fill(packet));
const end = Buffer.alloc(2);

function fixture() {
  const children = [];
  const engine = createLocalSpeech('supertonic3-eco', { inspect() {}, launch(file, args, options) {
    const stdin = new EventEmitter(), stdout = new EventEmitter();
    const child = Object.assign(new EventEmitter(), { file, args, options, stdin, stdout,
      exitCode: null, killed: false, kill() { this.killed = true; } });
    stdin.write = (data, cb) => { child.input = data; child.ack = cb; };
    children.push(child);
    return child;
  } });
  return { engine, children };
}

test('eco voice is opt-in and refuses missing installations and unsafe speech before spawn', async () => {
  const logs = [];
  assert.equal(createLocalSpeech('supertonic3-eco', { root: __filename, logger: c => logs.push(c) }), null);
  assert.deepEqual(logs, ['LOCAL_TTS_UNAVAILABLE']);
  const { engine, children } = fixture();
  for (const value of ['', ' ', 'www.example.com', '<id>halo', '@everyone', 'otp', 'x'.repeat(241), {}]) {
    await assert.rejects(engine.speak(value, signal()));
  }
  await assert.rejects(engine.speak('halo', AbortSignal.abort()));
  assert.equal(children.length, 0);
});

test('consent opens just one empty Eco worker without a known limit, even after repeated prepare', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { engine, children } = fixture();
  const session = new AbortController();
  engine.prepare(AbortSignal.abort());
  assert.deepEqual(children, []);
  engine.prepare(session.signal);
  engine.prepare(session.signal);
  assert.equal(children.length, 1);
  const [child] = children;
  assert.equal(child.input, undefined);
  await assert.rejects(engine.speak('@everyone', session.signal));
  await assert.rejects(engine.speak('Halo.', AbortSignal.abort()));
  t.mock.timers.tick(19999);
  assert.equal(child.input, undefined);
  assert.equal(child.killed, false);
  t.mock.timers.tick(1);
  assert.equal(child.killed, true);
  const next = engine.speak('Halo.', session.signal);
  assert.ok(children[1].input);
  children[1].stdout.emit('data', Buffer.concat([packets(6), end]));
  assert.equal((await (await next).toArray()).length, 6);
  engine.close();
});

test('authorized capture renews an idle worker, a foreign signal cannot and a late turn can prepare again', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { engine, children } = fixture();
  const session = new AbortController();
  engine.prepare(session.signal);
  t.mock.timers.tick(19000);
  engine.prepare(session.signal);
  t.mock.timers.tick(18000);
  assert.equal(children.length, 1);
  assert.equal(children[0].killed, false);
  engine.prepare(signal());
  t.mock.timers.tick(2000);
  assert.equal(children[0].killed, true);
  engine.prepare(session.signal);
  assert.equal(children.length, 2);
  assert.equal(children[1].input, undefined);
  session.abort();
  assert.ok(children[1].killed);
});

test('known throttling primes one idle worker without input, never kills a real turn on its idle deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { engine, children } = fixture();
  const session = new AbortController();
  await engine.prepare(session.signal, 60000);
  await engine.prepare(session.signal, 60000);
  assert.equal(children.length, 1);
  const [child] = children;
  assert.equal(child.input, undefined);
  t.mock.timers.tick(19999);
  const result = engine.speak('Halo.', signal());
  await flush();
  t.mock.timers.tick(1);
  assert.equal(children.length, 1);
  assert.ok(child.input && !child.killed);
  child.stdout.emit('data', Buffer.concat([packets(6), end]));
  assert.equal((await (await result).toArray()).length, 6);
  session.abort();
  assert.ok(child.killed);
});

test('speculative worker expires at cooldown or 20 seconds, never created on brief or invalid limits', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const delay of [-1, NaN, Infinity, '50000', 4999, 5000, 60000]) {
    const { engine, children } = fixture();
    await engine.prepare(signal(), delay);
    if (delay === 5000 || delay === 60000) {
      t.mock.timers.tick(Math.min(20000, delay) - 1);
      assert.equal(children[0].killed, false);
      t.mock.timers.tick(1);
      assert.ok(children[0].killed);
    } else assert.deepEqual(children, []);
    engine.close();
  }
});

test('an immediate reply reaches stdin without waiting for a second reader, Stop kills startup', async () => {
  const { engine, children } = fixture();
  const session = new AbortController();
  engine.prepare(session.signal);
  const pending = engine.speak('Halo.', signal());
  assert.equal(children.length, 1);
  assert.ok(children[0].input);
  session.abort();
  assert.equal(children[0].killed, true);
  children[0].stdout.emit('data', Buffer.concat([packets(6), end]));
  await assert.rejects(pending, /VOICE_LOCAL_TTS_FAILED/);
});

test('stale worker crashes, timers and aborts cannot cancel a replacement session', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { engine, children } = fixture();
  const old = new AbortController();
  engine.prepare(old.signal, 5000);
  const [first] = children;
  first.emit('exit', 1);
  const current = new AbortController();
  engine.prepare(current.signal);
  old.abort();
  first.stdout.emit('data', packets(8));
  first.emit('error', Error('stale'));
  t.mock.timers.tick(5000);
  assert.equal(children.length, 2);
  assert.equal(children[1].killed, false);
  assert.equal(children[1].input, undefined);
  current.abort();
  assert.equal(children[1].killed, true);
});

test('failed empty worker startup logs a fixed code and does not poison the engine', async () => {
  const logs = [];
  let calls = 0;
  const engine = createLocalSpeech('supertonic3-eco', { inspect() {},
    launch() { calls++; throw Error('private detail'); }, logger: code => logs.push(code),
  });
  engine.prepare(signal());
  assert.deepEqual(logs, ['LOCAL_TTS_PREPARE_FAILED']);
  await assert.rejects(engine.speak('Halo.', signal()), /VOICE_LOCAL_TTS_FAILED/);
  assert.equal(calls, 2);
  engine.close();
});

test('clause boundaries preserve Indonesian words, punctuation and counts even for unusually long input', () => {
  const first = 'Santai, gue masih di sini.';
  const last = 'Mau lanjut main, atau istirahat dulu?';
  assert.deepEqual(phrases(first + ' ' + last), [first, last]);
  for (const text of ['x'.repeat(240), 'berapa 2,5 jam dalam menit? '.repeat(8).trim(),
    'Dia mulai duluan. '.repeat(13).trim(), 'apa kabar '.repeat(24).trim()]) {
    const parts = phrases(text);
    assert.ok(parts.every(Boolean) && parts.length <= 8);
    assert.equal(parts.join(' '), text);
  }
});

test('short question tails stay attached and longer replies break at the thought', () => {
  assert.deepEqual(phrases('Oi, gue Hengs. Suara gue kedengeran jelas di Discord, nggak?'),
    ['Oi, gue Hengs.', 'Suara gue kedengeran jelas di Discord, nggak?']);
  const question = 'Jam segini kamu masih mau main satu kali lagi, nggak?';
  assert.deepEqual(phrases(question), [question]);
  assert.deepEqual(phrases('Tunggu sampai darah musuh tinggal sedikit baru kita masuk bareng.'),
    ['Tunggu sampai darah musuh tinggal sedikit', 'baru kita masuk bareng.']);
  assert.deepEqual(phrases('Pakai 2,5 detik buat lihat peta, baru kita mulai team fight ya?'),
    ['Pakai 2,5 detik buat lihat peta,', 'baru kita mulai team fight ya?']);
});

test('game spelling is contextual, bounded and applies only to standalone speech terms', () => {
  assert.deepEqual(phrases('Tunggu cooldown dulu.', 'game'), ['Tunggu kuldaun dulu.']);
  assert.deepEqual(phrases('Push rank di MLBB?', 'game'), ['push rengk di em el be be?']);
  assert.deepEqual(phrases('Siapa yang jaga gold lane?', 'game'), ['Siapa yang jaga gold lane?']);
  const groups = phrases('Teman kamu lagi main di MLBB sekarang dan sebentar lagi mau push rank.');
  assert.ok(groups.some(part => part.includes('em el be be')));
  assert.ok(groups.some(part => part.includes('push rengk')));
  assert.deepEqual(phrases('Jungler lagi AFK di MLBB!', 'playful'), ['jangler lagi a ef ka di em el be be!']);
  for (const value of ['Cooldown setelah olahraga.', 'Git push dan rank matriks.', 'Tulis GG lalu AFK.']) {
    assert.equal(phrases(value, 'study').join(' '), value);
  }
  for (const value of ['GGWP SuperJungler id_AFk cooldown.js', 'docs/MLBB dan MLBB-42', 'tank push ranker junglers']) {
    assert.equal(phrases(value, 'game').join(' '), value);
  }
  const max = 'MLBB '.repeat(47) + 'akhir';
  assert.equal(phrases(max, 'game').join(' '), max);
  for (const value of ['MLBB @everyone', '<id>MLBB', 'team fight https://example.org', 'otp AFK', max + '!']) {
    assert.throws(() => phrases(value, 'game'));
  }
});

test('a continuing clause receives a comma on the wire without losing the final question', async () => {
  const { engine, children } = fixture();
  const pending = engine.speak('Tunggu sampai darah musuh tinggal sedikit baru kita masuk bareng?', signal(), 'game');
  const [{ input, stdout }] = children;
  const length = input.readUInt16LE(2);
  assert.equal(input.readUInt16LE(), 2);
  assert.equal(input.toString('utf16le', 4, 4 + length * 2), 'Tunggu sampai darah musuh tinggal sedikit,');
  assert.equal(input.toString('utf16le', 6 + length * 2), 'baru kita masuk bareng?');
  stdout.emit('data', Buffer.concat([packets(6), end]));
  assert.equal((await (await pending).toArray()).length, 6);
  engine.close();
});

test('binary input contains only the reply, split packets wait for six frames and the same worker is reusable', async () => {
  const { engine, children } = fixture();
  const value = 'Santai, gue masih di sini. Mau lanjut main, atau istirahat dulu?';
  let resolved = false;
  const first = engine.speak(value, signal()).then(body => { resolved = true; return body; });
  const [child] = children;
  assert.deepEqual(child.args, []);
  assert.deepEqual(child.options.env, { OMP_NUM_THREADS: '1' });
  assert.deepEqual(child.options.stdio, ['pipe', 'pipe', 'ignore']);
  const input = child.input;
  assert.equal(input.readUInt16LE(), 2);
  let offset = 2;
  for (const part of phrases(value)) {
    const size = input.readUInt16LE(offset);
    offset += 2;
    assert.equal(input.toString('utf16le', offset, offset + 2 * size), part);
    offset += size * 2;
  }
  assert.equal(offset, input.length);
  for (const byte of packets(5)) child.stdout.emit('data', Buffer.of(byte));
  await flush();
  assert.equal(resolved, false);
  child.stdout.emit('data', packet);
  const body = await first;
  assert.ok(body instanceof LocalOpus);
  await assert.rejects(engine.speak('Gantian.', signal()));
  child.stdout.emit('data', Buffer.concat([packets(4), end]));
  assert.equal((await body.toArray()).length, 10);
  const second = engine.speak('Halo.', signal());
  child.stdout.emit('data', Buffer.concat([packets(6), end]));
  assert.equal((await (await second).toArray()).length, 6);
  assert.equal(children.length, 1);
  engine.close();
  assert.ok(child.killed);
});

test('malformed, truncated, extra, oversized and overlong Opus streams are never completed', async () => {
  for (const data of [end, Buffer.of(252, 4), Buffer.of(10, 0, 0), Buffer.concat([packets(5), end]),
    Buffer.concat([packets(6), end, packet]), packets(751)]) {
    const { engine, children } = fixture();
    const result = engine.speak('Halo.', signal()).then(body => body.toArray());
    children[0].stdout.emit('data', data);
    children[0].stdout.emit('end');
    await assert.rejects(result, /VOICE_LOCAL_TTS_FAILED/);
    assert.equal(children[0].killed, true);
  }
});

test('cancellation, timeout and worker crashes invalidate late audio before and after preroll', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const kind of ['crash', 'timeout', 'stop', 'abort', 'stdin']) {
    for (const started of [false, true]) {
      const { engine, children } = fixture();
      const controller = new AbortController();
      const pending = engine.speak('Lanjut.', controller.signal).then(body => body.toArray());
      const [old] = children;
      if (started) old.stdout.emit('data', packets(6));
      if (kind === 'crash') old.emit('exit', 1);
      else if (kind === 'timeout') t.mock.timers.tick(15000);
      else if (kind === 'stop') engine.close();
      else if (kind === 'stdin') old.ack(Error('private'));
      else controller.abort();
      await assert.rejects(pending, /VOICE_LOCAL_TTS_FAILED/);
      assert.equal(old.killed, true);
      const next = engine.speak('Baru.', signal());
      old.stdout.emit('data', Buffer.concat([packets(8), end]));
      old.emit('error', Error('late'));
      children[1].stdout.emit('data', Buffer.concat([packets(6), end]));
      assert.equal((await (await next).toArray()).length, 6);
      engine.close();
    }
  }
});

test('worker failure after preroll reaches the player as a fixed code, never a complete reply', async () => {
  const { engine, children } = fixture();
  const pending = engine.speak('Lanjut.', signal());
  children[0].stdout.emit('data', packets(8));
  const body = await pending;
  const player = Object.assign(new EventEmitter(), {
    stop() {},
    async play(source) {
      try {
        for await (const frame of source) assert.equal(frame.length, 3);
        player.emit('idle');
      } catch (error) { player.emit('error', error); }
    },
  });
  const voice = { StreamType: { Opus: 'opus' }, NoSubscriberBehavior: { Stop: 'stop' },
    AudioPlayerStatus: { Idle: 'idle' }, createAudioPlayer: () => player, createAudioResource: frames => frames };
  const result = playStream(voice, { subscribe: () => ({ unsubscribe() {} }) }, body, signal(), () => {});
  await flush();
  children[0].emit('exit', 34);
  await assert.rejects(result, { message: 'VOICE_LOCAL_TTS_FAILED' });
});

test('brief starvation only widens the local player window, never disables Stop or packet checks', async () => {
  const controller = new AbortController();
  let stopped = false, threshold, checks = 0;
  const player = Object.assign(new EventEmitter(), {
    stop() { stopped = true; },
    async play(resource) {
      try {
        for await (const packet of resource) assert.ok(packet.length > 0);
      } catch (error) { player.emit('error', error); }
    },
  });
  const voice = { StreamType: { Opus: 'opus' }, NoSubscriberBehavior: { Stop: 'stop' },
    AudioPlayerStatus: { Idle: 'idle' }, createAudioPlayer({ behaviors }) {
      threshold = behaviors.maxMissedFrames;
      return player;
    }, createAudioResource: frames => frames };
  const body = new LocalOpus();
  for (let i = 0; i < 6; i++) body.push(packet.subarray(2));
  const result = playStream(voice, { subscribe: () => ({ unsubscribe() {} }) }, body,
    controller.signal, () => { checks++; });
  await flush();
  assert.equal(threshold, 100);
  assert.ok(checks >= 6);
  controller.abort();
  await assert.rejects(result);
  assert.ok(stopped && body.destroyed);
});

function limits(extra = {}) {
  const counters = {
    'memory.max': '262144000\n', 'memory.peak': '262144000', 'memory.swap.max': '0',
    'memory.swap.current': '0', 'memory.events': 'oom 0\noom_kill 0\n',
    'io.stat': '8:0 rbytes=700 wbytes=1000\n', ...extra,
  };
  const finish = measureCold(null, key => counters[key], () => 100);
  return { counters, finish };
}

test('cold gate accepts the exact 250 MiB limit and counts only incremental reads', () => {
  const { counters, finish } = limits();
  counters['io.stat'] = '8:0 rbytes=1100 wbytes=1800\n';
  assert.deepEqual(finish(), { bytes: 400, peak: 262144000 });
});

test('cold gate refuses warm cache, counter resets, swapped or uncapped groups and incomplete statistics', () => {
  for (const override of [{ 'memory.max': 'max' }, { 'memory.max': '262144001' },
    { 'memory.swap.max': '1' }, { 'memory.max': '' }]) assert.throws(() => limits(override));
  for (const override of [{ 'io.stat': '8:0 rbytes=1099 wbytes=100000' }, { 'io.stat': '8:0 rbytes=0' },
    { 'io.stat': '' }, { 'memory.peak': '262144001' }, { 'memory.peak': '0' },
    { 'memory.events': 'oom_kill 1' }, { 'memory.swap.current': '1' }, { 'memory.events': '' }]) {
    const { counters, finish } = limits();
    Object.assign(counters, { 'io.stat': '8:0 rbytes=1200' }, override);
    assert.throws(finish);
  }
});

function lab({ latency = 1500, late = 0, count = 7, setup = 0, oversleep = 0 } = {}) {
  let time = 0, closed = 0;
  const sessions = [], output = [];
  const engine = {
    prepare(signal, cooldown) {
      time += setup;
      sessions.push({ signal, cooldown });
      // A benchmark must never move a slow warmup outside its latency clock.
      return new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }));
    },
    async *speak() {
      time += latency;
      for (let i = 0; i < count; i++) {
        if (i === 6) time += 120 + late;
        yield packet.subarray(2);
      }
    },
    close() { closed++; },
  };
  const clock = { wait: async ms => { time += ms + oversleep; }, now: () => time, report: line => output.push(line) };
  return { run: (scenario, first) => benchmark(engine, scenario, { ...clock, first }), sessions, output, closed: () => closed };
}

test('single cold sample closes once, captures only the requested fixture and never hides setup or timer drift', async () => {
  for (const first of [0, 5]) {
    const r = lab({ setup: 20, latency: 2979 });
    assert.equal(await r.run('--immediate', first), 0);
    assert.equal(r.output.length, 1);
    assert.ok(r.output[0].includes('SAMPLE=' + first + ' LEAD_MS=20 OPUS_MS=2979 TOTAL_MS=2999 GATE_MS=2999'));
    assert.equal(r.closed(), 1);
    assert.ok(r.sessions[0].signal.aborted);
  }
  assert.equal(await lab({ setup: 20, latency: 2980 }).run('--immediate', 1), 2);
  assert.equal(await lab({ oversleep: 3, latency: 2997 }).run('--capture-overlap', 2), 2);
  assert.equal(await lab({ late: 400 }).run('--consent', 3), 2);
  const r = lab({ count: 5 });
  await assert.rejects(r.run('--cooldown', 4), /INCOMPLETE/);
  assert.equal(r.closed(), 1);
});

test('cold sample rejects arbitrary input and invalid indices before preparing the worker', async () => {
  const r = lab();
  for (const invalid of [-1, 6, 1.1, NaN, '0', 'custom input', null]) {
    await assert.rejects(r.run('--immediate', invalid), /FIXTURE/);
  }
  assert.equal(r.sessions.length, 0);
  assert.equal(r.output.length, 0);
});

test('voice lab separates fixed consent lead, sixth packet and total elapsed from an immediate request', async () => {
  for (const [scenario, lead] of [['--consent', 4000], ['--cooldown', 4000], ['--immediate', 0]]) {
    const r = lab();
    assert.equal(await r.run(scenario), 0);
    assert.deepEqual(r.sessions.map(s => s.cooldown), scenario === '--cooldown' ? [60000, 0] : [0, 60000]);
    assert.ok(r.output[0].includes('KNOWN=' + Number(scenario === '--cooldown')));
    assert.ok(r.sessions.every(s => s.signal.aborted));
    assert.notEqual(r.sessions[0].signal, r.sessions[1].signal);
    assert.equal(r.closed(), 2);
    for (let i = 0; i < 12; i++) {
      const start = i % 6 ? 0 : lead;
      assert.ok(r.output[i].includes('LEAD_MS=' + start + ' OPUS_MS=1500 TOTAL_MS=' + (start + 1500)));
    }
    assert.match(r.output[12], /WARM_N=10 P50_MS=1500 P95_MS=1500 MAX_LATE_MS=0$/);
  }
});

test('lab fails at the exact latency or starvation threshold and releases interrupted sessions', async () => {
  assert.equal(await lab({ latency: 2999, late: 399 }).run('--consent'), 0);
  assert.equal(await lab({ latency: 3000 }).run('--immediate'), 2);
  assert.equal(await lab({ late: 400 }).run('--short-turn'), 2);
  const r = lab({ count: 5 });
  await assert.rejects(r.run('--bogus'), /SCENARIO/);
  assert.equal(r.sessions.length, 0);
  await assert.rejects(r.run('--consent'), /INCOMPLETE/);
  assert.ok(r.sessions[0].signal.aborted);
  assert.equal(r.closed(), 1);
});

test('local packets reuse the Discord player and check current consent before each packet', async () => {
  let verifyCalls = 0, played = 0;
  const player = Object.assign(new EventEmitter(), {
    stop() {},
    async play(resource) {
      try {
        for await (const frame of resource) { assert.equal(frame.length, 3); played++; }
        player.emit('idle');
      } catch (error) { player.emit('error', error); }
    },
  });
  const voice = { StreamType: { Opus: 'opus' }, NoSubscriberBehavior: { Stop: 'stop' },
    AudioPlayerStatus: { Idle: 'idle' }, createAudioPlayer: () => player,
    createAudioResource(frames, config) { assert.equal(config.inputType, 'opus'); return frames; } };
  const audio = new LocalOpus();
  for (let i = 0; i < 10; i++) audio.push(packet.subarray(2));
  audio.push(null);
  await assert.rejects(playStream(voice, { subscribe: () => ({ unsubscribe() {} }) }, audio, signal(),
    () => { if (++verifyCalls === 6) throw Error('CONSENT_ENDED'); }));
  assert.ok(played <= 3 && verifyCalls >= 6);
});
