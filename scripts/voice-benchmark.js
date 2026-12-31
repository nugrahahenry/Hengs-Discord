'use strict';

// Isolated lab. No Discord client or recording device. The only input is a generated math question.
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { Readable } = require('node:stream');
const { createAudioResource, StreamType } = require('@discordjs/voice');
const { createVoiceProviders } = require('../src/voice-turn/providers');
const { TTS_MODELS } = require('../src/caster/personas');
const { TTS_URL } = require('../src/caster/service');
const { encodeReply, packOpus } = require('../src/voice-turn/media');

const QUESTION = 'Kalau delapan tim saling bertemu satu kali, ada berapa pertandingan?';
const CHAT = { baseline: 'openai/gpt-oss-120b', candidate: 'qwen/qwen3.8-27b' };
const STT = { turbo: 'whisper-large-v3-turbo', full: 'whisper-large-v3' };
const elapsed = start => Math.round(performance.now() - start);
function check(ok) { if (!ok) throw Error('VOICE_LAB_INVALID'); }

function normalize(text) {
  return text.toLowerCase().replace(/\b8\b/g, 'delapan').replace(/\b1\b/g, 'satu')
    .replace(/[^\p{L}\p{N}]/gu, ' ').trim().replace(/\s+/g, ' ');
}

async function packets(input, onFrame) {
  const resource = createAudioResource(input, { inputType: StreamType.OggOpus });
  let count = 0;
  for await (const frame of resource.playStream) {
    check(++count <= 800 && frame.length > 0);
    onFrame(frame);
  }
  check(count > 0);
  return count;
}

async function simulateCapture(wav, signal) {
  const data = await encodeReply(wav, signal);
  const frames = [];
  await packets(Readable.from([data]), frame => frames.push(frame));
  return packOpus(frames);
}

// Parse only audio deltas, even when JSON is split across TCP chunks. Ignore other metadata.
async function* audioChunks(body) {
  const decoder = new TextDecoder();
  let pending = '', completed = false, total = 0, size = 0;
  for await (const chunk of body) {
    total += chunk.length;
    check(total <= 3 * 1024 * 1024);
    const lines = (pending + decoder.decode(chunk, { stream: true })).split('\n');
    pending = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;
      const event = JSON.parse(data);
      check(!event.error && !['error', 'interaction.failed'].includes(event.event_type));
      if (event.event_type === 'interaction.completed') completed = true;
      if (event.event_type !== 'step.delta' || event.delta?.type !== 'audio') continue;
      check(!completed && typeof event.delta.data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(event.delta.data));
      const pcm = Buffer.from(event.delta.data, 'base64');
      size += pcm.length;
      check(size <= 720000 && pcm.length > 0 && pcm.toString('ascii', 0, 4) !== 'RIFF');
      yield pcm;
    }
  }
  check(completed && size > 0 && size % 2 === 0 && (!pending.trim() || pending.trim() === 'data: [DONE]'));
}

async function liveFrames(body, signal, firstAudio, firstFrame) {
  // 24 kHz mono raw PCM. Flush one page per 20 ms so buffering is part of the measurement.
  const proc = spawn('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'pipe',
    '-probesize', '32', '-analyzeduration', '0', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', 'pipe:0',
    '-ac', '2', '-ar', '48000', '-c:a', 'libopus', '-b:a', '64k', '-f', 'ogg', '-page_duration', '20000',
    '-flush_packets', '1', 'pipe:1'], { windowsHide: true, signal, timeout: 15000, stdio: ['pipe', 'pipe', 'ignore'] });
  const exit = once(proc, 'close');
  const feed = async () => {
    let started = false;
    for await (const pcm of audioChunks(body)) {
      if (!started) { firstAudio(); started = true; }
      if (!proc.stdin.write(pcm)) await once(proc.stdin, 'drain');
    }
    proc.stdin.end();
  };
  const inputError = new Promise((_, reject) => proc.stdin.once('error', reject));
  try {
    const [frames, , [code]] = await Promise.race([inputError,
      Promise.all([packets(proc.stdout, firstFrame), feed(), exit])]);
    check(code === 0);
    return frames;
  } finally {
    if (proc.exitCode === null) proc.kill();
  }
}

async function benchmark({ env, groq, model, mode, stt = 'turbo', questionWav, request = fetch }) {
  check(Object.hasOwn(CHAT, model) && Object.hasOwn(STT, stt) && ['wav', 'flash', 'lite'].includes(mode));
  const { GEMINI_API_KEY } = env;
  const providers = createVoiceProviders({ groq, env: { GEMINI_API_KEY, HENGS_VOICE_TURNS: '1',
    GROQ_MODEL: CHAT[model], HENGS_VOICE_STT_MODEL: STT[stt] }, request });
  check(providers);
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(55000)]);
  const metrics = { model, mode, stt };
  try {
    const source = questionWav || await providers.speak(QUESTION, signal);
    const audio = await simulateCapture(source, signal);
    const start = performance.now();
    const transcript = await providers.transcribe(audio, signal);
    metrics.sttMs = elapsed(start);
    metrics.exact = normalize(transcript) === normalize(QUESTION);
    if (!metrics.exact) return metrics;
    const beforeLLM = performance.now();
    // Hold the prompt fixed across variants after checking the normalized transcript.
    const answer = await providers.answer(QUESTION, [], signal);
    metrics.llmMs = elapsed(beforeLLM);
    metrics.correct = /\b28\b|dua puluh delapan/i.test(answer);
    if (!metrics.correct) return metrics;
    const beforeTTS = performance.now();
    const firstFrame = () => { metrics.playableMs ??= elapsed(start); };
    if (mode === 'wav') {
      const wav = await providers.speak(answer, signal);
      metrics.firstAudioMs = elapsed(beforeTTS);
      const ogg = await encodeReply(wav, signal);
      metrics.frames = await packets(Readable.from([ogg]), firstFrame);
    } else {
      const response = await request(TTS_URL, {
        method: 'POST', redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          model: TTS_MODELS[mode === 'lite' ? 1 : 0], stream: true, store: false,
          input: [{ type: 'user_input', content: [{ type: 'text', text: answer,
            annotations: [{ type: 'speech_metadata', style: 'Bahasa Indonesia yang hangat, santai dan jelas.' }] }] }],
          response_format: { type: 'audio', mime_type: 'audio/l16' },
          generation_config: { speech_config: [{ voice: 'Puck' }] },
        }),
      });
      check(response.ok);
      metrics.frames = await liveFrames(response.body, signal, () => { metrics.firstAudioMs = elapsed(beforeTTS); }, firstFrame);
    }
    metrics.totalMs = elapsed(start);
    return metrics;
  } finally {
    controller.abort();
  }
}

if (require.main === module) {
  const [flag, model, mode, stt] = process.argv.slice(2);
  if (flag !== '--live') {
    console.log('Offline. --live baseline|candidate wav|flash|lite [turbo|full] uses one synthetic question and answer.');
  } else {
    const OpenAI = require('openai');
    const env = process.env;
    (async () => {
      check(env.GROQ_API_KEY && env.GEMINI_API_KEY);
      const groq = new OpenAI({ baseURL: 'https://api.groq.com/openai/v1', apiKey: env.GROQ_API_KEY, maxRetries: 0 });
      const report = await benchmark({ env, groq, model, mode, stt });
      console.log(JSON.stringify(report));
      if (!report.playableMs) process.exitCode = 2;
    })().catch(() => { console.error('VOICE_BENCHMARK_FAILED'); process.exitCode = 1; });
  }
}
module.exports = { audioChunks, normalize, benchmark, QUESTION, liveFrames };
