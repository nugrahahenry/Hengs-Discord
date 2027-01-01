'use strict';

const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { LocalAudio } = require('./local-speech');
const { LocalOpus } = require('./eco-speech');

function check(ok) { if (!ok) throw Error('VOICE_STREAM_INVALID'); }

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
      check(!completed);
      if (event.event_type === 'interaction.completed') completed = true;
      if (event.event_type !== 'step.delta' || event.delta?.type !== 'audio') continue;
      if (event.delta.mime_type) check(/^audio\/l16(?:;|$)/i.test(event.delta.mime_type));
      check(typeof event.delta.data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(event.delta.data));
      const pcm = Buffer.from(event.delta.data, 'base64');
      check(pcm.toString('base64').replace(/=+$/, '') === event.delta.data.replace(/=+$/, ''));
      size += pcm.length;
      check(size <= 720000 && pcm.length > 0 && pcm.toString('ascii', 0, 4) !== 'RIFF');
      yield pcm;
    }
  }
  check(completed && size > 0 && size % 2 === 0 && (!pending.trim() || pending.trim() === 'data: [DONE]'));
}

async function withOpus(body, parentSignal, consume, firstAudio = () => {}) {
  parentSignal.throwIfAborted();
  const controller = new AbortController();
  const signal = AbortSignal.any([parentSignal, controller.signal, AbortSignal.timeout(22000)]);
  // Keep the two PCM formats distinct. Both use the same interruptible, consent-checked player.
  const local = body instanceof LocalAudio;
  const proc = spawn('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-protocol_whitelist', 'pipe',
    '-probesize', '32', '-analyzeduration', '0', '-f', local ? 'f32le' : 's16le',
    '-ar', local ? '44100' : '24000', '-ac', '1', '-i', 'pipe:0',
    '-ac', '2', '-ar', '48000', '-c:a', 'libopus', '-b:a', '64k', '-f', 'ogg', '-page_duration', '20000',
    '-flush_packets', '1', 'pipe:1'], { windowsHide: true, signal, timeout: 22000, stdio: ['pipe', 'pipe', 'ignore'] });
  const exit = once(proc, 'close').then(([code]) => check(code === 0));
  async function* input() {
    let started = false;
    for await (const pcm of local ? [body.pcm] : audioChunks(body)) {
      signal.throwIfAborted();
      if (!started) { firstAudio(); started = true; }
      yield pcm;
    }
  }

  try {
    const [, , result] = await Promise.all([
      exit,
      pipeline(Readable.from(input()), proc.stdin, { signal }),
      consume(proc.stdout, signal),
    ]);
    signal.throwIfAborted();
    return result;
  } finally {
    controller.abort();
    if (proc.exitCode === null && !proc.killed) proc.kill();
  }
}

// Hand the player Opus packets, not arbitrary Ogg chunks. Keep a small startup cushion
// and check consent again as each packet is pulled, including already queued packets.
async function* guardedPackets(source, signal, verify) {
  let count = 0;
  const buffer = [];
  try {
    for await (const frame of source) {
      signal.throwIfAborted();
      check(Buffer.isBuffer(frame) && frame.length && frame.length <= 1275 && ++count <= 751);
      if (count <= 6) {
        buffer.push(frame);
        if (count < 6) continue;
        for (const held of buffer) { signal.throwIfAborted(); verify(); yield held; }
        buffer.length = 0;
      } else {
        verify();
        yield frame;
      }
    }
    check(count > 0);
    for (const held of buffer) { signal.throwIfAborted(); verify(); yield held; }
  } finally {
    source.destroy();
  }
}

// SpeakingMap already tracks packet activity. Never open another receiver subscription.
const INTERRUPT_MS = 300;
function watchSpeaker(speaking, { speakerId, onSpeech }, fail) {
  if (!speaking?.users?.has || !speaking.on || !speaking.off) return; // Potong is still available.
  let timer;
  function end(id) {
    if (id !== speakerId) return;
    clearTimeout(timer);
    timer = undefined;
  }
  function start(id) {
    if (id !== speakerId || timer) return;
    timer = setTimeout(() => {
      try {
        if (speaking.users.has(id)) onSpeech();
      } catch {
        // Timer callbacks run outside the turn promise. Close playback if revalidation fails.
        fail();
      }
    }, INTERRUPT_MS);
  }
  speaking.on('start', start);
  speaking.on('end', end);
  if (speaking.users.has(speakerId)) start(speakerId);
  return () => {
    end(speakerId);
    speaking.off('start', start);
    speaking.off('end', end);
  };
}

async function playPackets(voice, connection, decoded, active, verify, interruption) {
  const frames = Readable.from(guardedPackets(decoded, active, verify), { highWaterMark: 1 });
  const resource = voice.createAudioResource(frames, { inputType: voice.StreamType.Opus });
  // Eco can pause between clauses when CPU time is scarce. Permit up to two
  // seconds of missing packets without extending the turn, Stop or consent.
  const player = voice.createAudioPlayer({ behaviors: {
    maxMissedFrames: decoded instanceof LocalOpus ? 100 : 20, noSubscriber: voice.NoSubscriberBehavior.Stop,
  } });
  let link, unwatch, cancel, fail;
  function playing() {
    if (active.aborted) return;
    interruption.onPlaying?.();
    unwatch = watchSpeaker(connection.receiver?.speaking, interruption, fail);
  }
  try {
    active.throwIfAborted();
    verify();
    link = connection.subscribe(player);
    check(link);
    await new Promise((resolve, reject) => {
      fail = () => reject(Error('VOICE_PLAYBACK_FAILED'));
      cancel = () => { fail(); player.stop(true); };
      active.addEventListener('abort', cancel, { once: true });
      player.on('error', fail);
      frames.on('error', fail);
      if (interruption) player.once(voice.AudioPlayerStatus.Playing, playing);
      player.once(voice.AudioPlayerStatus.Idle, () => {
        if (frames.readableEnded && !active.aborted) resolve();
        else fail();
      });
      player.play(resource);
    });
  } finally {
    if (cancel) active.removeEventListener('abort', cancel);
    if (interruption) player.off(voice.AudioPlayerStatus.Playing, playing);
    unwatch?.();
    player.stop(true);
    link?.unsubscribe();
    frames.destroy();
    decoded.destroy();
  }
}

async function playStream(voice, connection, body, signal, verify, interruption) {
  verify();
  if (body instanceof LocalOpus) {
    const active = AbortSignal.any([signal, AbortSignal.timeout(22000)]);
    try {
      return await playPackets(voice, connection, body, active, verify, interruption);
    } catch (error) {
      if (body.failed) throw Error('VOICE_LOCAL_TTS_FAILED');
      throw error;
    }
  }
  return withOpus(body, signal, (ogg, active) => {
    const decoded = voice.createAudioResource(ogg, { inputType: voice.StreamType.OggOpus }).playStream;
    return playPackets(voice, connection, decoded, active, verify, interruption);
  });
}

module.exports = { audioChunks, withOpus, playPackets, playStream, watchSpeaker, INTERRUPT_MS };
