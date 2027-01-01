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

const leads = new Map([
  ['--capture-overlap', 1400], ['--short-turn', 2500], ['--consent', 4000], ['--immediate', 0],
  ['--cooldown', 4000],
]);

async function benchmark(engine, scenario, { wait = pause, now = () => performance.now(), report = console.log } = {}) {
  if (scenario !== undefined && !leads.has(scenario)) throw Error('SCENARIO');
  const overlap = leads.get(scenario);
  const smart = scenario === '--consent' || scenario === '--immediate';
  const cold = [], warm = [];
  let maxLate = 0;
  for (let session = 0; session < 2; session++) {
    const lifetime = new AbortController();
    // Reverse the order for a known limit when the file cache is cold.
    const known = scenario === '--cooldown' ? session === 0 : smart && session === 1;
    const cooldown = known ? 60000 : 0;
    try {
      for (const [index, text] of corpus.entries()) {
        const signal = AbortSignal.timeout(24000);
        const begin = now();
        if (overlap !== undefined && !index) {
          // Fixed simulated lead only. Unfinished prep counts towards OPUS_MS.
          void engine.prepare(lifetime.signal, cooldown);
          if (overlap) await wait(overlap);
        }
        const start = now();
        const audio = await engine.speak(text, signal);
        let frames = 0, ready, late = 0;
        for await (const packet of audio) {
          if (!packet.length || packet.length > 1275 || ++frames > 750) throw Error('PACKET');
          const at = now() - start;
          if (frames === 6) ready = at;
          if (frames > 6) late = Math.max(late, at - ready - (frames - 1) * 20);
        }
        if (ready === undefined) throw Error('INCOMPLETE');
        (index ? warm : cold).push(Math.ceil(ready));
        maxLate = Math.max(maxLate, Math.ceil(late));
        report('BENCH SESSION=' + session + ' KNOWN=' + Number(known) + ' TURN=' + index + ' LEAD_MS=' + Math.round(start - begin)
          + ' OPUS_MS=' + Math.ceil(ready) + ' TOTAL_MS=' + Math.ceil(start - begin + ready)
          + ' FRAMES=' + frames + ' LATE_MS=' + Math.ceil(late));
        await wait(1400);
      }
    } finally { lifetime.abort(); engine.close(); }
    await wait(1800);
  }
  warm.sort((a, b) => a - b);
  report('BENCH COLD_MS=' + cold.join(',') + ' WARM_N=' + warm.length +
    ' P50_MS=' + Math.ceil((warm[4] + warm[5]) / 2) + ' P95_MS=' + warm[9] + ' MAX_LATE_MS=' + maxLate);
  return Math.max(...cold, ...warm) >= 3000 || maxLate >= 400 ? 2 : 0;
}

async function run() {
  const [mode, scenario] = process.argv.slice(2);
  if (process.argv.length > 4 || !['--local', '--installed'].includes(mode) ||
      (scenario !== undefined && !leads.has(scenario))) {
    console.log('node scripts/voice-eco-lab.js --local | --installed [' + [...leads.keys()].join(' | ') + ']');
    process.exitCode = 1;
    return;
  }
  const root = mode === '--local' ? path.resolve(__dirname, '../.cloud/evals/local-id-tts/economy') : undefined;
  const engine = createLocalSpeech('supertonic3-eco', { root });
  if (!engine) throw Error('RUNTIME');
  process.exitCode = await benchmark(engine, scenario);
}

if (require.main === module) run().catch(() => { console.error('LAB ECO_FAILED'); process.exitCode = 1; });

module.exports = { benchmark };
