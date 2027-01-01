'use strict';

// Offline only. No login, provider keys, arbitrary text or model downloads.
const path = require('node:path');
const voice = require('@discordjs/voice');
const { createLocalSpeech } = require('../src/voice-turn/local-speech');
const { withOpus } = require('../src/voice-turn/stream');

const phrases = [
  "Santai, gue masih di sini. Mau lanjut main, atau istirahat dulu?",
  "Kalau delapan tim bertemu sekali, totalnya dua puluh delapan pertandingan.",
  "Wajar kok kalau lo capek. Mau cerita dulu?",
  "Tunggu sebentar, gue cek dulu.",
  "Sore ini kita latihan jam empat, ya."
];

async function run() {
  const mode = process.argv[2];
  if (process.argv.length !== 3 || !['--local', '--installed'].includes(mode)) {
    console.log('node scripts/voice-fallback-lab.js --local | --installed');
    return;
  }
  const root = mode === '--local' ? path.resolve(__dirname, '../.cloud/evals/local-id-tts') : undefined;
  const engine = createLocalSpeech('supertonic3', { root });
  if (!engine) throw Error('LOCAL_RUNTIME');
  const warm = [];
  try {
    for (let i = -1; i < phrases.length * 2; i++) {
      const signal = AbortSignal.timeout(24000);
      const start = performance.now();
      const audio = await engine.speak(phrases[Math.max(0, i) % phrases.length], signal);
      let frames = 0, ready;
      await withOpus(audio, signal, async ogg => {
        const stream = voice.createAudioResource(ogg, { inputType: voice.StreamType.OggOpus }).playStream;
        for await (const frame of stream) {
          if (!frame.length || frame.length > 1275 || ++frames > 751) throw Error('OPUS_INVALID');
          if (frames === 6) ready = Math.round(performance.now() - start);
        }
      });
      if (!ready) throw Error('OPUS_INCOMPLETE');
      if (i < 0) console.log('LAB COLD_MS', ready);
      else warm.push(ready);
    }
    warm.sort((a, b) => a - b);
    console.log('LAB WARM_N', warm.length, 'P50_MS', Math.round((warm[4] + warm[5]) / 2), 'P95_MS', warm[9]);
  } finally {
    engine.close();
  }
}

run().catch(() => { console.error('LAB LOCAL_SPEECH_FAILED'); process.exitCode = 1; });
