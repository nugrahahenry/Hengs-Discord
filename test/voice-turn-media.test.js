'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { EventEmitter } = require('node:events');
const { Readable } = require('node:stream');
const { capture, packOpus, encodeReply } = require('../src/voice-turn/media');
const { playPackets, INTERRUPT_MS } = require('../src/voice-turn/stream');
const { SpeakingMap } = require('@discordjs/voice');
const { createVoiceProviders } = require('../src/voice-turn/providers');

test('capture is scoped to one member, releases on abort and never accepts another subscriber', async () => {
  const stream = new Readable({ read() {} });
  const receiver = { subscriptions: new Map(), subscribe: id => { assert.equal(id, 'speaker'); return stream; } };
  const controller = new AbortController();
  const result = capture({ receiver }, 'speaker', controller.signal);
  stream.push(Buffer.from([0xf8, 0xff, 0xfe]));
  controller.abort();
  await assert.rejects(result);
  assert.equal(stream.destroyed, true);
  receiver.subscriptions.set('other', true);
  assert.throws(() => capture({ receiver }, 'speaker', new AbortController().signal));
});

test('a silent mic and a clipped start have distinct safe failure codes', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const count of [0, 9]) {
    const stream = new Readable({ read() {} });
    const receiver = { subscriptions: new Map(), subscribe: () => stream };
    const result = capture({ receiver }, 'speaker', new AbortController().signal);
    stream.emit('data', Buffer.from([0xf8, 0xff, 0xfe]));
    for (let i = 0; i < count; i++) stream.emit('data', Buffer.from([1, 2, 3]));
    t.mock.timers.tick(10_000);
    await assert.rejects(result, { message: count ? 'VOICE_TOO_SHORT' : 'VOICE_NO_AUDIO' });
    assert.ok(stream.destroyed);
  }
});

test('a short start and a natural pause extend the same capture without adding a subscription', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100 });
  t.mock.method(performance, 'now', () => Date.now());
  for (const scenario of ['short', 'hesitant', 'steady', 'cap']) {
    const stream = new Readable({ read() {} });
    let subscriptions = 0;
    const receiver = { subscriptions: new Map(), subscribe() { subscriptions++; return stream; } };
    const captured = capture({ receiver }, 'speaker', new AbortController().signal);
    const send = count => {
      for (let i = 0; i < count; i++) stream.emit('data', Buffer.from([1, 2, 3]));
    };
    send(scenario === 'steady' ? 55 : 15);
    if (scenario === 'hesitant') {
      t.mock.timers.tick(1100);
      assert.equal(stream.destroyed, false);
      send(45);
    }
    if (scenario === 'cap') {
      for (let i = 0; i < 9; i++) { t.mock.timers.tick(1000); send(10); }
    }
    const pause = { short: 1400, hesitant: 1600, steady: 1000, cap: 1000 }[scenario];
    t.mock.timers.tick(pause - 1);
    assert.equal(stream.destroyed, false);
    stream.emit('data', Buffer.from([0xf8, 0xff, 0xfe]));
    t.mock.timers.tick(1);
    assert.equal(stream.destroyed, true);
    assert.ok((await captured).includes('OpusHead'));
    assert.equal(subscriptions, 1);
  }
});

test('a protected value split across individually allowed fragments is rejected before the answer provider', async () => {
  const fixture = fake();
  const p = createVoiceProviders(fixture);
  const signal = new AbortController().signal;
  await assert.rejects(p.answer('api key', [], signal), /VOICE_PROVIDER/);
  await assert.rejects(p.answer('a'.repeat(601), [], signal), /VOICE_PROVIDER/);
  assert.equal(fixture.calls.length, 0);
});

test('media limits reject malformed frames and invalid audio before spawning FFmpeg', async () => {
  for (const frames of [[], [Buffer.alloc(0)], [Buffer.alloc(1280)], Array(501).fill(Buffer.alloc(1)),
    Array(500).fill(Buffer.alloc(1200))]) assert.throws(() => packOpus(frames));
  const raw = packOpus([Buffer.from([0xf8, 0xff, 0xfe]), Buffer.alloc(255)]);
  assert.equal(raw.toString('ascii', 0, 4), 'OggS');
  assert.ok(raw.includes(Buffer.from('OpusHead')));
  assert.ok(raw.includes(Buffer.from('OpusTags')));
  const signal = new AbortController().signal;
  assert.throws(() => encodeReply(Buffer.alloc(128), signal));
  const receiver = { subscriptions: new Map(), subscribe: () => Readable.from([Buffer.alloc(1500)]) };
  await assert.rejects(capture({ receiver }, 'member', signal));
});

function playerRig() {
  const calls = [];
  const player = Object.assign(new EventEmitter(), {
    play(stream) { this.stream = stream; calls.push('play'); },
    stop() { if (calls.at(-1) !== 'stop') calls.push('stop'); },
  });
  const voice = { createAudioPlayer: () => player, createAudioResource: stream => stream,
    StreamType: { Opus: 'opus' }, AudioPlayerStatus: { Idle: 'idle', Playing: 'playing' }, NoSubscriberBehavior: { Stop: 'stop' } };
  const speaking = new SpeakingMap();
  const conn = { receiver: { speaking }, subscribe: () => ({ unsubscribe() { calls.push('unsubscribe'); } }) };
  const controller = new AbortController();
  const source = Readable.from(Array(15).fill(Buffer.from([1, 2])));
  return { calls, player, controller, source, speaking,
    play: (check = () => {}, interruption) => playPackets(voice, conn, source, controller.signal, check, interruption) };
}

test('only sustained activity of the current speaker during actual playback cuts a reply', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const r = playerRig();
  const pending = r.play(undefined, { speakerId: 'a', onSpeech: () => r.controller.abort() });
  function talk(id, ms) {
    for (let time = 0; time < ms; time += 20) {
      r.speaking.onPacket(id);
      t.mock.timers.tick(20);
    }
  }
  talk('a', 400); // buffering
  t.mock.timers.tick(150);
  assert.equal(r.speaking.listenerCount('start'), 0);
  r.player.emit('playing');
  r.player.emit('playing');
  assert.equal(r.speaking.listenerCount('start'), 1);
  talk('b', 400);
  talk('a', 60);
  t.mock.timers.tick(400);
  assert.equal(r.controller.signal.aborted, false);
  talk('a', INTERRUPT_MS - 20);
  assert.equal(r.controller.signal.aborted, false);
  talk('a', 20);
  assert.equal(r.controller.signal.aborted, true);
  await assert.rejects(pending);
  assert.equal(r.speaking.listenerCount('start'), 0);
  assert.equal(r.speaking.listenerCount('end'), 0);
  assert.deepEqual(r.calls, ['play', 'stop', 'unsubscribe']);
});

test('an exception in delayed speaker revalidation closes playback and releases the listener', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const r = playerRig();
  const pending = r.play(undefined, { speakerId: 'a', onSpeech() { throw Error('fixture'); } });
  r.player.emit('playing');
  for (let i = 0; i < 8; i++) { r.speaking.onPacket('a'); t.mock.timers.tick(50); }
  await assert.rejects(pending, /VOICE_PLAYBACK_FAILED/);
  assert.equal(r.speaking.listenerCount('start') + r.speaking.listenerCount('end'), 0);
  assert.deepEqual(r.calls, ['play', 'stop', 'unsubscribe']);
});

test('completion, manual stop and player failure disarm pending speaking timers', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const end of ['idle', 'stop', 'error']) {
    const r = playerRig();
    let cuts = 0;
    const pending = r.play(undefined, { speakerId: 'a', onSpeech: () => cuts++ });
    r.player.emit('playing');
    r.speaking.onPacket('a');
    if (end === 'idle') {
      for await (const frame of r.player.stream) assert.ok(frame.length);
      r.player.emit('idle');
      await pending;
    } else {
      if (end === 'stop') r.controller.abort();
      else r.player.emit('error', Error('fixture'));
      await assert.rejects(pending);
    }
    assert.equal(r.speaking.listenerCount('start') + r.speaking.listenerCount('end'), 0);
    for (let i = 0; i < 10; i++) { r.speaking.onPacket('a'); t.mock.timers.tick(50); }
    assert.equal(cuts, 0);
  }
});

test('stop after the first frame discards buffered packets and detaches the player', async () => {
  const rig = playerRig();
  const result = rig.play();
  const frame = await rig.player.stream[Symbol.asyncIterator]().next();
  assert.equal(frame.done, false);
  rig.controller.abort();
  await assert.rejects(result);
  assert.equal(rig.player.stream.destroyed, true);
  assert.equal(rig.source.destroyed, true);
  assert.deepEqual(rig.calls, ['play', 'stop', 'unsubscribe']);
});

test('premature idle and loss of consent during a buffered reply are failures', async () => {
  const idle = playerRig();
  const result = idle.play();
  idle.player.emit('idle');
  await assert.rejects(result);
  const revoked = playerRig();
  let checks = 0;
  const pending = revoked.play(() => { if (++checks > 4) throw Error('revoked'); });
  revoked.player.stream.resume();
  await assert.rejects(pending);
  assert.equal(revoked.calls.at(-1), 'unsubscribe');
});

test('a complete stream keeps packet order and succeeds on idle only after drain', async () => {
  const rig = playerRig();
  const result = rig.play();
  let count = 0;
  for await (const frame of rig.player.stream) { assert.equal(frame.length, 2); count++; }
  rig.player.emit('idle');
  await result;
  assert.equal(count, 15);
  assert.equal(rig.calls.at(-1), 'unsubscribe');
});

function fake() {
  const calls = [];
  const env = { HENGS_VOICE_TURNS: '1', HENGS_VOICE_STT_MODEL: 'audited-model', GEMINI_API_KEY: 'fixture' };
  const wav = Buffer.alloc(1500);
  wav.write('RIFF'); wav.write('WAVE', 8);
  const groq = {
    audio: { transcriptions: { create: async (...args) => { calls.push(args); return { text: 'input only' }; } } },
    chat: { completions: { create: async (...args) => {
      calls.push(args);
      return { choices: [{ finish_reason: 'stop', message: { content: 'reply only' } }] };
    } } },
  };
  const request = async (...args) => {
    calls.push(args);
    return new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: wav.toString('base64') }] }] }));
  };
  return { calls, env, groq, request };
}

test('voice provider integration is explicitly off without activation, an STT pin and both clients', () => {
  const fixture = fake();
  for (const key of Object.keys(fixture.env)) {
    assert.equal(createVoiceProviders({ ...fixture, env: { ...fixture.env, [key]: '' } }), null);
  }
  assert.equal(createVoiceProviders({ ...fixture, groq: null }), null);
  assert.deepEqual(fixture.calls, []);
});

test('live speech is Puck Flash PCM with storage disabled and no retry to WAV on failure', async () => {
  const fixture = fake();
  let count = 0;
  const p = createVoiceProviders({ ...fixture, request: async (_, options) => {
    count++;
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'gemini-3.8-flash-tts');
    assert.equal(body.stream, true);
    assert.equal(body.store, false);
    assert.equal(body.generation_config.speech_config[0].voice, 'Puck');
    assert.equal(body.response_format.mime_type, 'audio/l16');
    if (count === 1) return new Response('data: [DONE]', { headers: { 'content-type': 'text/event-stream; charset=UTF-8' } });
    return new Response('wrong content');
  } });
  const signal = new AbortController().signal;
  assert.ok(await p.stream({ text: 'Satu jawaban', delivery: 'calm' }, signal));
  await assert.rejects(p.stream({ text: 'Coba lagi' }, signal), /VOICE_PROVIDER/);
  await assert.rejects(p.stream({ text: 'Stop' }, AbortSignal.abort()));
  assert.equal(count, 2);
});

test('Puck throttling returns a fixed limit code without retrying or exposing the response', async () => {
  let calls = 0;
  const p = createVoiceProviders({ ...fake(), request: async () => {
    calls++;
    return new Response('private', { status: 429 });
  } });
  await assert.rejects(p.stream({ text: 'tes' }, new AbortController().signal), { message: 'VOICE_TTS_LIMIT' });
  assert.equal(calls, 1);
});

test('429 respects a bounded Retry-After hint and discards invalid hints and provider details', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) });
  for (const [header, delay] of [['92', 92000], [new Date(Date.now() + 90000).toUTCString(), 90000],
    ['0', 60000], ['private', 60000], ['-1', 60000], ['99999999999', 60000]]) {
    const p = createVoiceProviders({ ...fake(), request: async () =>
      new Response('sensitive', { status: 429, headers: { 'Retry-After': header } }) });
    await assert.rejects(p.stream({ text: 'tes' }, new AbortController().signal), err =>
      err.message === 'VOICE_TTS_LIMIT' && err.retryAfterMs === delay && !JSON.stringify(err).includes('sensitive'));
  }
});

test('smart voice plans use one chat completion, fixed speech metadata and no extra profile or history disclosure', async () => {
  for (const [prompt, afterListening, expected, guide, temperature] of [
    ['kasih jokes receh', false, 'playful', /celetukan/, 0.65],
    ['Latihan batal, menurut lu gimana', true, 'calm', /Beri ruang/, 0.3],
    ['lagi belajar, kasih hint aja', false, 'study', /Tahan hasil akhir/, 0.3],
    ['bandingin pilihan kita', false, 'discussion', /fakta dan asumsi/, 0.3],
  ]) {
    const fixture = fake();
    const provider = createVoiceProviders(fixture);
    const signal = new AbortController().signal;
    const response = await provider.answer(prompt + ' PRIVATE_INPUT', [{ role: 'user', content: 'PRIVATE_PRIOR' }],
      signal, undefined, { afterListening });
    assert.equal(response.delivery, expected);
    assert.equal(fixture.calls.length, 1);
    const [[chat]] = fixture.calls;
    assert.equal(chat.temperature, temperature);
    assert.match(chat.messages[0].content, guide);
    assert.match(chat.messages[0].content, /240 karakter/);
    assert.doesNotMatch(chat.messages[0].content, /PRIVATE|afterListening/);
    await provider.speak(response.text, signal, response.delivery);
    assert.equal(fixture.calls.length, 2);
    const body = JSON.parse(fixture.calls[1][1].body);
    assert.equal(body.store, false);
    assert.equal(body.generation_config.speech_config[0].voice, 'Puck');
    assert.doesNotMatch(JSON.stringify(body), /PRIVATE|afterListening/);
  }
});

test('only voice context goes to Groq and only the final answer goes to speech synthesis', async () => {
  const fixture = fake();
  const { transcribe, answer, speak } = createVoiceProviders(fixture);
  const signal = new AbortController().signal;
  const text = await transcribe(Buffer.from('audio'), signal);
  const response = await answer(text, [{ role: 'user', content: 'context' }], signal);
  assert.ok(Buffer.isBuffer(await speak(response.text, signal, response.delivery)));
  const [stt, llm, tts] = fixture.calls;
  assert.equal(stt[0].model, 'audited-model');
  assert.equal(stt[0].file.name, 'turn.ogg');
  assert.equal(stt[1].maxRetries, 0);
  assert.equal(llm[1].maxRetries, 0);
  assert.equal(llm[0].messages.at(-1).content, 'input only');
  assert.equal(llm[0].messages.at(-2).content, 'context');
  assert.match(tts[1].body, /reply only/);
  assert.doesNotMatch(tts[1].body, /input only|context|audited-model/);
  assert.equal(tts[1].redirect, 'error');
});

test('one spoken reply binds the correct speaker style without sending their question or old history to TTS', async () => {
  const fixture = fake();
  const bodies = [];
  const p = createVoiceProviders({ ...fixture, request: async (_, options) => {
    bodies.push(JSON.parse(options.body));
    return new Response('', { headers: { 'content-type': 'text/event-stream' } });
  } });
  const signal = new AbortController().signal;
  const first = await p.answer('terus gimana PRIVATE_A', [{ role: 'user', content: 'aku panik PRIVATE_PREV' }], signal);
  const second = await p.answer('btw mabar PRIVATE_B', [{ role: 'user', content: 'aku takut OLD' }], signal);
  assert.deepEqual(first, { text: 'reply only', delivery: 'calm' });
  assert.equal(second.delivery, 'game');
  assert.deepEqual(fixture.calls.map(call => call[0].model), ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b']);
  const prompt = fixture.calls[0][0].messages[0].content;
  assert.match(prompt, /240 karakter/);
  assert.doesNotMatch(prompt, /1800|PRIVATE/);
  assert.doesNotMatch(JSON.stringify(fixture.calls[1][0]), /OLD|PRIVATE_A/);
  await p.stream(second, signal);
  await p.stream(first, signal);
  await assert.rejects(p.stream({ ...first, delivery: 'PRIVATE_STYLE' }, signal));
  assert.equal(bodies.length, 2);
  const styles = bodies.map(b => b.input[0].content[0].annotations[0].style);
  assert.match(styles[0], /rekan setim/);
  assert.match(styles[1], /tenang/);
  assert.doesNotMatch(JSON.stringify(bodies), /PRIVATE|OLD/);
});

test('speech provider receives fixed style and answer only, never private preferences or the member key', async () => {
  const fixture = fake();
  const provider = createVoiceProviders(fixture);
  const signal = new AbortController().signal;
  const answer = await provider.answer('apa itu indeks', [], signal,
    { style: 'polite', length: 'brief', approach: 'example', voice: true, key: 'PRIVATE_KEY_FIXTURE' });
  await provider.speak(answer.text, signal, answer.delivery);
  const [[llm], [, tts]] = fixture.calls;
  assert.match(llm.messages[0].content, /contoh konkret/);
  assert.doesNotMatch(JSON.stringify(llm), /PRIVATE_KEY_FIXTURE/);
  assert.doesNotMatch(tts.body, /PRIVATE_KEY_FIXTURE|contoh konkret|indeks/);
});

test('a formatted secret, stage direction or expansion over the speech limit never reaches TTS', async () => {
  const fixture = fake();
  const p = createVoiceProviders(fixture);
  const signal = new AbortController().signal;
  for (const content of ['**OTP**', 'to🎉ken https://example.org', '[teriak] ayo', 'yg '.repeat(65), '🎉']) {
    fixture.groq.chat.completions.create = async () => ({ choices: [{ finish_reason: 'stop', message: { content } }] });
    await assert.rejects(p.answer('fixture', [], signal));
  }
  assert.equal(fixture.calls.length, 0);
});

test('reject personal data, generated markup, truncation and cancelled calls before the next provider', async () => {
  const fixture = fake();
  const { speak, answer, transcribe } = createVoiceProviders(fixture);
  const signal = new AbortController().signal;
  for (const value of ['@everyone', 'https://example.com', 'OTP', '我的 <tag>', 'x'.repeat(241)]) {
    await assert.rejects(speak(value, signal));
  }
  fixture.groq.chat.completions.create = async () => ({ choices: [{ finish_reason: 'length', message: { content: 'part' } }] });
  await assert.rejects(answer('fixture', [], signal));
  await assert.rejects(transcribe(Buffer.alloc(1), AbortSignal.abort()));
  assert.deepEqual(fixture.calls, []);
});
