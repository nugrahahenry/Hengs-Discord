'use strict';

const { spawn } = require('node:child_process');
const { Readable } = require('node:stream');

const MAX_BYTES = 512 * 1024;
const MAX_PACKETS = 500;
const fail = () => new Error('VOICE_MEDIA_FAILED');

// Discord gives us individual 20 ms Opus frames. One Ogg page per frame means
// no packet continuation, seeking or audio files on disk.
function page(packet, index, last) {
  const segments = Math.floor(packet.length / 255) + 1;
  const bytes = Buffer.alloc(27 + segments + packet.length);
  bytes.write('OggS');
  bytes[5] = index === 0 ? 2 : last ? 4 : 0;
  bytes.writeUInt32LE(Math.max(0, index - 1) * 960, 6);
  bytes.writeUInt32LE(1, 14);
  bytes.writeUInt32LE(index, 18);
  bytes[26] = segments;
  bytes.fill(255, 27, 26 + segments);
  bytes[26 + segments] = packet.length % 255;
  packet.copy(bytes, 27 + segments);
  let crc = 0;
  for (const octet of bytes) {
    crc ^= octet << 24;
    for (let i = 0; i < 8; i++) crc = (crc << 1) ^ (crc & 0x80000000 ? 0x04c11db7 : 0);
  }
  bytes.writeUInt32LE(crc >>> 0, 22);
  return bytes;
}

function packOpus(frames) {
  if (!frames.length || frames.length > MAX_PACKETS
      || frames.some(frame => !Buffer.isBuffer(frame) || !frame.length || frame.length > 1275)
      || frames.reduce((size, frame) => size + frame.length, 0) > MAX_BYTES) throw fail();
  const head = Buffer.alloc(19);
  head.write('OpusHead');
  head[8] = 1;
  head[9] = 2;
  head.writeUInt32LE(48000, 12);
  const tags = Buffer.alloc(16);
  tags.write('OpusTags');
  return Buffer.concat([head, tags, ...frames].map((packet, i) => page(packet, i, i === frames.length + 1)));
}

// No URLs, paths, arbitrary protocols, shell or user-supplied ffmpeg arguments.
function encodeReply(wav, signal) {
  signal.throwIfAborted();
  if (!Buffer.isBuffer(wav) || wav.length > 2 * 1024 * 1024 || wav.toString('ascii', 0, 4) !== 'RIFF'
      || wav.toString('ascii', 8, 12) !== 'WAVE') throw fail();
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-protocol_whitelist', 'pipe',
      '-f', 'wav', '-i', 'pipe:0', '-t', '15', '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'libopus',
      '-b:a', '64k', '-f', 'ogg', 'pipe:1'], {
      stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true, timeout: 5000, signal,
    });
    const chunks = [];
    let bytes = 0;
    proc.once('error', () => reject(fail()));
    proc.stdin.once('error', () => reject(fail()));
    proc.stdout.once('error', () => reject(fail()));
    proc.stdout.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > MAX_BYTES) proc.kill();
      else chunks.push(chunk);
    });
    proc.once('close', code => {
      const data = Buffer.concat(chunks);
      if (code !== 0 || signal.aborted || bytes > MAX_BYTES || data.toString('ascii', 0, 4) !== 'OggS') reject(fail());
      else resolve(data);
    });
    proc.stdin.end(wav);
  });
}

function capture(connection, memberId, signal) {
  signal.throwIfAborted();
  const receiver = connection.receiver;
  if (receiver.subscriptions.size) throw fail();
  return new Promise((resolve, reject) => {
    const stream = receiver.subscribe(memberId);
    const frames = [];
    let bytes = 0;
    let ended = false;
    let quiet;
    const limit = setTimeout(() => finish(true), 10_000);
    function cancel() { finish(false); }
    function finish(ok) {
      if (ended) return;
      ended = true;
      clearTimeout(limit);
      clearTimeout(quiet);
      signal.removeEventListener('abort', cancel);
      stream.destroy();
      try {
        if (!ok || frames.length < 10) throw fail();
        resolve(packOpus(frames));
      } catch { reject(fail()); }
    }
    signal.addEventListener('abort', cancel, { once: true });
    stream.once('error', cancel);
    stream.once('close', cancel);
    stream.on('data', packet => {
      if (ended) return;
      if (!Buffer.isBuffer(packet) || !packet.length || packet.length > 1275) return cancel();
      bytes += packet.length;
      if (bytes > MAX_BYTES) return cancel();
      if (packet.length === 3 && packet.equals(Buffer.from([0xf8, 0xff, 0xfe]))) return;
      frames.push(packet);
      clearTimeout(quiet);
      quiet = setTimeout(() => finish(true), 1000);
      if (frames.length === MAX_PACKETS) finish(true);
    });
  });
}

function play(voice, connection, ogg, signal) {
  signal.throwIfAborted();
  const player = voice.createAudioPlayer();
  const resource = voice.createAudioResource(Readable.from([ogg]), { inputType: voice.StreamType.OggOpus });
  const link = connection.subscribe(player);
  if (!link) throw fail();
  return new Promise((resolve, reject) => {
    let finished = false;
    const timer = setTimeout(cancel, 18_000);
    function cancel() { finish(false); }
    function finish(ok) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      player.stop(true);
      link.unsubscribe();
      if (ok) resolve();
      else reject(fail());
    }
    signal.addEventListener('abort', cancel, { once: true });
    player.once(voice.AudioPlayerStatus.Idle, () => finish(true));
    player.on('error', cancel);
    try { player.play(resource); } catch { cancel(); }
  });
}

module.exports = { packOpus, capture, play, encodeReply };
