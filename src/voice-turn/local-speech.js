'use strict';

const { fork } = require('node:child_process');
const { installation } = require('./local-worker');
const { spokenText } = require('./providers');

const failure = () => Error('VOICE_LOCAL_TTS_FAILED');

class LocalAudio {
  constructor(samples) {
    // Six 20 ms packets at 44.1 kHz, up to the same 15 s ceiling as Gemini.
    if (!(samples instanceof Float32Array) || samples.length < 0.12 * 44100 || samples.length > 15 * 44100) throw failure();
    let peak = 0;
    for (const sample of samples) {
      if (!Number.isFinite(sample)) throw failure();
      peak = Math.max(peak, Math.abs(sample));
    }
    if (peak < 0.001 || peak > 4) throw failure();
    this.pcm = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  }
}

// Root and worker selection are operator-owned. Discord input can only supply validated speech.
function createLocalSpeech(mode, settings = {}) {
  if (mode === 'supertonic3-eco') return require('./eco-speech').createEcoSpeech(settings);
  if (mode !== 'supertonic3') return null;
  return createSherpaSpeech(settings);
}

function createSherpaSpeech({
  root = '/opt/hengs/discord-tts', launch = fork, inspect = installation,
  logger = code => console.warn('[voice-turn] ' + code),
} = {}) {
  try { inspect(root); } catch {
    logger('LOCAL_TTS_UNAVAILABLE');
    return null;
  }

  let child, pending;
  function close() {
    const old = child;
    child = undefined;
    pending?.finish();
    if (old && old.exitCode === null && !old.killed) old.kill('SIGKILL');
  }

  function open() {
    const proc = launch(require.resolve('./local-worker'), [], {
      cwd: root, execArgv: [], serialization: 'advanced', windowsHide: true,
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      env: { OMP_NUM_THREADS: '1', OPENBLAS_NUM_THREADS: '1',
        ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {}) },
    });
    child = proc;
    const failed = () => { if (child === proc) close(); };
    proc.on('error', failed);
    proc.once('exit', failed);
    proc.once('disconnect', failed);
    proc.on('message', samples => {
      if (child !== proc) return;
      if (!pending) return close();
      try { pending.finish(new LocalAudio(samples)); } catch { close(); }
    });
    return proc;
  }

  async function speak(value, signal) {
    signal.throwIfAborted();
    const text = spokenText(value, 240);
    if (pending) throw failure();
    return new Promise((resolve, reject) => {
      // Native generation is synchronous. Killing the child also invalidates any late IPC result.
      const timer = setTimeout(close, 15_000);
      signal.addEventListener('abort', close, { once: true });
      const job = pending = {
        finish(audio) {
          pending = undefined;
          clearTimeout(timer);
          signal.removeEventListener('abort', close);
          if (audio && !signal.aborted) resolve(audio);
          else reject(failure());
        },
      };
      try {
        (child || open()).send(text, error => { if (error && pending === job) close(); });
      } catch { close(); }
    });
  }

  return { speak, close };
}

module.exports = { createLocalSpeech, LocalAudio };
