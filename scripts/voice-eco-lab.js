'use strict';

// No Discord client, microphone, user strings, provider or runtime download.
const path = require('node:path');
const { setTimeout: pause } = require('node:timers/promises');
const { createLocalSpeech } = require('../src/voice-turn/local-speech');

const corpus = [
  "Santai, gue masih di sini. Mau lanjut main, atau istirahat dulu?",
  "Kalau delapan tim bertemu sekali, totalnya dua puluh delapan pertandingan.",
  "Wajar kok kalau lo capek. Mau cerita dulu?",
  "Tunggu sebentar, gue cek dulu.",
  "Sore ini kita latihan jam empat, ya.",
  "Kalau mereka mulai menyerang dari kanan, kamu bisa mundur sedikit. Tunggu teman satu tim datang sebelum masuk lagi."
];

async function run() {
  const mode = process.argv[2];
  const overlap = process.argv[3] === '--capture-overlap' ? 1400 : process.argv[3] === '--short-turn' ? 2500 : 0;
  if (process.argv.length !== (overlap ? 4 : 3) || !['--local', '--installed'].includes(mode)) {
    console.log('node scripts/voice-eco-lab.js --local | --installed [--capture-overlap | --short-turn]');
    return;
  }
  const root = mode === '--local' ? path.resolve(__dirname, '../.cloud/evals/local-id-tts/economy') : undefined;
  const engine = createLocalSpeech('supertonic3-eco', { root });
  if (!engine) throw Error('RUNTIME');
  const cold = [], warm = [];
  let maxLate = 0;
  for (let session = 0; session < 2; session++) {
    try {
      for (const [index, text] of corpus.entries()) {
        const signal = AbortSignal.timeout(24000);
        const begin = performance.now();
        if (overlap && !index) {
          // Model only the silence window, or 1.5 s of speech plus 1 s of silence.
          // Never wait for the preparation promise before starting synthesis.
          void engine.prepare(signal);
          await pause(overlap);
        }
        const start = performance.now();
        const audio = await engine.speak(text, signal);
        let frames = 0, ready, late = 0;
        for await (const packet of audio) {
          if (!packet.length || packet.length > 1275 || ++frames > 750) throw Error('PACKET');
          const at = performance.now() - start;
          if (frames === 6) ready = at;
          if (frames > 6) late = Math.max(late, at - ready - (frames - 1) * 20);
        }
        if (!ready) throw Error('INCOMPLETE');
        (index ? warm : cold).push(Math.ceil(ready));
        maxLate = Math.max(maxLate, Math.ceil(late));
        console.log('BENCH TURN=' + index + ' LEAD_MS=' + Math.round(start - begin) + ' OPUS_MS=' + Math.ceil(ready)
          + ' FRAMES=' + frames + ' LATE_MS=' + Math.ceil(late));
        await pause(1400);
      }
    } finally { engine.close(); }
    await pause(1800);
  }
  warm.sort((a, b) => a - b);
  console.log('BENCH COLD_MS=' + cold.join(',') + ' WARM_N=' + warm.length +
    ' P50_MS=' + Math.ceil((warm[4] + warm[5]) / 2) + ' P95_MS=' + warm[9] + ' MAX_LATE_MS=' + maxLate);
  if (Math.max(...cold, ...warm) >= 3000 || maxLate >= 400) process.exitCode = 2;
}

run().catch(() => { console.error('LAB ECO_FAILED'); process.exitCode = 1; });
