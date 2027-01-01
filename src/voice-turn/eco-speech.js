'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Readable } = require('node:stream');
const { spokenText } = require('./providers');

const failure = () => Error('VOICE_LOCAL_TTS_FAILED');
const MAX_FRAMES = 750;
const PREROLL = 6;
const files = [
  'voice-eco', 'libonnxruntime.so.1.32.0', 'voice.bin', 'unicode_indexer.bin',
  'duration_predictor.ort', 'text_encoder.ort', 'vector_estimator.ort', 'vocoder.ort',
];

function inspectRuntime(root) {
  if (process.platform !== 'linux' || process.arch !== 'x64' || fs.realpathSync(root) !== root) throw failure();
  for (const name of files) {
    const file = path.join(root, name);
    const info = fs.lstatSync(file);
    if (!info.isFile() || !info.size || (info.mode & 0o022)) throw failure();
    fs.accessSync(file, fs.constants.R_OK | (name === 'voice-eco' ? fs.constants.X_OK : 0));
  }
}

// Read weights only. Warming the shared library in full admits unused pages
// to the cache. Never run a second disk reader against a cold worker.
async function readAhead(root, signal) {
  const block = Buffer.allocUnsafe(256 * 1024);
  let remaining = 140 * 1024 * 1024;
  for (const name of files.filter(file => file.endsWith('.ort'))) {
    signal.throwIfAborted();
    const file = await fs.promises.open(path.join(root, name), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    try {
      while (remaining > 0) {
        signal.throwIfAborted();
        const { bytesRead } = await file.read(block, 0, Math.min(remaining, block.length), null);
        if (!bytesRead) break;
        remaining -= bytesRead;
      }
    } finally { await file.close(); }
    if (!remaining) break;
  }
}

// Prefer clause boundaries and never cut through a word. Keep joined text auditable.
function phrases(value) {
  let rest = spokenText(value, 240).replace(/\s+/gu, ' ');
  const parts = [];
  while (rest.length > 40 && parts.length < 7) {
    const window = rest.slice(0, 41);
    const cuts = [...window.matchAll(/[.!?,;:] /g)].map(m => m.index + 1).filter(i => i >= 14);
    const end = cuts.at(-1) ?? window.lastIndexOf(' ', 34);
    if (end < 1) break;
    parts.push(rest.slice(0, end));
    rest = rest.slice(end + 1);
  }
  parts.push(rest);
  return parts;
}

function encode(value) {
  const parts = phrases(value);
  const frame = Buffer.alloc(2 + parts.reduce((sum, p) => sum + 2 + p.length * 2, 0));
  let offset = frame.writeUInt16LE(parts.length);
  for (const part of parts) {
    offset = frame.writeUInt16LE(part.length, offset);
    offset += frame.write(part, offset, 'utf16le');
  }
  return frame;
}

// The worker caps the full reply at 15 s. Hold at most that many bounded packets
// even if the player is slow. No raw worker diagnostics or partial text leave this module.
class LocalOpus extends Readable {
  constructor() {
    super({ objectMode: true, read() {} });
    // The worker can exit between preroll and attaching the playback iterator.
    this.on('error', () => { this.failed = true; });
  }
}

function createEcoSpeech({
  root = '/opt/hengs/discord-tts-eco', launch = spawn, inspect = inspectRuntime, prime = readAhead,
  logger = code => console.warn('[voice-turn] ' + code),
} = {}) {
  try { inspect(root); } catch {
    logger('LOCAL_TTS_UNAVAILABLE');
    return null;
  }
  let child, job, preparation;

  function prepare(session, cooldown = 0) {
    if (session.aborted || child || job || preparation) return;
    const controller = new AbortController();
    const stop = AbortSignal.any([session, controller.signal, AbortSignal.timeout(3500)]);
    const state = preparation = { controller, session };
    session.addEventListener('abort', close, { once: true });
    // Only reserve a worker when a previous turn already established a
    // throttle. The idle budget starts at consent, including time spent on I/O.
    if (Number.isSafeInteger(cooldown) && cooldown >= 5000) {
      state.idle = setTimeout(() => {
        state.idle = undefined;
        if (preparation === state && child && !job) close();
      }, Math.min(cooldown, 20000));
      state.idle.unref?.();
    }
    const deadline = new Promise(resolve => stop.addEventListener('abort', resolve, { once: true }));
    const read = (async () => {
      try { await prime(root, stop); } catch {
        if (!stop.aborted) logger('LOCAL_TTS_READ_AHEAD_FAILED');
        return;
      }
      if (!state.idle || preparation !== state || stop.aborted || job || child) return;
      try { open(); } catch { logger('LOCAL_TTS_PREPARE_FAILED'); }
    })();
    state.task = Promise.race([read, deadline]);
    return state.task;
  }

  function close() {
    if (preparation) {
      clearTimeout(preparation.idle);
      preparation.session.removeEventListener('abort', close);
      preparation.controller.abort();
      preparation = undefined;
    }
    const old = child;
    child = undefined;
    if (job) {
      const { audio, reject } = job;
      finish();
      audio.destroy(failure());
      reject(failure());
    }
    if (old && old.exitCode === null && !old.killed) old.kill('SIGKILL');
  }

  function finish() {
    clearTimeout(job.timer);
    job.signal.removeEventListener('abort', close);
    job = undefined;
  }

  function receive(chunk) {
    if (!job || !Buffer.isBuffer(chunk)) return close();
    const j = job;
    const data = j.tail.length ? Buffer.concat([j.tail, chunk]) : chunk;
    let offset = 0;
    while (offset + 2 <= data.length) {
      const size = data.readUInt16LE(offset);
      if (!size) {
        if (j.frames < PREROLL || offset + 2 !== data.length) return close();
        finish();
        j.audio.push(null);
        return;
      }
      if (size > 1275 || j.frames >= MAX_FRAMES) return close();
      if (offset + 2 + size > data.length) break;
      offset += 2;
      j.audio.push(data.subarray(offset, offset + size));
      offset += size;
      if (++j.frames === PREROLL) j.resolve(j.audio);
    }
    j.tail = Buffer.from(data.subarray(offset));
  }

  function open() {
    const proc = launch(path.join(root, 'voice-eco'), [], {
      cwd: root, stdio: ['pipe', 'pipe', 'ignore'], env: { OMP_NUM_THREADS: '1' }, windowsHide: true,
    });
    child = proc;
    const fail = () => { if (child === proc) close(); };
    proc.on('error', fail);
    proc.once('exit', fail);
    proc.stdin.on('error', fail);
    proc.stdout.on('error', fail);
    proc.stdout.once('end', fail);
    proc.stdout.on('data', chunk => { if (child === proc) receive(chunk); });
    return proc;
  }

  async function speak(text, signal) {
    signal.throwIfAborted();
    if (job) throw failure();
    const bytes = encode(text);
    if (preparation) {
      clearTimeout(preparation.idle);
      preparation.idle = undefined;
    }
    return new Promise((resolve, reject) => {
      const audio = new LocalOpus();
      const current = job = { audio, signal, resolve, reject, frames: 0, tail: Buffer.alloc(0),
        timer: setTimeout(close, 15000) };
      signal.addEventListener('abort', close, { once: true });
      audio.once('close', () => { if (job === current) close(); });
      function submit() {
        if (job !== current || signal.aborted) return;
        try {
          (child || open()).stdin.write(bytes, error => { if (error && job === current) close(); });
        } catch { close(); }
      }
      if (preparation) preparation.task.then(submit);
      else submit();
    });
  }

  return { speak, close, prepare };
}

module.exports = { createEcoSpeech, LocalOpus, phrases };
