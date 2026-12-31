'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { EventEmitter } = require('node:events');
const { Readable } = require('node:stream');
const { capture, packOpus, play, encodeReply } = require('../src/voice-turn/media');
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

test('stop during playback terminates both the player and subscription', async () => {
  const calls = [];
  const player = Object.assign(new EventEmitter(), { play() { calls.push('play'); }, stop() { calls.push('stop'); } });
  const voice = { createAudioPlayer: () => player, createAudioResource: () => ({}),
    StreamType: { OggOpus: 'ogg' }, AudioPlayerStatus: { Idle: 'idle' } };
  const conn = { subscribe: () => ({ unsubscribe() { calls.push('unsubscribe'); } }) };
  const controller = new AbortController();
  const result = play(voice, conn, Buffer.from('fixture'), controller.signal);
  controller.abort();
  await assert.rejects(result);
  assert.deepEqual(calls, ['play', 'stop', 'unsubscribe']);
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

test('only voice context goes to Groq and only the final answer goes to speech synthesis', async () => {
  const fixture = fake();
  const { transcribe, answer, speak } = createVoiceProviders(fixture);
  const signal = new AbortController().signal;
  const text = await transcribe(Buffer.from('audio'), signal);
  const response = await answer(text, [{ role: 'user', content: 'context' }], signal);
  assert.ok(Buffer.isBuffer(await speak(response, signal)));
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
